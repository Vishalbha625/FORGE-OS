import { useMemo, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronsDown, Loader2, ShieldCheck, Activity, Sparkles } from 'lucide-react';
import { Logo } from '../../components/Layout';
import { AccentSwitcher, ThemeSwitcher } from '../../store/theme';
import { useApp } from '../../store/AppContext';
import { buildOnboardingRecords, INTEGRATIONS } from './onboardingRecords';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/toast';
import { signInWithGoogle } from '../../lib/authService';
import { buildDefaultProfileDraft } from '../../lib/plan';
import { DEFAULT_SUPPLEMENTS, GOAL_LABELS } from '../../lib/constants';
import { AnimatedBadge, Bar, Chip, Field, InfoNote } from '../../components/ui';
import { cmToFtIn, ftInToCm, ageFromDob, fmtPace, parseTimeToSec } from '../../lib/calc';
import { fmtDate } from '../../lib/dates';
import type { Profile, GoalKey, Supplement } from '../../db/types';

const STEPS = ['Welcome', 'Basics', 'Goals', 'Training', 'Nutrition', 'Lifestyle', 'Devices', 'Confirm', 'Community'];
const COMMUNITY_STEP = 8;

const num = (v: string): number | undefined => (v.trim() === '' ? undefined : isNaN(Number(v)) ? undefined : Number(v));

function cmToFtInObj(cm?: number): { ft: number; in: number } {
  if (!cm) return { ft: 5, in: 11 };
  const totalIn = Math.round(cm / 2.54);
  return { ft: Math.floor(totalIn / 12), in: totalIn % 12 };
}

