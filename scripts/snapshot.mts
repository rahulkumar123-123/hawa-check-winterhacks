// Local helper: take a live all-India snapshot (stations everywhere, forecasts
// for every grid cell with a sports complex), print how the complexes come
// out, and optionally save it as the replay fixture.
//   OPENAQ_API_KEY=... npx tsx scripts/snapshot.mts [out.json] [note]
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { complexCells } from '../amplify/functions/shared/geo';
import { buildMapResponse, buildNearResponse } from '../amplify/functions/shared/response';
import { takeSnapshot } from '../amplify/functions/shared/sources';

const key = process.env.OPENAQ_API_KEY;
if (!key) throw new Error('Set OPENAQ_API_KEY');

const t0 = Date.now();
const cells = complexCells();
const snap = await takeSnapshot(cells, key);
const now = new Date(snap.fetchedAt);
const raw = JSON.stringify(snap);
console.log(
  `${snap.stations.length} stations, ${snap.readings.length} readings, ${cells.length} forecast cells in ${((Date.now() - t0) / 1000).toFixed(0)} s`,
);
console.log(`snapshot ${Math.round(raw.length / 1024)} KB raw, ${Math.round(gzipSync(raw).length / 1024)} KB gzipped`);

const t1 = Date.now();
const map = buildMapResponse(snap, now, { mode: 'live' });
console.log(`scored ${map.complexes.length} complexes in ${Date.now() - t1} ms\n`);

const tally = new Map<string, number>();
for (const c of map.complexes) {
  const k = `${c.now?.action ?? 'none'} / ${c.level}`;
  tally.set(k, (tally.get(k) ?? 0) + 1);
}
for (const [k, n] of [...tally].sort()) console.log(`  ${k.padEnd(18)} ${n}`);

for (const [label, lat, lon] of [
  ['ITO, Delhi', 28.6286, 77.241],
  ['Bandra, Mumbai', 19.0596, 72.8295],
  ['Rural Jharkhand', 23.9, 84.6],
] as const) {
  const r = buildNearResponse(snap, lat, lon, now, { mode: 'live' });
  console.log(`\n== ${label}: here ${r.here.now?.action} (${r.here.confidence.level}) · ${r.here.provenance}`);
  console.log(`   ${r.headline}`);
  for (const g of r.grounds.slice(0, 3)) console.log(`   - ${g.ground.name}: ${g.confidence.level} · ${g.provenance}`);
}

const out = process.argv[2];
if (out) {
  const note =
    process.argv[3] ??
    `Recorded live from OpenAQ + Open-Meteo on ${now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`;
  writeFileSync(out, JSON.stringify({ ...snap, note }));
  console.log(`\nsaved ${out}`);
}
