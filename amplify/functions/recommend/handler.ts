import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { buildResponse } from '../shared/response';
import type { Snapshot } from '../shared/sources';
import replay from '../../../fixtures/smog-day.json';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME!;

type Fixture = Snapshot & { note?: string };

async function loadSnapshot(asOf?: string): Promise<Snapshot | undefined> {
  if (!asOf) {
    const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: 'SNAPSHOT', SK: 'LATEST' } }));
    return Item as Snapshot | undefined;
  }
  const { Items } = await db.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'PK = :pk AND SK <= :asOf',
      ExpressionAttributeValues: { ':pk': 'SNAPSHOT', ':asOf': asOf },
      ScanIndexForward: false,
      Limit: 1,
    }),
  );
  return Items?.[0] as Snapshot | undefined;
}

const json = (statusCode: number, body: unknown): LambdaFunctionURLResult => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

export const handler = async (event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> => {
  const q = event.queryStringParameters ?? {};
  const mode = q.mode === 'replay' ? 'replay' : 'live';
  const suspended = q.suspended === '1';

  let snap: Snapshot | undefined;
  let now: Date;
  let note: string | undefined;
  if (mode === 'replay') {
    const f = replay as Fixture;
    snap = f;
    now = new Date(f.fetchedAt);
    note = f.note;
  } else {
    snap = await loadSnapshot(q.asOf);
    now = q.asOf ? new Date(q.asOf) : new Date();
  }
  if (!snap) return json(503, { error: 'No data ingested yet' });

  return json(200, buildResponse(snap, now, { mode, suspended, note }));
};
