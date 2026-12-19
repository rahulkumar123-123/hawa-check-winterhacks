// CPCB National AQI breakpoints for PM2.5 (µg/m³). The official index is a
// 24-hour average; we apply it to hourly values and label the result an
// "hourly NAQI-equivalent" everywhere it is shown.

export type Category =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type Action = 'Go' | 'Caution' | 'Indoors';

interface Band {
  category: Category;
  cLo: number;
  cHi: number;
  iLo: number;
  iHi: number;
  color: string;
}

export const PM25_BANDS: Band[] = [
  { category: 'Good', cLo: 0, cHi: 30, iLo: 0, iHi: 50, color: '#2e7d32' },
  { category: 'Satisfactory', cLo: 30, cHi: 60, iLo: 50, iHi: 100, color: '#8bc34a' },
  { category: 'Moderate', cLo: 60, cHi: 90, iLo: 100, iHi: 200, color: '#fbc02d' },
  { category: 'Poor', cLo: 90, cHi: 120, iLo: 200, iHi: 300, color: '#f57c00' },
  { category: 'Very Poor', cLo: 120, cHi: 250, iLo: 300, iHi: 400, color: '#d32f2f' },
  { category: 'Severe', cLo: 250, cHi: 500, iLo: 400, iHi: 500, color: '#7b1fa2' },
];

function band(pm25: number): Band {
  return PM25_BANDS.find((b) => pm25 <= b.cHi) ?? PM25_BANDS[PM25_BANDS.length - 1];
}

export function category(pm25: number): Category {
  return band(pm25).category;
}

export function categoryColor(pm25: number): string {
  return band(pm25).color;
}

/** Linear sub-index within the PM2.5 band, capped at 500. */
export function subIndex(pm25: number): number {
  const b = band(pm25);
  const c = Math.min(Math.max(pm25, 0), b.cHi);
  return Math.round(b.iLo + ((c - b.cLo) * (b.iHi - b.iLo)) / (b.cHi - b.cLo));
}

/**
 * Advice for a 2-3 hour outdoor session. Poor is Caution rather than fine:
 * a long session is the "prolonged or heavy exertion" health guidance warns about.
 */
export function action(pm25: number): Action {
  const c = category(pm25);
  if (c === 'Good' || c === 'Satisfactory') return 'Go';
  if (c === 'Moderate' || c === 'Poor') return 'Caution';
  return 'Indoors';
}

export const ACTION_ADVICE: Record<Action, string> = {
  Go: 'A full session outdoors is fine',
  Caution: 'Keep it to ~90 min and ease off hard efforts',
  Indoors: 'Move indoors or skip today',
};
