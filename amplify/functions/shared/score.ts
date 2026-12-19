// Confidence-weighted comparison of places for outdoor activity.
//
// Each ground starts from the hourly CAMS forecast (Open-Meteo), which gives
// the shape of the day. Nearby stations then correct its level: each station
// contributes the ratio "measured / forecast" at the hour it last reported,
// weighted down by distance and by how old that report is. A ground with a
// fresh station next door gets a narrow range; a ground with only a distant,
// hours-old reading falls back toward the forecast with a wide range.
// Options are ranked on the pessimistic end (P80) so a stale low number
// cannot win on luck.
//
// The numeric parameters are engineering priors, not published constants.

import { Action, Category, action, category, subIndex } from './naqi';

export interface Ground {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Station {
  id: string;
  name: string;
  lat: number;
  lon: number;
  kind: 'reference' | 'lowcost';
  provider?: string;
}

export interface Reading {
  stationId: string;
  pm25: number;
  observedAt: string; // ISO 8601, station's own timestamp
}

export interface ForecastPoint {
  time: string; // ISO 8601 start of hour, UTC
  pm25: number;
}

export const PARAMS = {
  lengthKm: 3, // L: distance decay
  ageH: 3, // T: report-age decay
  shrink: 0.3, // k: pull toward the raw forecast when evidence is thin
  maxAgeH: 6, // older readings are shown but not used
  maxDistKm: 25,
  ratioMin: 0.33,
  ratioMax: 3,
  sigmaModel: 0.5, // log-space spread of the uncorrected forecast
  lowcostQuality: 0.5,
  windowH: 2,
  practiceStartHourIST: 6, // earliest window start (IST)
  practiceEndHourIST: 18, // latest window end
  tieOverlap: 0.5,
  tieMargin: 0.1, // rival's pessimistic value within 10% of the best
};

export type Freshness = 'Live' | 'Recent' | 'Stale' | 'Old';
export type Level = 'High' | 'Medium' | 'Low';

const HOUR = 3600_000;
const Z80 = 0.8416;
const IST_OFFSET_MS = 5.5 * HOUR;

export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(bLat - aLat);
  const dLon = r(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function freshness(ageH: number): Freshness {
  if (ageH <= 1) return 'Live';
  if (ageH <= 3) return 'Recent';
  if (ageH <= 6) return 'Stale';
  return 'Old';
}

/** Log-space uncertainty from how far the evidence is from the ground. */
const sigmaDist = (km: number) => Math.min(0.5, 0.1 + 0.045 * km);
/** Log-space uncertainty from how old the evidence is. */
const sigmaAge = (h: number) => Math.min(0.4, 0.05 * h);
/** Extra uncertainty for hours further ahead of now. */
const sigmaLead = (h: number) => Math.min(0.25, 0.02 * Math.max(0, h));

function forecastAt(forecast: ForecastPoint[], t: number): number | undefined {
  let best: ForecastPoint | undefined;
  let bestGap = Infinity;
  for (const f of forecast) {
    const gap = Math.abs(Date.parse(f.time) - t);
    if (gap < bestGap) {
      bestGap = gap;
      best = f;
    }
  }
  return best && bestGap <= 1.5 * HOUR ? best.pm25 : undefined;
}

export interface Evidence {
  stationId: string;
  name: string;
  kind: Station['kind'];
  distanceKm: number;
  ageH: number;
  freshness: Freshness;
  pm25: number;
  observedAt: string;
  used: boolean;
  reason?: string;
  ratio?: number;
  weight?: number;
}

export interface ConfidenceFactor {
  factor: 'distance' | 'age' | 'sensor' | 'agreement' | 'evidence';
  level: Level;
  detail: string;
}

export interface Confidence {
  level: Level;
  reason: string;
  factors: ConfidenceFactor[];
}

export interface HourEstimate {
  time: string;
  model: number;
  est: number;
  p20: number;
  p80: number;
  category: Category;
}

export interface GroundEstimate {
  ground: Ground;
  logRatio: number;
  sigma: number; // log-space, before lead time
  evidence: Evidence[];
  confidence: Confidence;
  provenance: string;
  hours: HourEstimate[];
}

const LEVEL_RANK: Record<Level, number> = { High: 0, Medium: 1, Low: 2 };

function fmtAge(h: number): string {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min ago`;
  return `${h < 10 ? h.toFixed(1).replace(/\.0$/, '') : Math.round(h)} h ago`;
}

function fmtKm(km: number): string {
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function estimateGround(
  ground: Ground,
  stations: Station[],
  readings: Reading[],
  forecast: ForecastPoint[],
  now: Date,
  p = PARAMS,
): GroundEstimate {
  const nowMs = now.getTime();
  const byId = new Map(stations.map((s) => [s.id, s]));
  const evidence: Evidence[] = [];

  for (const r of readings) {
    const s = byId.get(r.stationId);
    if (!s || !(r.pm25 >= 0)) continue;
    const distanceKm = haversineKm(ground.lat, ground.lon, s.lat, s.lon);
    if (distanceKm > p.maxDistKm) continue;
    const t = Date.parse(r.observedAt);
    const ageH = Math.max(0, (nowMs - t) / HOUR);
    const ev: Evidence = {
      stationId: s.id,
      name: s.name,
      kind: s.kind,
      distanceKm,
      ageH,
      freshness: freshness(ageH),
      pm25: r.pm25,
      observedAt: r.observedAt,
      used: false,
    };
    const model = forecastAt(forecast, t);
    if (ageH > p.maxAgeH) ev.reason = `older than ${p.maxAgeH} h`;
    else if (model === undefined || model <= 0) ev.reason = 'no forecast for that hour';
    else {
      const ratio = Math.min(p.ratioMax, Math.max(p.ratioMin, r.pm25 / model));
      const q = s.kind === 'reference' ? 1 : p.lowcostQuality;
      ev.used = true;
      ev.ratio = ratio;
      ev.weight = q * Math.exp(-distanceKm / p.lengthKm) * Math.exp(-ageH / p.ageH);
    }
    evidence.push(ev);
  }
  evidence.sort((a, b) => (b.weight ?? -1) - (a.weight ?? -1) || a.distanceKm - b.distanceKm);

  const used = evidence.filter((e) => e.used);
  const W = used.reduce((acc, e) => acc + e.weight!, 0);
  const logRatio = W > 0 ? used.reduce((acc, e) => acc + e.weight! * Math.log(e.ratio!), 0) / (p.shrink + W) : 0;

  // Uncertainty: blend the evidence's own uncertainty with the raw model's,
  // in proportion to how much evidence there is.
  let sigma = p.sigmaModel;
  let spread = 0;
  let effectiveN = 0;
  if (W > 0) {
    const meanLog = used.reduce((acc, e) => acc + e.weight! * Math.log(e.ratio!), 0) / W;
    spread = Math.sqrt(used.reduce((acc, e) => acc + e.weight! * (Math.log(e.ratio!) - meanLog) ** 2, 0) / W);
    effectiveN = W ** 2 / used.reduce((acc, e) => acc + e.weight! ** 2, 0);
    const evVar =
      used.reduce((acc, e) => acc + e.weight! * (sigmaDist(e.distanceKm) ** 2 + sigmaAge(e.ageH) ** 2), 0) / W +
      spread ** 2;
    const f = W / (p.shrink + W);
    sigma = Math.sqrt(f * evVar + (1 - f) * p.sigmaModel ** 2);
  }

  const confidence = rateConfidence(used[0], spread, effectiveN);
  const provenance = used[0]
    ? `${used[0].kind === 'reference' ? 'Station' : 'Low-cost sensor'} ${used[0].name}, ${fmtKm(used[0].distanceKm)} away, ${fmtAge(used[0].ageH)}` +
      (used.length > 1 ? ` (+${used.length - 1} more)` : '')
    : evidence[0]
      ? `Forecast only: nearest report (${evidence[0].name}, ${fmtKm(evidence[0].distanceKm)}) is ${fmtAge(evidence[0].ageH)}, too old to use`
      : `Forecast only: no station within ${p.maxDistKm} km`;

  const hours: HourEstimate[] = forecast
    .filter((f) => Date.parse(f.time) >= nowMs - HOUR)
    .map((f) => {
      const lead = (Date.parse(f.time) - nowMs) / HOUR;
      const s = Math.sqrt(sigma ** 2 + sigmaLead(lead) ** 2);
      const est = f.pm25 * Math.exp(logRatio);
      return {
        time: f.time,
        model: round1(f.pm25),
        est: round1(est),
        p20: round1(est * Math.exp(-Z80 * s)),
        p80: round1(est * Math.exp(Z80 * s)),
        category: category(est),
      };
    });

  return { ground, logRatio, sigma, evidence, confidence, provenance, hours };
}

function rateConfidence(best: Evidence | undefined, spread: number, effectiveN: number): Confidence {
  if (!best) {
    const factors: ConfidenceFactor[] = [
      { factor: 'evidence', level: 'Low', detail: 'no usable station report; forecast only' },
    ];
    return { level: 'Low', reason: 'No recent station nearby; using the regional forecast', factors };
  }
  const d = best.distanceKm;
  const a = best.ageH;
  const factors: ConfidenceFactor[] = [
    {
      factor: 'distance',
      level: d < 1.5 ? 'High' : d <= 5 ? 'Medium' : 'Low',
      detail: `nearest usable station is ${fmtKm(d)} away`,
    },
    {
      factor: 'age',
      level: a <= 1 ? 'High' : a <= 3 ? 'Medium' : 'Low',
      detail: `its last report was ${fmtAge(a)}`,
    },
    {
      factor: 'sensor',
      level: best.kind === 'reference' ? 'High' : 'Medium',
      detail: best.kind === 'reference' ? 'reference-grade monitor' : 'low-cost sensor',
    },
  ];
  if (effectiveN >= 1.5) {
    factors.push({
      factor: 'agreement',
      level: spread < 0.15 ? 'High' : spread < 0.35 ? 'Medium' : 'Low',
      detail: `nearby stations ${spread < 0.15 ? 'agree' : 'disagree'} (±${Math.round(spread * 100)}%)`,
    });
  }
  const worst = factors.reduce((w, f) => (LEVEL_RANK[f.level] > LEVEL_RANK[w.level] ? f : w));
  const reason = worst.level === 'High' ? `Station ${fmtKm(d)} away, ${fmtAge(a)}` : capitalize(worst.detail);
  return { level: worst.level, reason, factors };
}

export interface WindowOption {
  groundId: string;
  start: string;
  end: string;
  est: number;
  p20: number;
  p80: number;
  decisionValue: number; // P80, or P90 when confidence is Low
  likely: Category; // category of the central estimate
  category: Category; // category of the decision value
  action: Action;
  naqi: number;
}

export interface Recommendation {
  generatedAt: string;
  suspended: boolean;
  best: WindowOption | null;
  bestGround: Ground | null;
  tooCloseToCall: boolean;
  tiedWith: string[];
  headline: string;
  windows: WindowOption[]; // best ground per window, by start time
  grounds: (GroundEstimate & { options: WindowOption[] })[];
}

function istHour(t: number): number {
  return new Date(t + IST_OFFSET_MS).getUTCHours();
}

export function fmtIST(iso: string): string {
  const d = new Date(Date.parse(iso) + IST_OFFSET_MS);
  const h = d.getUTCHours();
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1} ${suffix}`;
}

function windowsFor(g: GroundEstimate, nowMs: number, p = PARAMS): WindowOption[] {
  const out: WindowOption[] = [];
  // Plan for today's practice hours, or tomorrow's once today's are over.
  const istDay = (t: number) => Math.floor((t + IST_OFFSET_MS) / (24 * HOUR));
  const day = istHour(nowMs) + p.windowH <= p.practiceEndHourIST ? istDay(nowMs) : istDay(nowMs) + 1;
  const hours = g.hours.filter((h) => {
    const t = Date.parse(h.time);
    return t >= nowMs - HOUR && istDay(t) === day;
  });
  for (let i = 0; i + p.windowH <= hours.length; i++) {
    const slice = hours.slice(i, i + p.windowH);
    const startMs = Date.parse(slice[0].time);
    const endMs = Date.parse(slice[slice.length - 1].time) + HOUR;
    if (endMs - startMs !== p.windowH * HOUR) continue;
    const startH = istHour(startMs);
    if (startH < p.practiceStartHourIST || startH + p.windowH > p.practiceEndHourIST) continue;
    const mean = (k: 'est' | 'p20' | 'p80') => slice.reduce((acc, h) => acc + h[k], 0) / slice.length;
    const est = mean('est');
    const p20 = mean('p20');
    const p80 = mean('p80');
    const decisionValue = decide(est, p80, g.confidence.level);
    out.push({
      groundId: g.ground.id,
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
      est: round1(est),
      p20: round1(p20),
      p80: round1(p80),
      decisionValue: round1(decisionValue),
      likely: category(est),
      category: category(decisionValue),
      action: action(decisionValue),
      naqi: subIndex(est),
    });
  }
  return out;
}

/** The value we act on: P80, or P90 when confidence is Low (round toward the worse outcome). */
function decide(est: number, p80: number, level: Level): number {
  return level === 'Low' && est > 0 ? est * (p80 / est) ** (1.2816 / Z80) : p80;
}

export interface NowStatus {
  est: number;
  p20: number;
  p80: number;
  value: number; // decision value, as for windows
  category: Category;
  action: Action;
}

/** Is it OK to play right now? The current and next hour, judged like a window. */
export function nowStatus(g: GroundEstimate, now: Date): NowStatus | null {
  const nowMs = now.getTime();
  const slice = g.hours.filter((h) => Date.parse(h.time) + HOUR > nowMs).slice(0, 2);
  if (!slice.length) return null;
  const mean = (k: 'est' | 'p20' | 'p80') => slice.reduce((acc, h) => acc + h[k], 0) / slice.length;
  const est = mean('est');
  const p80 = mean('p80');
  const value = decide(est, p80, g.confidence.level);
  return {
    est: round1(est),
    p20: round1(mean('p20')),
    p80: round1(p80),
    value: round1(value),
    category: category(value),
    action: action(value),
  };
}

/** Overlap of two ranges as a fraction of the narrower one. */
export function overlapFraction(a: [number, number], b: [number, number]): number {
  const lo = Math.max(a[0], b[0]);
  const hi = Math.min(a[1], b[1]);
  const narrow = Math.min(a[1] - a[0], b[1] - b[0]);
  if (hi <= lo) return 0;
  return narrow > 0 ? (hi - lo) / narrow : 1;
}

export function recommend(
  estimates: GroundEstimate[],
  now: Date,
  opts: { suspended?: boolean } = {},
  p = PARAMS,
): Recommendation {
  const nowMs = now.getTime();
  const grounds = estimates.map((g) => ({ ...g, options: windowsFor(g, nowMs, p) }));
  const all = grounds.flatMap((g) => g.options);
  const byGround = new Map(grounds.map((g) => [g.ground.id, g]));

  // Best ground for each window start.
  const starts = [...new Set(all.map((o) => o.start))].sort();
  const windows = starts.map(
    (s) => all.filter((o) => o.start === s).sort((a, b) => a.decisionValue - b.decisionValue)[0],
  );

  const ranked = [...all].sort((a, b) => a.decisionValue - b.decisionValue);
  let best = ranked[0] ?? null;
  let tooCloseToCall = false;
  let tiedWith: string[] = [];

  if (best) {
    // Same window, other grounds: is the difference real? A rival ties when
    // its pessimistic value is close AND the ranges mostly overlap.
    const rivals = all.filter((o) => o.start === best!.start && o.groundId !== best!.groundId);
    const tied = rivals.filter(
      (o) =>
        o.decisionValue <= best!.decisionValue * (1 + p.tieMargin) &&
        overlapFraction([best!.p20, best!.p80], [o.p20, o.p80]) > p.tieOverlap,
    );
    if (tied.length) {
      tooCloseToCall = true;
      // Break the tie on data quality, not on the point estimate.
      const contenders = [best, ...tied].sort(
        (a, b) =>
          LEVEL_RANK[byGround.get(a.groundId)!.confidence.level] - LEVEL_RANK[byGround.get(b.groundId)!.confidence.level] ||
          byGround.get(a.groundId)!.sigma - byGround.get(b.groundId)!.sigma,
      );
      best = contenders[0];
      tiedWith = contenders.slice(1).map((o) => o.groundId);
    }
  }

  const suspended = !!opts.suspended;
  const bestGround = best ? byGround.get(best.groundId)!.ground : null;
  let headline: string;
  if (suspended) headline = 'Outdoor activity restricted by local order: stay indoors';
  else if (!best) headline = 'No outdoor window in the next 24 hours';
  else {
    const g = byGround.get(best.groundId)!;
    headline =
      `Best: ${fmtIST(best.start)}–${fmtIST(best.end)} at ${g.ground.name}` +
      (tooCloseToCall
        ? ` (too close to call with ${tiedWith.length > 2 ? `${tiedWith.length} others` : tiedWith.map((id) => byGround.get(id)!.ground.name).join(', ')}; picked on fresher data)`
        : '');
  }
  if (suspended && best) best = { ...best, action: 'Indoors' };

  return {
    generatedAt: now.toISOString(),
    suspended,
    best,
    bestGround,
    tooCloseToCall,
    tiedWith,
    headline,
    windows,
    grounds,
  };
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
