import { useMemo, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Activity,
  Dumbbell,
  Flame,
  Moon,
  Utensils,
  Scale,
  Sparkles,
  Calendar,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { useLog } from '../../features/logging/QuickLog';
import { AppHeader } from '../../components/Layout';
import { Card, StatTile, StatusPill, Ring, Bar, SectionTitle, InfoNote, Highlight } from '../../components/ui';
import { LOG_ICONS } from '../../components/icons';
import { computeDayStatus, generateWeeklyReport } from '../../lib/coach';
import { dashboardStatus, weeklyReview } from '../../lib/analytics';
import { PushSoftAsk } from '../settings/PushSoftAsk';
import { fmtDate, daysBetween, relativeDay } from '../../lib/dates';
import { fmtPace, fmtDuration, round0, fmtHrsMins } from '../../lib/calc';
import type { PlannedWorkout } from '../../db/types';
import type { LogKind } from '../../features/logging/QuickLog';

function SectionLink({ to, children }: { to: string; children: string }) {
  const nav = useNavigate();
  return (
    <button className="link tap inline-flex items-center gap-1" onClick={() => nav(to)}>
      {children} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}

const QUICK: [LogKind, string][] = [
  ['run', 'Run'], ['strength', 'Gym'], ['hyrox', 'HYROX'], ['meal', 'Meal'],
  ['water', 'Water'], ['weight', 'Weight'], ['sleep', 'Sleep'], ['recovery', 'Recovery'],
];

/** Cursor-reactive hairline track illustration for the race hero card. */
function TrackHairlines({ offset }: { offset: { x: number; y: number } }) {
  return (
    <svg
      viewBox="0 0 600 220"
      fill="none"
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full opacity-40 transition-transform duration-300 ease-out motion-reduce:transition-none"
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
    >
      <path d="M-40 190 C 120 175, 240 40, 640 24" stroke="currentColor" strokeWidth="1" className="text-brand/45" />
      <path d="M-40 206 C 140 190, 270 62, 640 46" stroke="currentColor" strokeWidth="1" className="text-brand/30" />
      <path d="M-40 222 C 160 205, 300 84, 640 68" stroke="currentColor" strokeWidth="1" className="text-foreground/15" />
      <path d="M-40 238 C 180 220, 330 106, 640 90" stroke="currentColor" strokeWidth="1" className="text-foreground/10" />
      <circle cx="485" cy="52" r="3" className="fill-brand" />
      <circle cx="485" cy="52" r="10" stroke="currentColor" strokeWidth="1" className="text-brand/40" />
    </svg>
  );
}

export function Dashboard() {
  const { profile, data, today, snapshot } = useApp();
  const log = useLog();
  const nav = useNavigate();
  const [heroOffset, setHeroOffset] = useState({ x: 0, y: 0 });

  const plan = useMemo(() => data.plannedWorkouts.find((w) => w.eventDate === today), [data.plannedWorkouts, today]);
  const badge = useMemo(() => dashboardStatus(snapshot), [snapshot]);
  const status = useMemo(() => computeDayStatus(snapshot), [snapshot]);
  const report = useMemo(() => generateWeeklyReport(snapshot), [snapshot]);
  const week = useMemo(() => weeklyReview(snapshot), [snapshot]);

  if (!profile) return null;

  const daysToRace = daysBetween(today, profile.raceDate);
  const daysToStart = daysBetween(today, profile.trainingStartDate);
  const totalBlockDays = Math.max(1, daysBetween(profile.trainingStartDate, profile.raceDate));
  const elapsedBlockDays = Math.max(0, Math.min(totalBlockDays, daysBetween(profile.trainingStartDate, today)));
  const blockPct = Math.round((elapsedBlockDays / totalBlockDays) * 100);

  const todayRuns = data.runs.filter((r) => r.eventDate === today);
  const todayStrength = data.strength.filter((r) => r.eventDate === today);
  const todayHyrox = data.hyrox.filter((r) => r.eventDate === today);
  const completedToday = todayRuns.length + todayStrength.length + todayHyrox.length;

  const stepsToday = data.steps.find((s) => s.eventDate === today);
  const sleepToday = [...data.sleep].sort((a, b) => b.eventDate.localeCompare(a.eventDate)).find((s) => s.eventDate <= today);
  const sleptLastNight = sleepToday && sleepToday.eventDate >= today;
  const waterToday = round0(data.water.filter((w) => w.eventDate === today).reduce((a, w) => a + w.amountMl, 0));
  const nutToday = data.nutrition.filter((n) => n.eventDate === today && !n.isSupplement);
  const calToday = round0(nutToday.reduce((a, n) => a + (n.calories ?? 0), 0));
  const protToday = round0(nutToday.reduce((a, n) => a + (n.protein ?? 0), 0));
  const weightLast = [...data.body].filter((b) => b.weightKg).sort((a, b) => b.eventDate.localeCompare(a.eventDate))[0];

  const stepPct = stepsToday ? (stepsToday.steps / profile.stepGoal) * 100 : 0;
  const waterPct = (waterToday / profile.waterTargetMl) * 100;
  const calPct = profile.calorieTarget ? (calToday / profile.calorieTarget) * 100 : 0;
  const protPct = profile.proteinTarget ? (protToday / profile.proteinTarget) * 100 : 0;

  const lead = plan ? (
    <>
      Week {plan.weekIndex} · <Highlight>{plan.phase}</Highlight> · {fmtDate(today, { weekday: 'long', day: 'numeric', month: 'short', year: undefined })}
    </>
  ) : daysToStart > 0 ? (
    <>
      Block starts <Highlight>{fmtDate(profile.trainingStartDate, { day: 'numeric', month: 'short', year: undefined })}</Highlight> (in {daysToStart}{' '}
      {daysToStart === 1 ? 'day' : 'days'})
    </>
  ) : (
    fmtDate(today, { weekday: 'long' })
  );

  const onHeroMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setHeroOffset({ x: Math.round(nx * -12), y: Math.round(ny * -8) });
  };

  return (
    <div className="space-y-6">
      <AppHeader
        title={`Hi, ${profile.displayName.split(' ')[0]}`}
        subtitle={lead}
        right={
          <div className="hidden items-center gap-2 sm:flex">
            <button type="button" onClick={() => nav('/analytics')} className="btn-outline h-9 px-3.5 text-xs">
              Analytics <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button type="button" onClick={() => nav('/coach')} className="btn-soft h-9 px-3.5 text-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Ask coach
            </button>
          </div>
        }
      />

      {/* Flagship Race Countdown Hero with cursor-reactive hairline contours */}
      <div
        onMouseMove={onHeroMove}
        onMouseLeave={() => setHeroOffset({ x: 0, y: 0 })}
        className="card card-spotlight relative overflow-hidden border-brand/25 p-5 sm:p-6"
        style={{
          backgroundImage: 'linear-gradient(135deg, oklch(var(--brand) / 0.14) 0%, transparent 55%)',
        }}
      >
        <TrackHairlines offset={heroOffset} />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 max-w-lg space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={badge.status} />
              <span className="pill border-border/80 bg-background/50 text-muted">
                <Trophy className="h-3 w-3 text-brand" aria-hidden />
                {profile.raceDivision}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">{badge.reason}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden />
                Race day: <strong className="font-semibold text-foreground">{fmtDate(profile.raceDate, { weekday: 'short' })}</strong>
              </span>
              <span>Block progress: {blockPct}%</span>
            </div>
          </div>

          <div className="flex shrink-0 items-baseline justify-between gap-4 border-t border-border/70 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="text-left sm:text-right">
              <div className="font-montserrat text-5xl font-extrabold tabular-nums leading-none tracking-tight text-brand sm:text-6xl">
                {daysToRace >= 0 ? daysToRace : '–'}
              </div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Days to race</div>
            </div>
            <div className="w-28 sm:w-32">
              <Bar pct={blockPct} height={6} tone="brand" label="Training block progress" />
            </div>
          </div>
        </div>
      </div>

      <PushSoftAsk variant="reminders" />

      {/* Main Responsive Bento Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left primary column: Today's training, weekly telemetry, quick log */}
        <div className="space-y-6 lg:col-span-7">
          <section>
            <SectionTitle action={<SectionLink to="/training">Open calendar</SectionLink>}>Today's session</SectionTitle>
            {plan && !plan.types.includes('rest') ? (
              <TodayPlanCard plan={plan} completed={completedToday} onStart={(kind) => log(kind, plan)} />
            ) : (
              <Card spotlight className="p-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-info/15 text-info">
                    <Moon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-montserrat text-base font-bold">Rest & recovery day</h3>
                    <p className="text-xs text-muted">{plan ? plan.focus : 'Nothing is planned today.'}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-muted">Prioritise sleep, hydration, and light mobility, or log any bonus activity with Quick log.</p>
              </Card>
            )}

            {completedToday > 0 && (
              <Card className="mt-3 border-good/30 bg-good/[0.06]">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-good">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-good/20">
                    <Check className="h-3 w-3" aria-hidden />
                  </span>
                  Logged today
                </div>
                <ul className="space-y-2 text-sm">
                  {todayRuns.map((r) => (
                    <li key={r.id} className="flex items-center gap-2.5">
                      <Activity className="h-4 w-4 text-brand" aria-hidden />
                      <span className="font-medium capitalize">{r.kind}</span>
                      <span className="tabular-nums text-muted">
                        {r.distanceKm} km · {fmtDuration(r.durationSec)} · {fmtPace(r.avgPaceSecPerKm)}/km
                      </span>
                    </li>
                  ))}
                  {todayStrength.map((r) => (
                    <li key={r.id} className="flex items-center gap-2.5">
                      <Dumbbell className="h-4 w-4 text-info" aria-hidden />
                      <span className="font-medium">{r.title}</span>
                      <span className="text-muted">· {r.exercises.length} exercises</span>
                    </li>
                  ))}
                  {todayHyrox.map((r) => (
                    <li key={r.id} className="flex items-center gap-2.5">
                      <Flame className="h-4 w-4 text-warn" aria-hidden />
                      <span className="font-medium">{r.title}</span>
                      <span className="text-muted">· {r.stations.length} stations</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>

          <section>
            <SectionTitle action={<SectionLink to="/analytics">Full analytics</SectionLink>}>This week</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <StatTile
                label="Distance"
                value={`${week.km} km`}
                sub={week.plannedKmToDate !== undefined ? `plan ${week.plannedKmToDate} km so far` : 'run this week'}
                tone="accent"
                icon={Activity}
                onClick={() => nav('/training')}
              />
              <StatTile
                label="Strength"
                value={week.strengthSessions}
                sub={week.strengthSessions === 1 ? 'session logged' : 'sessions logged'}
                tone="info"
                icon={Dumbbell}
                onClick={() => nav('/training')}
              />
              <StatTile
                label="Sleep"
                value={week.avgSleepHours === undefined ? '–' : fmtHrsMins(Math.round(week.avgSleepHours * 60))}
                sub="nightly average"
                tone="water"
                icon={Moon}
                onClick={() => nav('/sleep')}
              />
              <StatTile
                label="Calories"
                value={week.avgCalories === undefined ? '–' : week.avgCalories.toLocaleString('en-GB')}
                sub="daily average"
                tone="warn"
                icon={Utensils}
                onClick={() => nav('/nutrition')}
              />
            </div>
          </section>

          <section>
            <SectionTitle>Quick log</SectionTitle>
            <div className="grid grid-cols-4 gap-2.5">
              {QUICK.map(([k, l]) => {
                const Icon = LOG_ICONS[k];
                return (
                  <button
                    key={k}
                    onClick={() => log(k)}
                    className="card card-link card-spotlight group flex flex-col items-center gap-2 p-3.5"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-secondary/80 text-foreground/80 transition-colors group-hover:bg-brand/15 group-hover:text-brand">
                      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="text-[11px] font-semibold text-muted transition-colors group-hover:text-foreground">{l}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right secondary column: Today's vitals & focus priorities */}
        <div className="space-y-6 lg:col-span-5">
          <section>
            <SectionTitle>Today's vitals</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Card onClick={() => nav('/steps')} className="p-3.5">
                <div className="flex items-center gap-3">
                  <Ring pct={stepPct} size={54} stroke={5} tone="good">
                    {stepsToday ? `${Math.round(stepPct)}%` : '–'}
                  </Ring>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Steps</div>
                    <div className="font-montserrat text-lg font-bold tabular-nums">{stepsToday ? stepsToday.steps.toLocaleString() : '–'}</div>
                    <div className="text-[11px] text-muted">goal {profile.stepGoal.toLocaleString()}</div>
                  </div>
                </div>
              </Card>
              <Card onClick={() => nav('/hydration')} className="p-3.5">
                <div className="flex items-center gap-3">
                  <Ring pct={waterPct} size={54} stroke={5} tone="water">
                    {Math.round(waterPct)}%
                  </Ring>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Water</div>
                    <div className="font-montserrat text-lg font-bold tabular-nums">{(waterToday / 1000).toFixed(1)} L</div>
                    <div className="text-[11px] text-muted">of {(profile.waterTargetMl / 1000).toFixed(1)} L</div>
                  </div>
                </div>
              </Card>
              <StatTile
                onClick={() => nav('/sleep')}
                label="Sleep"
                value={sleptLastNight ? fmtHrsMins(sleepToday!.durationMin) : '–'}
                sub={sleptLastNight ? `quality ${sleepToday!.quality ?? '–'}/5` : 'not logged'}
                tone="water"
                icon={Moon}
              />
              <StatTile
                onClick={() => nav('/body')}
                label="Weight"
                value={weightLast ? `${weightLast.weightKg} kg` : '–'}
                sub={weightLast ? relativeDay(weightLast.eventDate) : 'not logged'}
                icon={Scale}
              />
              <Card onClick={() => nav('/nutrition')} className="p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Calories</div>
                <div className="mt-1.5 font-montserrat text-lg font-bold tabular-nums">
                  {calToday || '–'}
                  {profile.calorieTarget ? <span className="font-sans text-xs font-normal text-muted"> / {profile.calorieTarget}</span> : null}
                </div>
                {profile.calorieTarget ? (
                  <div className="mt-2.5">
                    <Bar pct={calPct} tone="warn" label="Calories of target" />
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-muted">no target set</div>
                )}
              </Card>
              <Card onClick={() => nav('/nutrition')} className="p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Protein</div>
                <div className="mt-1.5 font-montserrat text-lg font-bold tabular-nums">
                  {protToday ? `${protToday} g` : '–'}
                  {profile.proteinTarget ? <span className="font-sans text-xs font-normal text-muted"> / {profile.proteinTarget} g</span> : null}
                </div>
                {profile.proteinTarget ? (
                  <div className="mt-2.5">
                    <Bar pct={protPct} tone="brand" label="Protein of target" />
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-muted">no target set</div>
                )}
              </Card>
            </div>

            {status.status === 'missing' && (
              <div className="mt-3">
                <InfoNote>Some of today's data isn't logged yet. Forge OS only shows what you log; it never fills in steps, sleep or calories for you.</InfoNote>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 px-1">
              <SectionLink to="/recovery">Recovery</SectionLink>
              <SectionLink to="/sleep">Sleep log</SectionLink>
              <SectionLink to="/body">Body trend</SectionLink>
              <SectionLink to="/coach">Ask coach</SectionLink>
            </div>
          </section>

          <section>
            <SectionTitle action={<SectionLink to="/analytics">Weekly review</SectionLink>}>Today's focus</SectionTitle>
            <Card spotlight className="p-4">
              <ol className="space-y-3">
                {report.priorities.map((p, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-snug">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand/15 font-montserrat text-xs font-bold text-brand">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-foreground/90">{p}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

function TodayPlanCard({ plan, completed, onStart }: { plan: PlannedWorkout; completed: number; onStart: (kind: 'run' | 'strength' | 'hyrox') => void }) {
  const hasRun = plan.runs.length > 0;
  const hasStrength = plan.exercises.length > 0;
  const hasHyrox = plan.hyroxStations.length > 0;
  const actions = [hasRun && 'run', hasStrength && 'strength', hasHyrox && 'hyrox'].filter(Boolean) as ('run' | 'strength' | 'hyrox')[];
  const labels = { run: 'Log run', strength: 'Log sets', hyrox: 'Log HYROX' };
  return (
    <Card spotlight className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-montserrat text-lg font-bold leading-snug">{plan.title}</h3>
          <p className="mt-0.5 text-xs text-muted">{plan.focus}</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          {plan.deload && <span className="pill border-info/40 bg-info/12 text-info">Deload</span>}
          {completed > 0 && <span className="pill border-good/40 bg-good/12 text-good">Started</span>}
        </div>
      </div>

      <ul className="mt-4 space-y-2 text-sm">
        {plan.runs.map((r, i) => (
          <li key={i} className="flex items-center gap-2.5 rounded-xl bg-secondary/50 px-3 py-2">
            <Activity className="h-4 w-4 shrink-0 text-brand" aria-hidden />
            <span className="font-medium capitalize">{r.kind} run</span>
            <span className="tabular-nums text-muted">{r.distanceKm ? `${r.distanceKm} km` : r.durationMin ? `${r.durationMin} min` : ''}</span>
            {r.targetRPE && <span className="pill ml-auto border-border/80 bg-card text-muted">RPE {r.targetRPE}</span>}
          </li>
        ))}
        {hasStrength && (
          <li className="flex items-center gap-2.5 rounded-xl bg-secondary/50 px-3 py-2">
            <Dumbbell className="h-4 w-4 shrink-0 text-info" aria-hidden />
            <span className="font-medium">{plan.exercises.length} exercises</span>
            <span className="truncate text-muted">· {[...new Set(plan.exercises.map((e) => e.group))].join(', ')}</span>
          </li>
        )}
        {hasHyrox && (
          <li className="flex items-start gap-2.5 rounded-xl bg-secondary/50 px-3 py-2">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden />
            <span>
              <strong className="font-medium">HYROX</strong> <span className="text-muted">· {plan.hyroxStations.map((s) => s.station).join(', ')}</span>
            </span>
          </li>
        )}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        {actions.map((k, i) => (
          <button key={k} className={`${i === 0 ? 'btn-solid' : 'btn-outline'} flex-1`} onClick={() => onStart(k)}>
            {labels[k]}
          </button>
        ))}
      </div>
      <p className="mt-2.5 text-[11px] text-muted">Starting from the plan fills in the targets. Nothing counts as done until you save a log.</p>
    </Card>
  );
}
