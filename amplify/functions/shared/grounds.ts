import type { Ground } from './score';

// Practice grounds for the demo campus (DU North Campus, Delhi).
// Coordinates are provisional until confirmed against OpenAQ station distances.
export const GROUNDS: Ground[] = [
  { id: 'stephens', name: "St. Stephen's ground", lat: 28.6851, lon: 77.2149 },
  { id: 'polo', name: 'Polo Ground', lat: 28.6905, lon: 77.2085 },
  { id: 'kmc', name: 'Kirori Mal ground', lat: 28.6862, lon: 77.2085 },
];