export function Onboarding() {
  const { profile: savedProfile, settings: savedSettings, saveProfile, saveSettings, regeneratePlan } = useApp();
  const [step, setStep] = useState(() => (savedProfile && !savedProfile.onboarded ? COMMUNITY_STEP : 0));
  const draft = useMemo(() => buildDefaultProfileDraft(), []);
  const [p, setP] = useState<Partial<Profile>>(draft);
  const [ftIn, setFtIn] = useState(() => cmToFtInObj(draft.heightCm));
  const [best5k, setBest5k] = useState('');
  const [best10k, setBest10k] = useState('');
  const [easyPace, setEasyPace] = useState('');
  const [tempoPace, setTempoPace] = useState('');
  const [supps, setSupps] = useState<Supplement[]>([]);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));
  const next = () => setStep((s) => Math.min(STEPS.length - 1, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  const toggleGoal = (g: GoalKey) => {
    const goals = p.goals ?? [];
    const has = goals.includes(g);
    const nextGoals = has ? goals.filter((x) => x !== g) : [...goals, g];
    set({ goals: nextGoals, primaryGoal: nextGoals.includes(p.primaryGoal as GoalKey) ? p.primaryGoal : nextGoals[0] });
  };

  const finish = async () => {
    setSaving(true);
    const { profile, settings } = buildOnboardingRecords({ draft: p, best5k, best10k, easyPace, tempoPace, supplements: supps, savedProfile, savedSettings });
    await saveProfile(profile);
    await saveSettings(settings);
    await regeneratePlan(profile.trainingStartDate, profile.raceDate);
    setSaving(false);
    setStep(COMMUNITY_STEP);
  };

  return (
    <div className={`mx-auto flex min-h-screen flex-col px-4 pb-6 sm:px-6 ${step === 0 ? 'max-w-4xl' : 'max-w-xl'}`}>
      <header className="pt-safe flex items-center justify-between py-4">
        <Logo />
        <div className="flex items-center gap-1.5">
          <AccentSwitcher compact />
          <ThemeSwitcher />
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        {step > 0 && (
          <div className="py-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
              <span>Step {step} of {STEPS.length - 1}</span>
              <span className="text-foreground">{STEPS[step]}</span>
            </div>
            <Bar pct={(step / (STEPS.length - 1)) * 100} height={5} tone="brand" label="Onboarding progress" />
          </div>
        )}

        <div className="flex-1 animate-rise">
          {step === 0 && <Welcome onStart={next} />}
          {step === 1 && (
            <StepWrap title="Basic profile" desc="Confirm or update these. Drafts come from what you reported before, not from current measurements.">
              <Field label="Display name"><input className="field" value={p.displayName ?? ''} onChange={(e) => set({ displayName: e.target.value })} placeholder="Your name" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Age"><input className="field" inputMode="numeric" value={p.age ?? ''} onChange={(e) => set({ age: num(e.target.value) })} /></Field>
                <Field label="Date of birth" optional><input type="date" className="field" value={p.dob ?? ''} onChange={(e) => set({ dob: e.target.value, age: ageFromDob(e.target.value) })} /></Field>
              </div>
              <Field label="Height" hint={`≈ ${cmToFtIn(p.heightCm)} / ${p.heightCm ?? '–'} cm`}>
                <div className="flex items-center gap-2">
                  <input className="field" aria-label="Height, feet" inputMode="numeric" value={ftIn.ft} onChange={(e) => { const ft = Number(e.target.value) || 0; setFtIn((s) => ({ ...s, ft })); set({ heightCm: ftInToCm(ft, ftIn.in) }); }} /> <span className="text-muted">ft</span>
                  <input className="field" aria-label="Height, inches" inputMode="numeric" value={ftIn.in} onChange={(e) => { const inch = Number(e.target.value) || 0; setFtIn((s) => ({ ...s, in: inch })); set({ heightCm: ftInToCm(ftIn.ft, inch) }); }} /> <span className="text-muted">in</span>
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Current weight (kg)"><input className="field" inputMode="decimal" value={p.weightKg ?? ''} onChange={(e) => set({ weightKg: num(e.target.value) })} /></Field>
                <Field label="Goal weight (kg)" optional><input className="field" inputMode="decimal" value={p.goalWeightKg ?? ''} onChange={(e) => set({ goalWeightKg: num(e.target.value) })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Country"><input className="field" value={p.country ?? ''} onChange={(e) => set({ country: e.target.value })} /></Field>
                <Field label="Timezone"><input className="field" value={p.timezone ?? ''} onChange={(e) => set({ timezone: e.target.value })} /></Field>
              </div>
              <InfoNote>Units are set to km, metres, kg, min/km, hours & minutes, your preference. Change later in Profile.</InfoNote>
            </StepWrap>
          )}
          {step === 2 && (
            <StepWrap title="Athletic goals" desc="Pick all that apply, then pick your primary goal.">
              <div className="mb-4 flex flex-wrap gap-2">
                {(Object.keys(GOAL_LABELS) as GoalKey[]).map((g) => (
                  <Chip key={g} active={(p.goals ?? []).includes(g)} onClick={() => toggleGoal(g)}>{GOAL_LABELS[g]}</Chip>
                ))}
              </div>
              {(p.goals ?? []).length > 0 && (
                <Field label="Primary goal">
                  <div className="flex flex-wrap gap-2">
                    {(p.goals ?? []).map((g) => (
                      <Chip key={g} active={p.primaryGoal === g} onClick={() => set({ primaryGoal: g })}>{GOAL_LABELS[g]}</Chip>
                    ))}
                  </div>
                </Field>
              )}
            </StepWrap>
          )}
          {step === 3 && (
            <StepWrap title="Training background" desc="All optional, share what you know. Precise pace targets need a recent 5k/10k time.">
              <Field label="Running experience" optional><input className="field" value={p.runningExperience ?? ''} onChange={(e) => set({ runningExperience: e.target.value })} placeholder="e.g. 2 years consistent" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Weekly volume (km)"><input className="field" inputMode="decimal" value={p.weeklyVolumeKm ?? ''} onChange={(e) => set({ weeklyVolumeKm: num(e.target.value) })} /></Field>
                <Field label="Longest run (km)" optional><input className="field" inputMode="decimal" value={p.longestRunKm ?? ''} onChange={(e) => set({ longestRunKm: num(e.target.value) })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Recent 5k (mm:ss)" optional hint={best5k && parseTimeToSec(best5k) ? `${fmtPace(Math.round(parseTimeToSec(best5k)! / 5))} /km` : undefined}><input className="field" value={best5k} onChange={(e) => setBest5k(e.target.value)} placeholder="27:30" /></Field>
                <Field label="Recent 10k (mm:ss)" optional><input className="field" value={best10k} onChange={(e) => setBest10k(e.target.value)} placeholder="57:00" /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Easy pace (min/km)" optional><input className="field" value={easyPace} onChange={(e) => setEasyPace(e.target.value)} placeholder="6:30" /></Field>
                <Field label="Tempo pace (min/km)" optional><input className="field" value={tempoPace} onChange={(e) => setTempoPace(e.target.value)} placeholder="5:15" /></Field>
              </div>
              <Field label="Current strength routine" optional><input className="field" value={p.strengthRoutine ?? ''} onChange={(e) => set({ strengthRoutine: e.target.value })} placeholder="e.g. PPL 5 days" /></Field>
              <Field label="HYROX experience" optional><input className="field" value={p.hyroxExperience ?? ''} onChange={(e) => set({ hyroxExperience: e.target.value })} placeholder="e.g. first race" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Race division"><input className="field" value={p.raceDivision ?? ''} onChange={(e) => set({ raceDivision: e.target.value })} /></Field>
                <Field label="Race date"><input type="date" className="field" value={p.raceDate ?? ''} onChange={(e) => set({ raceDate: e.target.value })} /></Field>
              </div>
              <Field label="Training start date" hint="Your plan is generated from here to race day."><input type="date" className="field" value={p.trainingStartDate ?? ''} onChange={(e) => set({ trainingStartDate: e.target.value })} /></Field>
              <Field label="Session time available (min)" optional><input className="field" inputMode="numeric" value={p.sessionMinutes ?? ''} onChange={(e) => set({ sessionMinutes: num(e.target.value) })} /></Field>
              <Field label="Previous injuries / limitations" optional hint="Only if you choose to disclose."><input className="field" value={p.injuries ?? ''} onChange={(e) => set({ injuries: e.target.value })} /></Field>
            </StepWrap>
          )}
          {step === 4 && (
            <StepWrap title="Nutrition" desc="Default diet is vegetarian, edit if needed.">
              <Field label="Dietary preference"><input className="field" value={p.diet ?? ''} onChange={(e) => set({ diet: e.target.value })} /></Field>
              <Field label="Allergies / intolerances" optional><input className="field" value={p.allergies ?? ''} onChange={(e) => set({ allergies: e.target.value })} /></Field>
              <Field label="Typical meal schedule" optional><input className="field" value={p.mealSchedule ?? ''} onChange={(e) => set({ mealSchedule: e.target.value })} placeholder="e.g. 8am, 1pm, 8pm + snack" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Typical calories" optional><input className="field" inputMode="numeric" value={p.typicalCalories ?? ''} onChange={(e) => set({ typicalCalories: num(e.target.value) })} /></Field>
                <Field label="Typical protein (g)" optional><input className="field" inputMode="numeric" value={p.typicalProtein ?? ''} onChange={(e) => set({ typicalProtein: num(e.target.value) })} /></Field>
              </div>
              <Field label="Food preferences" optional><input className="field" value={p.foodPreferences ?? ''} onChange={(e) => set({ foodPreferences: e.target.value })} /></Field>
              <Field label="Disliked foods" optional><input className="field" value={p.dislikedFoods ?? ''} onChange={(e) => set({ dislikedFoods: e.target.value })} /></Field>
              <Field label="Supplements currently used" hint="Previously reported, confirm which you still take.">
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_SUPPLEMENTS.map((s) => {
                    const active = supps.some((x) => x.name === s.name);
                    return (
                      <Chip key={s.name} active={active} onClick={() => setSupps((prev) => active ? prev.filter((x) => x.name !== s.name) : [...prev, { ...s }])}>{s.name}</Chip>
                    );
                  })}
                </div>
              </Field>
            </StepWrap>
          )}
          {step === 5 && (
            <StepWrap title="Lifestyle & recovery" desc="Helps tailor recovery guidance.">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Avg sleep (hours)"><input className="field" inputMode="decimal" value={p.avgSleepHours ?? ''} onChange={(e) => set({ avgSleepHours: num(e.target.value) })} /></Field>
                <Field label="Daily steps (typical)"><input className="field" inputMode="numeric" value={p.typicalSteps ?? ''} onChange={(e) => set({ typicalSteps: num(e.target.value) })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Bedtime" optional><input type="time" className="field" value={p.bedtime ?? ''} onChange={(e) => set({ bedtime: e.target.value })} /></Field>
                <Field label="Wake time" optional><input type="time" className="field" value={p.wakeTime ?? ''} onChange={(e) => set({ wakeTime: e.target.value })} /></Field>
              </div>
              <Field label="Step goal"><input className="field" inputMode="numeric" value={p.stepGoal ?? ''} onChange={(e) => set({ stepGoal: num(e.target.value) })} /></Field>
              <Field label="Water target (ml)"><input className="field" inputMode="numeric" value={p.waterTargetMl ?? ''} onChange={(e) => set({ waterTargetMl: num(e.target.value) })} /></Field>
              <Field label="Daily activity level">
                <div className="flex flex-wrap gap-2">
                  {(['sedentary', 'light', 'moderate', 'high', 'very_high'] as const).map((a) => (
                    <Chip key={a} active={p.activityLevel === a} onClick={() => set({ activityLevel: a })}>{a.replace('_', ' ')}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Work schedule" optional><input className="field" value={p.workSchedule ?? ''} onChange={(e) => set({ workSchedule: e.target.value })} /></Field>
            </StepWrap>
          )}
          {step === 6 && (
            <StepWrap title="Devices & integrations" desc="These are not yet connected. Automatic sync needs native integration/APIs, until then, logging is manual with the source clearly labelled.">
              {INTEGRATIONS.map((i) => (
                <div key={i.key} className="card mb-2.5 flex items-center justify-between gap-3 p-3.5">
                  <div>
                    <div className="text-sm font-semibold">{i.label}</div>
                    <div className="text-xs text-muted">{i.provides}</div>
                  </div>
                  <span className="pill border-border text-muted">Not available yet</span>
                </div>
              ))}
              <InfoNote tone="warn">No integration is active. You'll type in steps, sleep and heart rate, labelled as manual, until a supported connection exists. Nothing is ever filled in for you.</InfoNote>
            </StepWrap>
          )}
          {step === 7 && <Confirm p={p} supps={supps} best5k={best5k} best10k={best10k} saving={saving} />}
          {step === COMMUNITY_STEP && <JoinCommunity />}
        </div>

        {step > 0 && step < 7 && (
          <div className="pb-safe sticky bottom-0 flex gap-3 bg-background/90 pt-4 backdrop-blur-md">
            <button className="btn-outline flex-1" onClick={back}>Back</button>
            <button className="btn-solid flex-1" onClick={next}>Continue <ArrowUpRight className="-ml-1 h-4 w-4" aria-hidden /></button>
          </div>
        )}
        {step === 7 && !saving && (
          <div className="pb-safe sticky bottom-0 flex gap-3 bg-background/90 pt-4 backdrop-blur-md">
            <button className="btn-outline flex-1" onClick={back}>Back</button>
            <button className="btn-solid flex-[2]" onClick={finish}>Create my dashboard <ArrowUpRight className="-ml-1 h-4 w-4" aria-hidden /></button>
          </div>
        )}
      </main>
    </div>
  );
}

/** Optional last step. Every choice opens the app; none is required. */
function JoinCommunity() {
  const { profile, saveProfile } = useApp();
  const { isSupabaseAvailable } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const finishOnboarding = async () => {
    if (profile) await saveProfile({ ...profile, onboarded: true });
  };
  const withEmail = async () => {
    setBusy(true);
    navigate('/signup');
    await finishOnboarding();
  };
  const withGoogle = async () => {
    setBusy(true);
    await finishOnboarding();
    const res = await signInWithGoogle();
    if (!res.success) toast(res.error ?? 'Could not start Google sign-up.');
  };
  const skip = async () => {
    setBusy(true);
    navigate('/');
    await finishOnboarding();
  };

  return (
    <StepWrap title="Join the community" desc="Optional. You can do this any time from Profile.">
      <p className="text-sm text-muted">
        Create an account to share your training, follow other athletes, and give kudos. <span className="highlight">Your health data stays on your device.</span> Only your posts are shared.
      </p>
      {isSupabaseAvailable ? (
        <div className="mt-6 flex flex-col gap-3">
          <button className="btn-solid w-full" onClick={withEmail} disabled={busy}>Sign up with email</button>
          <button className="btn-outline w-full" onClick={withGoogle} disabled={busy}>Sign up with Google</button>
          <button className="btn-ghost w-full" onClick={skip} disabled={busy}>Skip for now</button>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          <InfoNote>Community sign-up isn't open on this app yet. Everything else is ready.</InfoNote>
          <button className="btn-solid w-full" onClick={skip} disabled={busy}>Open my dashboard <ArrowUpRight className="-ml-1 h-4 w-4" aria-hidden /></button>
        </div>
      )}
    </StepWrap>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  const [about, setAbout] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOffset({
      x: Math.round(((e.clientX - r.left) / r.width - 0.5) * -18),
      y: Math.round(((e.clientY - r.top) / r.height - 0.5) * -12),
    });
  };

  return (
    <section
      onMouseMove={onMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className="relative flex min-h-[78vh] flex-col justify-center py-6"
    >
      {/* Hairline cursor-reactive track contour illustration */}
      <svg
        viewBox="0 0 800 420"
        fill="none"
        aria-hidden
        className="pointer-events-none absolute -inset-x-6 top-0 h-[420px] w-[calc(100%+3rem)] opacity-35 transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      >
        <path d="M-40 340 C 180 310, 320 90, 840 60" stroke="currentColor" strokeWidth="1.2" className="text-brand/55" />
        <path d="M-40 364 C 210 335, 360 120, 840 94" stroke="currentColor" strokeWidth="1" className="text-brand/30" />
        <path d="M-40 388 C 240 360, 400 150, 840 128" stroke="currentColor" strokeWidth="1" className="text-foreground/15" />
        <circle cx="635" cy="96" r="4" className="fill-brand" />
        <circle cx="635" cy="96" r="14" stroke="currentColor" strokeWidth="1" className="text-brand/40" />
      </svg>

      <div className="relative z-10 space-y-4">
        <AnimatedBadge>HYROX · Running · Strength OS</AnimatedBadge>
        <h1 className="max-w-2xl font-montserrat text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl md:text-6xl">
          Train with a cockpit built on <span className="text-brand">real data</span>
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          A 15-week periodised hybrid plan, two-tap logging for runs, gym sets, HYROX circuits, food, and recovery, guided strictly by{' '}
          <span className="highlight">what you actually log</span>.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button className="btn-solid h-11 px-6 text-sm" onClick={onStart}>
            Start onboarding <ArrowUpRight className="-ml-1 h-4 w-4" aria-hidden />
          </button>
          <button className="btn-outline h-11 px-5 text-sm" onClick={() => setAbout((a) => !a)} aria-expanded={about}>
            How your data is used <ChevronsDown className="-ml-1 h-4 w-4" aria-hidden />
          </button>
        </div>

        {about && (
          <div className="card mt-2 max-w-2xl space-y-2 p-4 text-sm text-muted animate-rise">
            <p>A few values from what you told us before are filled in as drafts. You confirm or change each one; nothing is assumed to be current.</p>
            <p>Everything stays on this device unless you choose to share it. Forge OS never invents workouts, meals, sleep or measurements.</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-3">
          <div className="card p-4">
            <span className="mb-2.5 grid h-8 w-8 place-items-center rounded-xl bg-brand/15 text-brand">
              <Activity className="h-4 w-4" aria-hidden />
            </span>
            <div className="font-montserrat text-sm font-bold">15-week hybrid engine</div>
            <p className="mt-1 text-xs leading-relaxed text-muted">Base, Build, Specific, and Taper phases with planned vs. actual strictly separated.</p>
          </div>
          <div className="card p-4">
            <span className="mb-2.5 grid h-8 w-8 place-items-center rounded-xl bg-good/15 text-good">
              <ShieldCheck className="h-4 w-4" aria-hidden />
            </span>
            <div className="font-montserrat text-sm font-bold">100% on-device privacy</div>
            <p className="mt-1 text-xs leading-relaxed text-muted">Health logs, sleep, and body photos stay offline in IndexedDB on your device.</p>
          </div>
          <div className="card p-4">
            <span className="mb-2.5 grid h-8 w-8 place-items-center rounded-xl bg-info/15 text-info">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
            <div className="font-montserrat text-sm font-bold">Zero-hallucination coach</div>
            <p className="mt-1 text-xs leading-relaxed text-muted">Every metric is tagged as fact, calculation, or missing, never guessed.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function StepWrap({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="card p-5 sm:p-6">
      <h1 className="font-montserrat text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {desc && <p className="mb-5 mt-1.5 text-sm text-muted">{desc}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Confirm({ p, supps, best5k, best10k, saving }: { p: Partial<Profile>; supps: Supplement[]; best5k: string; best10k: string; saving: boolean }) {
  const rows: [string, string][] = [
    ['Name', p.displayName || '–'],
    ['Age', p.age ? String(p.age) : '–'],
    ['Height', `${cmToFtIn(p.heightCm)} (${p.heightCm ?? '–'} cm)`],
    ['Weight', p.weightKg ? `${p.weightKg} kg` : '–'],
    ['Primary goal', p.primaryGoal ? GOAL_LABELS[p.primaryGoal] : '–'],
    ['Race', `${p.raceDivision} · ${p.raceDate ? fmtDate(p.raceDate) : '–'}`],
    ['Training start', p.trainingStartDate ? fmtDate(p.trainingStartDate) : '–'],
    ['Weekly volume', p.weeklyVolumeKm ? `${p.weeklyVolumeKm} km` : '–'],
    ['5k / 10k', `${best5k || '–'} / ${best10k || '–'}`],
    ['Diet', p.diet || '–'],
    ['Supplements', supps.length ? supps.map((s) => s.name).join(', ') : 'none confirmed'],
    ['Sleep / Steps', `${p.avgSleepHours ?? '–'} h · ${p.typicalSteps ?? '–'} steps`],
    ['Water target', `${p.waterTargetMl ?? '–'} ml`],
  ];
  return (
    <div>
      <h1 className="font-montserrat text-2xl font-bold tracking-tight sm:text-3xl">Confirm your profile</h1>
      <p className="mb-5 mt-1.5 text-sm text-muted">Check these before we build your dashboard and <span className="highlight">15-week plan</span>.</p>
      <div className="card divide-y divide-border/80">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between px-4 py-2.5 text-sm">
            <span className="text-muted">{k}</span>
            <span className="max-w-[60%] text-right font-semibold">{v}</span>
          </div>
        ))}
      </div>
      {saving && (
        <div className="card mt-4 flex items-center gap-3 p-5" role="status">
          <Loader2 className="h-5 w-5 shrink-0 text-brand motion-safe:animate-spin" aria-hidden />
          <div>
            <div className="font-semibold">Building your plan</div>
            <div className="text-xs text-muted">Generating every session through race day.</div>
          </div>
        </div>
      )}
    </div>
  );
}
