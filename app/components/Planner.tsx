'use client';

import { useState } from 'react';
import type { ApiResponse } from '@/amplify/functions/shared/response';
import type { Evidence, Freshness, Level, WindowOption } from '@/amplify/functions/shared/score';
import type { Action } from '@/amplify/functions/shared/naqi';
import { ACTION_ADVICE, categoryColor, PM25_BANDS } from '@/amplify/functions/shared/naqi';

const IST = { timeZone: 'Asia/Kolkata' } as const;
export const hourLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', hour12: true }).replace(' ', '').toLowerCase();
export const stamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { ...IST, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const istDate = (iso: string) => new Date(iso).toLocaleDateString('en-CA', IST);
export const dayWord = (iso: string, nowIso: string) => (istDate(iso) === istDate(nowIso) ? 'Today' : 'Tomorrow');

/** What each action means on the map: the CPCB band of the pessimistic estimate. */
export const SAFETY: Record<Action, { label: string; color: string; style: string }> = {
  Go: { label: 'Safe', color: '#2e7d32', style: 'bg-green-700 text-white' },
  Caution: { label: 'Caution', color: '#f9a825', style: 'bg-amber-500 text-black' },
  Indoors: { label: 'Unsafe', color: '#c62828', style: 'bg-red-700 text-white' },
};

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

export const LEVEL_OPACITY: Record<Level, number> = { High: 1, Medium: 0.75, Low: 0.5 };

const km = (d: number) => (d < 10 ? `${d.toFixed(1)} km` : `${Math.round(d)} km`);

export function SafetyBadge({ action }: { action: Action }) {
  return <span className={`rounded-md px-2.5 py-1 text-sm font-semibold ${SAFETY[action].style}`}>{SAFETY[action].label}</span>;
}

export function ConfidenceBadge({ level }: { level: Level }) {
  return <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[level]}`}>{level} confidence</span>;
}

/** How is the air at the chosen point right now? */
export function HereCard({ data }: { data: ApiResponse }) {
  const h = data.here;
  const s = h.now;
  return (
    <section className="border-border bg-surface rounded-xl border p-5 shadow-sm">
      <p className="text-muted text-xs font-medium tracking-wide uppercase">Right now at this spot</p>
      {s ? (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SafetyBadge action={s.action} />
            {!data.suspended && <ConfidenceBadge level={h.confidence.level} />}
          </div>
          <p className="mt-2 text-sm">
            Likely <b>{Math.round(s.est)}</b> µg/m³ PM2.5, plausible {Math.round(s.p20)}–{Math.round(s.p80)}. Planning for{' '}
            <b>{s.category}</b>. {ACTION_ADVICE[s.action]}.
          </p>
          <p className="text-muted mt-2 text-sm">{h.provenance}</p>
          {h.confidence.level !== 'High' && (
            <p className="text-muted text-xs">Why {h.confidence.level.toLowerCase()} confidence: {h.confidence.reason}</p>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm">No forecast available for this spot.</p>
      )}
      {data.suspended && <p className="mt-2 text-sm">{ACTION_ADVICE.Indoors}. A legal order outranks any estimate.</p>}
    </section>
  );
}

export function RecommendationCard({ data }: { data: ApiResponse }) {
  const best = data.best;
  const g = data.grounds.find((x) => x.ground.id === best?.groundId);
  const act = best?.action ?? 'Indoors';
  if (!data.grounds.length) {
    return (
      <section className="border-border bg-surface mt-4 rounded-xl border p-5">
        <p className="text-sm">No sports complex is mapped in OpenStreetMap within 75 km of this spot.</p>
      </section>
    );
  }
  return (
    <section className="border-border bg-surface mt-4 rounded-xl border p-5 shadow-sm">
      <p className="text-muted text-xs font-medium tracking-wide uppercase">Best bet nearby</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <SafetyBadge action={act} />
        {data.tooCloseToCall && !data.suspended && (
          <span className="rounded-md border border-dashed px-2 py-0.5 text-xs font-medium">Too close to call</span>
        )}
        {g && !data.suspended && <ConfidenceBadge level={g.confidence.level} />}
      </div>
      <h2 className="mt-3 text-xl leading-snug font-semibold">
        {data.suspended || !best || !g
          ? data.headline
          : act === 'Indoors'
            ? 'No safe outdoor window nearby'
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
                {data.tiedWith.length} other{data.tiedWith.length > 1 ? 's are' : ' is'} within the margin of error, so pick by
                convenience; {g.ground.name} has the better data.
              </>
            )}
          </p>
        </>
      )}
    </section>
  );
}

export function DayStrip({ data }: { data: ApiResponse }) {
  if (!data.windows.length) return null;
  return (
    <section className="mt-6">
      <h3 className="text-sm font-semibold">
        2-hour windows {dayWord(data.windows[0].start, data.snapshotAt).toLowerCase()} (best nearby complex per slot,
        planning value in µg/m³)
      </h3>
      <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
        {data.windows.map((w: WindowOption) => {
          const isBest = data.best?.start === w.start;
          return (
            <div
              key={w.start}
              className={`min-w-14 flex-1 rounded-md p-1.5 text-center text-[11px] leading-tight ${isBest ? 'ring-foreground ring-2' : ''}`}
              style={{ background: categoryColor(w.decisionValue), color: w.decisionValue > 60 && w.decisionValue <= 120 ? '#000' : '#fff' }}
              title={`${hourLabel(w.start)}–${hourLabel(w.end)}: ${w.category} (planning value ${Math.round(w.decisionValue)} µg/m³)`}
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

export function Complexes({ data, onSelect }: { data: ApiResponse; onSelect?: (id: string) => void }) {
  if (!data.grounds.length) return null;
  const start = data.best?.start;
  const meta = new Map(data.complexes.map((c) => [c.id, c]));
  const rows = data.grounds.map((g) => ({ g, opt: g.options.find((o) => o.start === start) }));
  const max = Math.max(150, ...rows.map((r) => (r.opt?.p80 ?? 0) * 1.1));
  return (
    <section className="mt-6">
      <h3 className="text-sm font-semibold">
        Sports complexes nearby{start ? `, compared for ${hourLabel(start)}–${hourLabel(data.best!.end)}` : ''}
      </h3>
      <p className="text-muted text-xs">Bars show the plausible PM2.5 range (20th–80th percentile). Wider and fainter means less certain.</p>
      <div className="mt-2 space-y-3">
        {rows.map(({ g, opt }) => {
          const m = meta.get(g.ground.id);
          return (
            <ComplexRow
              key={g.ground.id}
              g={g}
              opt={opt}
              max={max}
              isBest={g.ground.id === data.best?.groundId}
              subtitle={m && [km(m.distanceKm) + ' away', m.sport?.replace(/_/g, ' '), m.kind === 'stadium' ? 'stadium' : 'sports centre'].filter(Boolean).join(' · ')}
              onSelect={onSelect && (() => onSelect(g.ground.id))}
            />
          );
        })}
      </div>
    </section>
  );
}

function ComplexRow({
  g,
  opt,
  max,
  isBest,
  subtitle,
  onSelect,
}: {
  g: ApiResponse['grounds'][number];
  opt?: WindowOption;
  max: number;
  isBest: boolean;
  subtitle?: string;
  onSelect?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const top = g.evidence.find((e) => e.used) ?? g.evidence[0];
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <div className={`bg-surface rounded-xl border p-4 ${isBest ? 'border-accent' : 'border-border'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={onSelect} className="text-left font-semibold hover:underline" disabled={!onSelect}>
          {g.ground.name}
        </button>
        {isBest && <span className="text-accent text-xs font-semibold">Recommended</span>}
        <span className="ml-auto flex items-center gap-2">
          {top && <FreshBadge f={top.freshness} />}
          <ConfidenceBadge level={g.confidence.level} />
        </span>
      </div>
      {subtitle && <p className="text-muted text-xs">{subtitle}</p>}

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
            <span>{SAFETY[opt.action].label}</span>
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

export function FreshBadge({ f }: { f: Freshness }) {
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

export function Method({ data }: { data: Pick<ApiResponse, 'params' | 'attribution'> }) {
  const p = data.params;
  return (
    <section className="border-border text-muted mt-8 border-t pt-4 text-xs leading-relaxed">
      <h3 className="text-foreground text-sm font-semibold">How this decides</h3>
      <p className="mt-1">
        The hourly CAMS forecast gives each place the shape of the day. Nearby stations correct its level: each one
        contributes how far the forecast was off where it stands, weighted down by distance (scale {p.lengthKm} km)
        and by how old its last report is (scale {p.ageH} h). Reports older than {p.maxAgeH} h are shown but not used.
        A place with a fresh station next door gets a narrow range; one with only a distant, stale reading falls back
        to the forecast with a wide range. Safe / Caution / Unsafe is the CPCB band of the pessimistic end of that
        range (80th percentile, 90th when confidence is low), so a stale low reading cannot make a place look safe.
        Complexes whose ranges largely overlap are reported as too close to call.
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
