'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ApiResponse, MapResponse } from '@/amplify/functions/shared/response';
import type { Action } from '@/amplify/functions/shared/naqi';
import { inIndia } from '@/amplify/functions/shared/india';
import { Complexes, DayStrip, HereCard, Method, RecommendationCard, SAFETY, stamp } from './components/Planner';
import { LOCAL, fetchMap, fetchNear, type Mode } from './lib/api';

// Leaflet needs `window`; the site is a static export, so load the map client-side only.
const SafetyMap = dynamic(() => import('./components/SafetyMap'), {
  ssr: false,
  loading: () => <div className="bg-border/40 h-full w-full" />,
});

const NEAR_RADIUS_KM = 25;

interface Point {
  lat: number;
  lon: number;
}

function pointFromHash(): Point | null {
  const m = /^#(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(window.location.hash);
  return m ? { lat: Number(m[1]), lon: Number(m[2]) } : null;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>(LOCAL ? 'replay' : 'live');
  const [suspended, setSuspended] = useState(false);
  const [map, setMap] = useState<MapResponse | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [near, setNear] = useState<ApiResponse | null>(null);
  const [nearError, setNearError] = useState<string | null>(null);
  const [loadingNear, setLoadingNear] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pick = useCallback((lat: number, lon: number) => {
    if (!inIndia(lat, lon)) {
      setMessage('That spot is outside India. Pick a point inside the country.');
      return;
    }
    setMessage(null);
    const p = { lat: Math.round(lat * 1e4) / 1e4, lon: Math.round(lon * 1e4) / 1e4 };
    setPoint(p);
    window.history.replaceState(null, '', `#${p.lat},${p.lon}`);
  }, []);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setMessage('Location is not available in this browser. Tap anywhere on the map instead.');
      return;
    }
    setMessage('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => pick(pos.coords.latitude, pos.coords.longitude),
      (err) =>
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Tap anywhere on the map instead.'
            : 'Could not get your location. Tap anywhere on the map instead.',
        ),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  };

  useEffect(() => {
    const p = pointFromHash();
    if (p) setPoint(p);
  }, []);

  useEffect(() => {
    let live = true;
    setMapError(null);
    fetchMap({ mode, suspended })
      .then((m) => live && setMap(m))
      .catch((e) => live && setMapError((e as Error).message));
    return () => {
      live = false;
    };
  }, [mode, suspended]);

  useEffect(() => {
    if (!point) return;
    let live = true;
    setLoadingNear(true);
    setNearError(null);
    fetchNear(point.lat, point.lon, { mode, suspended })
      .then((r) => live && setNear(r))
      .catch((e) => live && setNearError((e as Error).message))
      .finally(() => live && setLoadingNear(false));
    return () => {
      live = false;
    };
  }, [point, mode, suspended]);

  const nearby = useMemo(() => new Set(near?.complexes.map((c) => c.id) ?? []), [near]);
  const counts = useMemo(() => {
    const n: Record<Action, number> = { Go: 0, Caution: 0, Indoors: 0 };
    for (const c of map?.complexes ?? []) if (c.now) n[c.now.action]++;
    return n;
  }, [map]);

  return (
    <main className="lg:grid lg:h-screen lg:grid-cols-[minmax(0,1fr)_480px]">
      <div className="relative h-[55vh] lg:h-screen">
        <SafetyMap
          complexes={map?.complexes ?? []}
          stations={map?.stations ?? []}
          point={point}
          radiusKm={near?.radiusKm ?? NEAR_RADIUS_KM}
          nearby={nearby}
          onPick={pick}
        />
        <MapLegend />
      </div>

      <aside className="px-4 py-5 lg:overflow-y-auto lg:px-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Clear Air Window</h1>
          <p className="text-muted mt-1 text-sm">
            Is the air safe for outdoor sport right now? {map ? map.complexes.length.toLocaleString('en-IN') : '2,500+'} sports
            complexes across India, rated on the pessimistic end of an honest range.
          </p>
        </header>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={locate} className="bg-accent rounded-lg px-3 py-2 text-sm font-semibold text-white dark:text-black">
            Use my location
          </button>
          <span className="text-muted text-sm">or tap anywhere on the map</span>
        </div>
        {message && <p className="mt-2 text-sm">{message}</p>}

        <Controls mode={mode} setMode={setMode} suspended={suspended} setSuspended={setSuspended} />

        {mapError && <p className="mt-4 rounded-lg border border-red-700 p-3 text-sm">Could not load the map: {mapError}</p>}
        {map && (
          <p className="text-muted mt-3 text-xs">
            {map.mode === 'replay' ? 'Replaying recorded data from ' : 'Data as of '}
            <span className="font-medium">{stamp(map.snapshotAt)}</span> IST{map.note && <> · {map.note}</>}
          </p>
        )}

        {!point && map && (
          <section className="border-border bg-surface mt-4 rounded-xl border p-5">
            <p className="text-sm font-semibold">Right now across India</p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {(['Go', 'Caution', 'Indoors'] as const).map((a) => (
                <span key={a} className={`rounded-md px-2.5 py-1 font-semibold ${SAFETY[a].style}`}>
                  {counts[a].toLocaleString('en-IN')} {SAFETY[a].label.toLowerCase()}
                </span>
              ))}
            </div>
            <p className="text-muted mt-3 text-sm">
              Each dot is a stadium or sports centre. Faded dots have no fresh station nearby, so their rating leans on
              the regional forecast and errs on the cautious side. Pick a spot to see the complexes around it, the best
              time to play today, and the station reports behind each answer.
            </p>
          </section>
        )}

        {point && (
          <div className={`mt-4 ${loadingNear ? 'opacity-60 transition-opacity' : 'transition-opacity'}`}>
            {nearError && <p className="rounded-lg border border-red-700 p-3 text-sm">Could not check this spot: {nearError}</p>}
            {!near && loadingNear && <p className="text-muted text-sm">Checking the air around this spot…</p>}
            {near && (
              <>
                <HereCard data={near} />
                <RecommendationCard data={near} />
                <DayStrip data={near} />
                <Complexes
                  data={near}
                  onSelect={(id) => {
                    const c = near.complexes.find((x) => x.id === id);
                    if (c) pick(c.lat, c.lon);
                  }}
                />
                <Method data={near} />
              </>
            )}
          </div>
        )}
      </aside>
    </main>
  );
}

