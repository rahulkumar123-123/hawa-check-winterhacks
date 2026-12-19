// Local helper: take a live snapshot for the configured grounds, print each
// ground's nearby stations with distance and report age, and save it as JSON.
//   OPENAQ_API_KEY=... npx tsx scripts/snapshot.ts [out.json]
import { writeFileSync } from 'node:fs';
import { GROUNDS } from '../amplify/functions/shared/grounds';
import { estimateGround, haversineKm } from '../amplify/functions/shared/score';
import { takeSnapshot } from '../amplify/functions/shared/sources';

const key = process.env.OPENAQ_API_KEY;
if (!key) throw new Error('Set OPENAQ_API_KEY');

const snap = await takeSnapshot(GROUNDS, key);
const now = new Date(snap.fetchedAt);
const byId = new Map(snap.readings.map((r) => [r.stationId, r]));

for (const g of GROUNDS) {
  console.log(`\n== ${g.name} (${g.lat}, ${g.lon})`);
  const rows = snap.stations
    .map((s) => ({ s, d: haversineKm(g.lat, g.lon, s.lat, s.lon), r: byId.get(s.id) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6);
  for (const { s, d, r } of rows) {
    const age = r ? ((now.getTime() - Date.parse(r.observedAt)) / 3_600_000).toFixed(1) + ' h' : 'no reading';
    console.log(`  ${d.toFixed(2).padStart(6)} km  ${s.kind.padEnd(9)} ${String(r?.pm25 ?? '-').padStart(6)}  ${age.padStart(10)}  ${s.name} [${s.id}]`);
  }
  const est = estimateGround(g, snap.stations, snap.readings, snap.forecasts[g.id], now);
  console.log(`  -> ${est.confidence.level}: ${est.provenance}`);
}

const out = process.argv[2];
if (out) {
  writeFileSync(out, JSON.stringify(snap, null, 1));
  console.log(`\nsaved ${out}`);
}
