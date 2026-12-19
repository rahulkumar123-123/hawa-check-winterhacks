import { describe, expect, it } from 'vitest';
import { action, category, subIndex } from './naqi';
import {
  ForecastPoint,
  Ground,
  Reading,
  Station,
  estimateGround,
  freshness,
  haversineKm,
  overlapFraction,
  recommend,
} from './score';

// 09:00 IST on a smog morning.
const NOW = new Date('2026-12-19T03:30:00Z');
const HOUR = 3600_000;

// Hourly forecast on the IST hour with a winter diurnal shape:
// high overnight/morning, dip mid-afternoon, rising again in the evening.
function forecast(scale = 1): ForecastPoint[] {
  const start = Date.parse('2026-12-18T18:30:00Z'); // 00:00 IST
  return Array.from({ length: 48 }, (_, i) => {
    const istHour = i % 24;
    const pm25 = (150 - 70 * Math.exp(-((istHour - 15) ** 2) / 8)) * scale;
    return { time: new Date(start + i * HOUR).toISOString(), pm25 };
  });
}

const near: Ground = { id: 'A', name: 'Ground A', lat: 28.6862, lon: 77.2217 };
const far: Ground = { id: 'C', name: 'Ground C', lat: 28.6862, lon: 77.3037 }; // ~8 km east

const stations: Station[] = [
  { id: 's1', name: 'North Campus', lat: 28.6898, lon: 77.2217, kind: 'reference' }, // 0.4 km from A
  { id: 's2', name: 'Far East', lat: 28.6862, lon: 77.3857, kind: 'reference' }, // 8 km from C
];

const ago = (h: number) => new Date(NOW.getTime() - h * HOUR).toISOString();

describe('naqi', () => {
  it('maps PM2.5 to CPCB categories and actions', () => {
    expect(category(25)).toBe('Good');
    expect(category(75)).toBe('Moderate');
    expect(category(200)).toBe('Very Poor');
    expect(action(45)).toBe('Go');
    expect(action(110)).toBe('Caution');
    expect(action(130)).toBe('Indoors');
    expect(subIndex(30)).toBe(50);
    expect(subIndex(90)).toBe(200);
  });
});

describe('estimateGround', () => {
  it('trusts a fresh station next door more than a distant stale one', () => {
    const readings: Reading[] = [
      { stationId: 's1', pm25: 120, observedAt: ago(1 / 3) },
      { stationId: 's2', pm25: 60, observedAt: ago(5) },
    ];
    const a = estimateGround(near, stations, readings, forecast(), NOW);
    const c = estimateGround(far, stations, readings, forecast(), NOW);
    expect(haversineKm(near.lat, near.lon, 28.6898, 77.2217)).toBeCloseTo(0.4, 1);
    expect(a.confidence.level).toBe('High');
    expect(c.confidence.level).toBe('Low');
    expect(a.sigma).toBeLessThan(c.sigma);
    expect(a.provenance).toMatch(/North Campus, 0.4 km away, 20 min ago/);
  });

  it('does not let a stale low reading win the ranking', () => {
    // C's only station read low 5 h ago; A's next-door station reads at the forecast.
    // Nearest-station logic would pick C. We should pick A.
    const fc = forecast();
    const readings: Reading[] = [
      { stationId: 's1', pm25: 140, observedAt: ago(1 / 3) },
      { stationId: 's2', pm25: 50, observedAt: ago(5) },
    ];
    const ests = [near, far].map((g) => estimateGround(g, stations, readings, fc, NOW));
    const rec = recommend(ests, NOW);
    expect(rec.best?.groundId).toBe('A');
    expect(rec.tooCloseToCall).toBe(false);
  });

  it('recommends the afternoon dip, time first', () => {
    const readings: Reading[] = [{ stationId: 's1', pm25: 150, observedAt: ago(0.5) }];
    const rec = recommend([estimateGround(near, stations, readings, forecast(), NOW)], NOW);
    const startIST = (Date.parse(rec.best!.start) / HOUR + 5.5) % 24;
    expect(startIST).toBeGreaterThanOrEqual(13);
    expect(startIST).toBeLessThanOrEqual(16);
    expect(rec.headline).toMatch(/^Best: \d+ PM–\d+ PM at Ground A/);
  });

  it('ignores readings older than 6 h but still shows them', () => {
    const readings: Reading[] = [{ stationId: 's2', pm25: 30, observedAt: ago(8) }];
    const c = estimateGround(far, stations, readings, forecast(), NOW);
    expect(c.evidence).toHaveLength(1);
    expect(c.evidence[0].used).toBe(false);
    expect(c.evidence[0].freshness).toBe('Old');
    expect(c.logRatio).toBe(0);
    expect(c.provenance).toMatch(/^Forecast only/);
    expect(c.confidence.level).toBe('Low');
  });

  it('corrects a forecast that runs low using the nearby station', () => {
    const readings: Reading[] = [{ stationId: 's1', pm25: 300, observedAt: ago(0.25) }];
    const a = estimateGround(near, stations, readings, forecast(), NOW);
    const nowHour = a.hours.find((h) => Math.abs(Date.parse(h.time) - NOW.getTime()) < HOUR)!;
    expect(nowHour.est).toBeGreaterThan(nowHour.model * 1.5);
  });

  it('calls it too close when two grounds have similar fresh evidence', () => {
    const twin: Ground = { id: 'B', name: 'Ground B', lat: 28.6875, lon: 77.2217 };
    const readings: Reading[] = [{ stationId: 's1', pm25: 140, observedAt: ago(0.3) }];
    const ests = [near, twin].map((g) => estimateGround(g, stations, readings, forecast(), NOW));
    const rec = recommend(ests, NOW);
    expect(rec.tooCloseToCall).toBe(true);
    expect(rec.headline).toMatch(/too close to call/);
  });

  it('forces Indoors when outdoor sports are suspended', () => {
    const readings: Reading[] = [{ stationId: 's1', pm25: 40, observedAt: ago(0.3) }];
    const rec = recommend([estimateGround(near, stations, readings, forecast(0.3), NOW)], NOW, { suspended: true });
    expect(rec.best?.action).toBe('Indoors');
    expect(rec.headline).toMatch(/restricted by local order/);
  });
});

describe('helpers', () => {
  it('buckets freshness', () => {
    expect(freshness(0.5)).toBe('Live');
    expect(freshness(2)).toBe('Recent');
    expect(freshness(4)).toBe('Stale');
    expect(freshness(7)).toBe('Old');
  });
  it('measures overlap against the narrower range', () => {
    expect(overlapFraction([0, 10], [5, 15])).toBeCloseTo(0.5);
    expect(overlapFraction([0, 10], [20, 30])).toBe(0);
    expect(overlapFraction([2, 4], [0, 10])).toBe(1);
  });
});
