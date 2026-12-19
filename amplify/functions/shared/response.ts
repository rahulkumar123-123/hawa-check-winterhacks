import { PARAMS, estimateGround, recommend } from './score';
import type { Snapshot } from './sources';

export function buildResponse(
  snap: Snapshot,
  now: Date,
  opts: { mode: 'live' | 'replay'; suspended?: boolean; note?: string },
) {
  const estimates = snap.grounds.map((g) =>
    estimateGround(g, snap.stations, snap.readings, snap.forecasts[g.id] ?? [], now),
  );
  const rec = recommend(estimates, now, { suspended: opts.suspended });
  return {
    mode: opts.mode,
    note: opts.note,
    snapshotAt: snap.fetchedAt,
    params: PARAMS,
    stations: snap.stations,
    ...rec,
    attribution: [
      'Station data: OpenAQ (openaq.org), originally from CPCB/DPCC and other providers',
      'Forecast: Copernicus Atmosphere Monitoring Service (CAMS) via Open-Meteo (open-meteo.com), CC BY 4.0',
    ],
  };
}

export type ApiResponse = ReturnType<typeof buildResponse>;
