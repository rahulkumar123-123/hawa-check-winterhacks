// Fetches station readings (OpenAQ v3) and the hourly forecast (Open-Meteo,
// CAMS) for each ground, and bundles them into one snapshot.

import type { ForecastPoint, Ground, Reading, Station } from './score';
import { haversineKm } from './score';

export interface Snapshot {
  fetchedAt: string;
  grounds: Ground[];
  stations: Station[];
  readings: Reading[];
  forecasts: Record<string, ForecastPoint[]>; // by ground id
}

const OPENAQ = 'https://api.openaq.org/v3';
const PM25_PARAMETER_ID = 2;
const RADIUS_M = 25_000;
const MAX_STATIONS = 25;
const DEAD_AFTER_MS = 2 * 86_400_000; // skip locations silent for 2+ days

interface OpenAQLocation {
  id: number;
  name: string;
  isMonitor: boolean;
  coordinates: { latitude: number; longitude: number };
  provider?: { name: string };
  sensors: { id: number; parameter: { id: number; name: string } }[];
  datetimeLast?: { utc: string } | null;
}

interface OpenAQLatest {
  datetime: { utc: string };
  value: number;
  sensorsId: number;
}

async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    throw new Error(`${res.status} ${res.statusText} for ${url.split('?')[0]}`);
  }
}

export async function nearbyStations(
  grounds: Ground[],
  apiKey: string,
): Promise<{ station: Station; pm25SensorId: number }[]> {
  const headers = { 'X-API-Key': apiKey };
  const seen = new Map<number, { station: Station; pm25SensorId: number; minDist: number }>();
  for (const g of grounds) {
    const url = `${OPENAQ}/locations?coordinates=${g.lat},${g.lon}&radius=${RADIUS_M}&parameters_id=${PM25_PARAMETER_ID}&limit=100`;
    const { results } = await getJson<{ results: OpenAQLocation[] }>(url, headers);
    for (const loc of results) {
      const sensor = loc.sensors.find((s) => s.parameter.id === PM25_PARAMETER_ID);
      if (!sensor) continue;
      // OpenAQ keeps retired duplicates (e.g. 2018-era CPCB ids); they would only waste requests.
      const last = loc.datetimeLast?.utc ? Date.parse(loc.datetimeLast.utc) : 0;
      if (Date.now() - last > DEAD_AFTER_MS) continue;
      const dist = haversineKm(g.lat, g.lon, loc.coordinates.latitude, loc.coordinates.longitude);
      const prev = seen.get(loc.id);
      if (prev) {
        prev.minDist = Math.min(prev.minDist, dist);
        continue;
      }
      seen.set(loc.id, {
        station: {
          id: String(loc.id),
          name: loc.name,
          lat: loc.coordinates.latitude,
          lon: loc.coordinates.longitude,
          kind: loc.isMonitor ? 'reference' : 'lowcost',
          provider: loc.provider?.name,
        },
        pm25SensorId: sensor.id,
        minDist: dist,
      });
    }
  }
  // Keep the closest stations so one run stays well inside OpenAQ's 60 req/min.
  return [...seen.values()].sort((a, b) => a.minDist - b.minDist).slice(0, MAX_STATIONS);
}

export async function latestReadings(
  stations: { station: Station; pm25SensorId: number }[],
  apiKey: string,
): Promise<Reading[]> {
  const headers = { 'X-API-Key': apiKey };
  const readings: Reading[] = [];
  for (const { station, pm25SensorId } of stations) {
    try {
      const { results } = await getJson<{ results: OpenAQLatest[] }>(
        `${OPENAQ}/locations/${station.id}/latest`,
        headers,
      );
      const r = results.find((x) => x.sensorsId === pm25SensorId);
      // CPCB feeds occasionally carry zero/negative or absurd sentinel values.
      if (r && r.value > 0 && r.value < 1000) {
        readings.push({ stationId: station.id, pm25: r.value, observedAt: r.datetime.utc });
      }
    } catch (err) {
      console.warn(`latest failed for station ${station.id}: ${(err as Error).message}`);
    }
  }
  return readings;
}

export async function hourlyForecast(g: Ground): Promise<ForecastPoint[]> {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${g.lat}&longitude=${g.lon}` +
    `&hourly=pm2_5&timezone=Asia%2FKolkata&past_days=1&forecast_days=2&timeformat=unixtime`;
  const d = await getJson<{ hourly: { time: number[]; pm2_5: (number | null)[] } }>(url);
  return d.hourly.time
    .map((t, i) => ({ time: new Date(t * 1000).toISOString(), pm25: d.hourly.pm2_5[i] }))
    .filter((p): p is ForecastPoint => typeof p.pm25 === 'number');
}

export async function takeSnapshot(grounds: Ground[], apiKey: string): Promise<Snapshot> {
  const located = await nearbyStations(grounds, apiKey);
  const [readings, forecastList] = await Promise.all([
    latestReadings(located, apiKey),
    Promise.all(grounds.map(hourlyForecast)),
  ]);
  return {
    fetchedAt: new Date().toISOString(),
    grounds,
    stations: located.map((l) => l.station),
    readings,
    forecasts: Object.fromEntries(grounds.map((g, i) => [g.id, forecastList[i]])),
  };
}
