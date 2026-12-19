'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ApiResponse } from '@/amplify/functions/shared/response';
import type { Evidence, Freshness, Level, WindowOption } from '@/amplify/functions/shared/score';
import { ACTION_ADVICE, categoryColor, PM25_BANDS } from '@/amplify/functions/shared/naqi';

const API = process.env.NEXT_PUBLIC_RECOMMEND_URL;

type Mode = 'live' | 'replay';

const IST = { timeZone: 'Asia/Kolkata' } as const;
const hourLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', hour12: true }).replace(' ', '').toLowerCase();
const stamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { ...IST, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const istDate = (iso: string) => new Date(iso).toLocaleDateString('en-CA', IST);
const dayWord = (iso: string, nowIso: string) => (istDate(iso) === istDate(nowIso) ? 'Today' : 'Tomorrow');

const ACTION_STYLE = {
  Go: 'bg-green-700 text-white',
  Caution: 'bg-amber-500 text-black',
  Indoors: 'bg-red-700 text-white',
} as const;

const LEVEL_STYLE: Record<Level, string> = {
  High: 'border-green-700 text-green-800 dark:text-green-300',
  Medium: 'border-amber-600 text-amber-800 dark:text-amber-300',
  Low: 'border-red-700 text-red-800 dark:text-red-300',
};

const FRESH_STYLE: Record<Freshness, string> = {
  Live: 'bg-green-700 text-white',
  Recent: 'bg-lime-600 text-white',
  Stale: 'bg-amber-500 text-black',
  Old: 'bg-zinc-400 text-black dark:bg-zinc-600 dark:text-white',
};

const LEVEL_OPACITY: Record<Level, number> = { High: 1, Medium: 0.75, Low: 0.5 };

export default function Home() {
  const [mode, setMode] = useState<Mode>('replay');
  const [suspended, setSuspended] = useState(false);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = API
        ? `${API}?mode=${mode}${suspended ? '&suspended=1' : ''}`
        : '/dev-mock.json';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [mode, suspended]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Clear Air Window</h1>
        <p className="text-muted mt-1 text-sm">
          When and where should the team practise today? DU North Campus, Delhi · cricket practice through winter smog
        </p>
      </header>

      <Controls mode={mode} setMode={setMode} suspended={suspended} setSuspended={setSuspended} />

      {error && (
        <p className="mt-4 rounded-lg border border-red-700 p-3 text-sm">Could not load: {error}</p>
      )}
      {!data && loading && <p className="text-muted mt-6 text-sm">Loading…</p>}

      {data && (
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <p className="text-muted mt-3 text-xs">
            {data.mode === 'replay' ? 'Replaying recorded data from ' : 'Data as of '}
            <span className="font-medium">{stamp(data.snapshotAt)}</span> IST
            {data.note && <> · {data.note}</>}
          </p>
          <RecommendationCard data={data} />
          <DayStrip data={data} />
          <Grounds data={data} />
          <Method data={data} />
        </div>
      )}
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
    <div className="flex flex-wrap items-center gap-3">
      <div className="border-border bg-surface inline-flex rounded-lg border p-0.5 text-sm" role="group">
        {(['live', 'replay'] as const).map((m) => (
          <button
            key={m}
            onClick={() => props.setMode(m)}
            className={`rounded-md px-3 py-1.5 ${props.mode === m ? 'bg-accent text-white dark:text-black' : 'text-muted'}`}
            aria-pressed={props.mode === m}
          >
            {m === 'live' ? 'Live' : 'Replay: smog morning'}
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
        Outdoor sports suspended by order (GRAP/CAQM)
      </label>
    </div>
  );
}

function RecommendationCard({ data }: { data: ApiResponse }) {
  const best = data.best;
  const g = data.grounds.find((x) => x.ground.id === best?.groundId);
  const act = best?.action ?? 'Indoors';
  return (
    <section className="border-border bg-surface mt-4 rounded-xl border p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-md px-2.5 py-1 text-sm font-semibold ${ACTION_STYLE[act]}`}>{act}</span>
        {data.tooCloseToCall && !data.suspended && (
          <span className="rounded-md border border-dashed px-2 py-0.5 text-xs font-medium">Too close to call</span>
        )}
        {g && !data.suspended && <ConfidenceBadge level={g.confidence.level} />}
      </div>
      <h2 className="mt-3 text-xl leading-snug font-semibold">
        {data.suspended || !best || !g
          ? data.headline
          : act === 'Indoors'
            ? 'No safe outdoor window'
            : `${dayWord(best.start, data.snapshotAt)} ${hourLabel(best.start)}–${hourLabel(best.end)} at ${g.ground.name}`}
      </h2>
      {act === 'Indoors' && best && g && !data.suspended && (
        <p className="mt-1 text-sm font-medium">
          Least bad: {dayWord(best.start, data.snapshotAt).toLowerCase()} {hourLabel(best.start)}–{hourLabel(best.end)} at{' '}
          {g.ground.name}
        </p>
      )}
      {best && g && !data.suspended && (
        <>
          <p className="mt-2 text-sm">
            Likely <b>{best.likely}</b> (hourly NAQI-equivalent ~{best.naqi}), plausible range{' '}
            {Math.round(best.p20)}–{Math.round(best.p80)} µg/m³ PM2.5.{' '}
            {best.category !== best.likely && <>Planning for <b>{best.category}</b> to be safe. </>}
            {ACTION_ADVICE[act]}.
          </p>
          <p className="text-muted mt-2 text-sm">
            {g.confidence.level} confidence: {g.confidence.reason}.
            {data.tooCloseToCall && (
              <>
                {' '}
                {data.tiedWith.map((id) => data.grounds.find((x) => x.ground.id === id)?.ground.name).join(', ')}{' '}
                {data.tiedWith.length > 1 ? 'are' : 'is'} within the margin of error, so pick by convenience;{' '}
                {g.ground.name} has the better data.
              </>
            )}
          </p>
        </>
      )}
      {data.suspended && <p className="mt-2 text-sm">{ACTION_ADVICE.Indoors}. A legal order outranks any estimate.</p>}
    </section>
  );
}

function ConfidenceBadge({ level }: { level: Level }) {
  return <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[level]}`}>{level} confidence</span>;
}

function DayStrip({ data }: { data: ApiResponse }) {
  if (!data.windows.length) return null;
  return (
    <section className="mt-6">
      <h3 className="text-sm font-semibold">
        Practice windows {dayWord(data.windows[0].start, data.snapshotAt).toLowerCase()} (best ground per slot, planning
        value in µg/m³)
      </h3>
      <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
        {data.windows.map((w: WindowOption) => {
          const isBest = data.best?.start === w.start;
          return (
            <div
              key={w.start}
              className={`min-w-14 flex-1 rounded-md p-1.5 text-center text-[11px] leading-tight ${isBest ? 'ring-foreground ring-2' : ''}`}
              style={{ background: categoryColor(w.decisionValue), color: w.decisionValue > 90 && w.decisionValue <= 120 ? '#000' : w.decisionValue > 60 && w.decisionValue <= 90 ? '#000' : '#fff' }}
              title={`${hourLabel(w.start)}–${hourLabel(w.end)}: ${w.category} (P80 ${Math.round(w.decisionValue)} µg/m³)`}
            >
              <div className="font-semibold">{hourLabel(w.start)}</div>
              <div>{Math.round(w.decisionValue)}</div>
            </div>
          );
        })}
      </div>
      <Legend />
    </section>
  );
}

function Legend() {
  return (
    <div className="text-muted mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
      {PM25_BANDS.map((b) => (
        <span key={b.category} className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: b.color }} />
          {b.category}
        </span>
      ))}
    </div>
  );
}

function Grounds({ data }: { data: ApiResponse }) {
  const start = data.best?.start;
  const rows = data.grounds.map((g) => ({ g, opt: g.options.find((o) => o.start === start) }));
  const max = Math.max(150, ...rows.map((r) => (r.opt?.p80 ?? 0) * 1.1));
  return (
    <section className="mt-6">
      <h3 className="text-sm font-semibold">
        Grounds compared{start ? ` for ${hourLabel(start)}–${hourLabel(data.best!.end)}` : ''}
      </h3>
      <p className="text-muted text-xs">Bars show the plausible PM2.5 range (20th–80th percentile). Wider and fainter means less certain.</p>
      <div className="mt-2 space-y-3">
        {rows.map(({ g, opt }) => (
          <GroundRow key={g.ground.id} g={g} opt={opt} max={max} isBest={g.ground.id === data.best?.groundId} />
        ))}
      </div>
    </section>
  );
}

function GroundRow({
  g,
  opt,
  max,
  isBest,
}: {
  g: ApiResponse['grounds'][number];
  opt?: WindowOption;
  max: number;
  isBest: boolean;
}) {
  const [open, setOpen] = useState(false);
  const top = g.evidence.find((e) => e.used) ?? g.evidence[0];
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <div className={`bg-surface rounded-xl border p-4 ${isBest ? 'border-accent' : 'border-border'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{g.ground.name}</span>
        {isBest && <span className="text-accent text-xs font-semibold">Recommended</span>}
        <span className="ml-auto flex items-center gap-2">
          {top && <FreshBadge f={top.freshness} />}
          <ConfidenceBadge level={g.confidence.level} />
        </span>
      </div>

      {opt && (
        <div className="mt-3">
          <div className="bg-border/50 relative h-6 rounded-md">
            {PM25_BANDS.filter((b) => b.cLo < max).map((b) => (
              <div
                key={b.category}
                className="absolute top-0 h-full opacity-15"
                style={{ left: pct(b.cLo), width: `calc(${pct(Math.min(b.cHi, max))} - ${pct(b.cLo)})`, background: b.color }}
              />
            ))}
            <div
              className="absolute top-1 h-4 rounded"
              style={{
                left: pct(opt.p20),
                width: `calc(${pct(opt.p80)} - ${pct(opt.p20)})`,
                background: categoryColor(opt.est),
                opacity: LEVEL_OPACITY[g.confidence.level],
              }}
            />
            <div className="bg-foreground absolute top-0 h-6 w-0.5" style={{ left: pct(opt.est) }} />
          </div>
          <div className="text-muted mt-1 flex justify-between text-xs">
            <span>
              {Math.round(opt.p20)}–{Math.round(opt.p80)} µg/m³ · likely {opt.likely}
            </span>
            <span>{opt.action}</span>
          </div>
        </div>
      )}

      <p className="mt-2 text-sm">{g.provenance}</p>
      {g.confidence.level !== 'High' && (
        <p className="text-muted text-xs">Why {g.confidence.level.toLowerCase()} confidence: {g.confidence.reason}</p>
      )}

      {g.evidence.length > 0 && (
        <button onClick={() => setOpen(!open)} className="text-accent mt-2 text-xs font-medium" aria-expanded={open}>
          {open ? 'Hide' : 'Show'} the {g.evidence.length} station reports behind this
        </button>
      )}
      {open && <EvidenceTable evidence={g.evidence} />}
    </div>
  );
}

function FreshBadge({ f }: { f: Freshness }) {
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${FRESH_STYLE[f]}`}>{f}</span>;
}

function EvidenceTable({ evidence }: { evidence: Evidence[] }) {
  const total = evidence.reduce((a, e) => a + (e.weight ?? 0), 0);
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1 pr-2 font-medium">Station</th>
            <th className="py-1 pr-2 font-medium">Distance</th>
            <th className="py-1 pr-2 font-medium">Reported</th>
            <th className="py-1 pr-2 font-medium">PM2.5</th>
            <th className="py-1 font-medium">Influence</th>
          </tr>
        </thead>
        <tbody>
          {evidence.slice(0, 8).map((e) => (
            <tr key={e.stationId} className={`border-border border-t ${e.used ? '' : 'opacity-50'}`}>
              <td className="py-1 pr-2">
                {e.name}
                {e.kind === 'lowcost' && <span className="text-muted"> (low-cost)</span>}
              </td>
              <td className="py-1 pr-2">{e.distanceKm.toFixed(1)} km</td>
              <td className="py-1 pr-2 whitespace-nowrap">
                <FreshBadge f={e.freshness} /> {e.ageH < 1 ? `${Math.round(e.ageH * 60)} min` : `${e.ageH.toFixed(1)} h`} ago
              </td>
              <td className="py-1 pr-2">{Math.round(e.pm25)}</td>
              <td className="py-1">{e.used && total > 0 ? `${Math.round(((e.weight ?? 0) / total) * 100)}%` : e.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Method({ data }: { data: ApiResponse }) {
  const p = data.params;
  return (
    <section className="border-border text-muted mt-8 border-t pt-4 text-xs leading-relaxed">
      <h3 className="text-foreground text-sm font-semibold">How this decides</h3>
      <p className="mt-1">
        The hourly CAMS forecast gives each ground the shape of the day. Nearby stations correct its level: each one
        contributes how far the forecast was off where it stands, weighted down by distance (scale {p.lengthKm} km)
        and by how old its last report is (scale {p.ageH} h). Reports older than {p.maxAgeH} h are shown but not used.
        A ground with a fresh station next door gets a narrow range; one with only a distant, stale reading falls back
        to the forecast with a wide range. Options are ranked on the pessimistic end of the range (80th percentile,
        90th when confidence is low), so a stale low reading cannot win on luck. Grounds whose ranges largely overlap
        are reported as too close to call.
      </p>
      <p className="mt-2">
        These scales are engineering priors, not published constants. Categories use CPCB PM2.5 breakpoints applied
        to hourly values (an hourly NAQI-equivalent, not the official 24-hour AQI). Not medical advice.
      </p>
      <ul className="mt-2 list-disc pl-4">
        {data.attribution.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </section>
  );
}
