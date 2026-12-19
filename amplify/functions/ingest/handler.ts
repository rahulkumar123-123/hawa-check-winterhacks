import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { env } from '$amplify/env/ingest';
import { GROUNDS } from '../shared/grounds';
import { takeSnapshot } from '../shared/sources';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME!;
const DAY_S = 86_400;

export const handler = async () => {
  const snap = await takeSnapshot(GROUNDS, env.OPENAQ_API_KEY);
  const nowS = Math.floor(Date.parse(snap.fetchedAt) / 1000);

  // The latest snapshot is what the recommend function reads; timestamped
  // copies let us replay any moment from the last 3 days.
  await db.send(new PutCommand({ TableName: TABLE, Item: { PK: 'SNAPSHOT', SK: 'LATEST', ...snap } }));
  await db.send(
    new PutCommand({ TableName: TABLE, Item: { PK: 'SNAPSHOT', SK: snap.fetchedAt, ...snap, ttl: nowS + 3 * DAY_S } }),
  );

  // Per-station history keyed on the station's own timestamp, so a station
  // that stops reporting writes nothing new and its gap is visible.
  const items = snap.readings.map((r) => ({
    PutRequest: {
      Item: {
        PK: `STATION#${r.stationId}`,
        SK: `R#${r.observedAt}`,
        pm25: r.pm25,
        observedAt: r.observedAt,
        ttl: nowS + 7 * DAY_S,
      },
    },
  }));
  for (let i = 0; i < items.length; i += 25) {
    await db.send(new BatchWriteCommand({ RequestItems: { [TABLE]: items.slice(i, i + 25) } }));
  }

  const ages = snap.readings.map((r) => (Date.parse(snap.fetchedAt) - Date.parse(r.observedAt)) / 3_600_000);
  console.log(
    JSON.stringify({
      msg: 'ingest complete',
      stations: snap.stations.length,
      readings: snap.readings.length,
      oldestReadingH: ages.length ? Math.max(...ages).toFixed(1) : null,
      freshestReadingH: ages.length ? Math.min(...ages).toFixed(1) : null,
    }),
  );
  return { stations: snap.stations.length, readings: snap.readings.length };
};
