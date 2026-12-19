// Writes SYNTHETIC data to public/dev-mock.json for UI development only.
// Not committed and never used for the demo; the demo uses real recorded data.
import { writeFileSync } from 'node:fs';
import { GROUNDS } from '../amplify/functions/shared/grounds';
import { buildResponse } from '../amplify/functions/shared/response';
import type { Snapshot } from '../amplify/functions/shared/sources';

const now = new Date('2026-12-19T03:30:00Z');
const HOUR = 3_600_000;
const start = Date.parse('2026-12-18T18:30:00Z');
const fc = Array.from({ length: 48 }, (_, i) => ({
  time: new Date(start + i * HOUR).toISOString(),
  pm25: 150 - 75 * Math.exp(-(((i % 24) - 15) ** 2) / 8),
}));
const ago = (h: number) => new Date(now.getTime() - h * HOUR).toISOString();
const snap: Snapshot = {
  fetchedAt: now.toISOString(),
  grounds: GROUNDS,
  stations: [
    { id: 'm1', name: 'MOCK near station', lat: 28.6858, lon: 77.2165, kind: 'reference' },
    { id: 'm2', name: 'MOCK mid station', lat: 28.712, lon: 77.19, kind: 'reference' },
    { id: 'm3', name: 'MOCK far station', lat: 28.64, lon: 77.28, kind: 'reference' },
    { id: 'm4', name: 'MOCK low-cost', lat: 28.70, lon: 77.20, kind: 'lowcost' },
  ],
  readings: [
    { stationId: 'm1', pm25: 168, observedAt: ago(0.3) },
    { stationId: 'm2', pm25: 140, observedAt: ago(2.2) },
    { stationId: 'm3', pm25: 70, observedAt: ago(5.1) },
    { stationId: 'm4', pm25: 190, observedAt: ago(9) },
  ],
  forecasts: Object.fromEntries(GROUNDS.map((g) => [g.id, fc])),
};
writeFileSync('public/dev-mock.json', JSON.stringify(buildResponse(snap, now, { mode: 'replay', note: 'SYNTHETIC development data' })));
console.log('wrote public/dev-mock.json');