function Controls(props: {
  mode: Mode;
  setMode: (m: Mode) => void;
  suspended: boolean;
  setSuspended: (b: boolean) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div className="border-border bg-surface inline-flex rounded-lg border p-0.5 text-sm" role="group">
        {(['live', 'replay'] as const).map((m) => (
          <button
            key={m}
            onClick={() => props.setMode(m)}
            className={`rounded-md px-3 py-1.5 ${props.mode === m ? 'bg-accent text-white dark:text-black' : 'text-muted'}`}
            aria-pressed={props.mode === m}
          >
            {m === 'live' ? 'Live' : 'Replay: smog night'}
          </button>
        ))}
      </div>
      <label className="text-muted flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={props.suspended}
          onChange={(e) => props.setSuspended(e.target.checked)}
          className="accent-red-700"
        />
        Outdoor activity restricted by local order (e.g. GRAP)
      </label>
    </div>
  );
}

function MapLegend() {
  return (
    <div className="bg-surface/90 border-border absolute bottom-6 left-2 z-[1000] rounded-lg border px-2 py-1.5 text-[11px] shadow sm:px-3 sm:py-2 sm:text-xs">
      {(['Go', 'Caution', 'Indoors'] as const).map((a) => (
        <div key={a} className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3" style={{ background: SAFETY[a].color }} />
          {SAFETY[a].label} now
        </div>
      ))}
      <div className="text-muted mt-1 hidden sm:block">Faded = less certain · ○ = station</div>
      <div className="text-muted hidden sm:block">Not medical advice</div>
    </div>
  );
}
