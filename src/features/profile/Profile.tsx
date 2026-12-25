import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  Cpu,
  Database,
  Download,
  Flag,
  Flame,
  Palette,
  Pill,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Upload,
  User,
} from 'lucide-react';
import { useConfirm } from '../../store/confirm';
import { useApp } from '../../store/AppContext';
import { useToast } from '../../store/toast';
import { useAuth } from '../../store/AuthContext';
import { signOut } from '../../lib/authService';
import { AppHeader } from '../../components/Layout';
import { Card, SectionTitle, Field, Sheet, Chip, InfoNote, Segmented, Highlight, Toggle } from '../../components/ui';
import { estimateNutrition, cmToFtIn, ageFromDob } from '../../lib/calc';
import { fmtDate, fmtDateTimeIST } from '../../lib/dates';
import { GOAL_LABELS, DEFAULT_SUPPLEMENTS } from '../../lib/constants';
import type { BackupFile } from '../../db/database';
import { calculateNextReminder, mergeReminders } from '../../lib/reminders';
import { AccentSwitcher, useTheme } from '../../store/theme';
import { PushSettings } from '../settings/PushSettings';
import { StravaConnect } from '../settings/StravaConnect';
import { diffKeys } from '../../lib/audit';
import { notify } from '../../components/ReminderRunner';
import { coachBaseUrl, coachFetch } from '../../lib/coachApi';
import type { Profile as P, GoalKey, Reminder, Supplement } from '../../db/types';

const num = (v: string): number | undefined => (v.trim() === '' ? undefined : isNaN(Number(v)) ? undefined : Number(v));

export function Profile() {
  const { profile, settings, saveProfile, regeneratePlan, exportData, importData, resetAll, data } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [editProfile, setEditProfile] = useState(false);
  const [editTargets, setEditTargets] = useState(false);
  const [pendingImport, setPendingImport] = useState<BackupFile | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!profile) return null;
  const est = estimateNutrition(profile);

  const doExport = async () => {
    const backup = await exportData();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forge-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!f) return;
    try {
      const file = JSON.parse(await f.text()) as BackupFile;
      if (file?.app !== 'forge-os' || !file.data) throw new Error('not a backup');
      setPendingImport(file);
    } catch {
      toast('That file is not a Forge OS backup');
    }
  };

  const runImport = async (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    if (mode === 'replace') {
      const ok = await confirm({
        title: 'Replace your data with this backup?',
        description: 'Every record type in the backup replaces what is on this device. Anything logged here and missing from the backup will be lost.',
        confirmLabel: 'Replace data',
        tone: 'danger',
      });
      if (!ok) return;
    }
    try {
      const res = await importData(pendingImport, mode);
      toast(`Imported: ${res.added} added, ${res.updated} updated, ${res.skipped} kept as they were`);
    } catch {
      toast('Import failed. Nothing was changed.');
    }
    setPendingImport(null);
  };

  const regenerate = async () => {
    const ok = await confirm({
      title: 'Rebuild the training plan?',
      description: `Generated sessions from ${fmtDate(profile.trainingStartDate)} to ${fmtDate(profile.raceDate)} are rebuilt. Days you edited by hand keep your version, and logged workouts are never touched.`,
      confirmLabel: 'Rebuild plan',
    });
    if (!ok) return;
    await regeneratePlan(profile.trainingStartDate, profile.raceDate);
    toast('Plan rebuilt');
  };

  const reset = async () => {
    const ok = await confirm({
      title: 'Erase all data on this device?',
      description: 'Your profile, plan, every log, posts, photos and edit history are deleted, and you start onboarding again. Download a backup first if you might want them back.',
      confirmLabel: 'Erase everything',
      tone: 'danger',
    });
    if (!ok) return;
    await resetAll();
    toast('All data cleared');
  };

  const totalRecords = Object.values(data).reduce((a, arr) => a + (arr as unknown[]).length, 0);
  const importCount = pendingImport ? Object.values(pendingImport.data).reduce((a, arr) => a + (Array.isArray(arr) ? arr.length : 0), 0) : 0;

  return (
    <div className="pb-8">
      <AppHeader
        title="Profile"
        subtitle={<>Your athlete identity, targets and <Highlight>settings</Highlight>.</>}
        right={
          <button className="btn-outline h-9 px-3.5 text-xs" onClick={() => setEditProfile(true)}>
            Edit profile
          </button>
        }
      />

      {/* Athlete Identity Hero */}
      <Card spotlight className="mb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-brand/40 bg-secondary shadow-brand">
              {profile.photo ? (
                <img loading="lazy" decoding="async" src={profile.photo} className="h-full w-full object-cover" alt="" />
              ) : (
                <User className="h-6 w-6 text-brand" aria-hidden />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-montserrat text-xl font-bold truncate">{profile.displayName}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                <span>{profile.age ?? '-'} yrs</span>
                <span>·</span>
                <span>{cmToFtIn(profile.heightCm)}</span>
                <span>·</span>
                <span>{profile.weightKg ?? '-'} kg</span>
                <span>·</span>
                <span>{profile.country} ({profile.timezone})</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {profile.goals.map((g) => (
                  <span
                    key={g}
                    className={`pill ${
                      g === profile.primaryGoal
                        ? 'border-brand/40 bg-brand/12 text-brand'
                        : 'border-border text-muted'
                    }`}
                  >
                    {GOAL_LABELS[g]}{g === profile.primaryGoal ? ' (primary)' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button className="btn-ghost sm:hidden" onClick={() => setEditProfile(true)}>
            Edit profile
          </button>
        </div>
      </Card>

      {/* 12-column responsive layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left column: Athlete setup, targets, supplements, community, appearance, about */}
        <div className="lg:col-span-5 space-y-4">
          {/* Race & plan */}
          <Card spotlight>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Flag className="h-3.5 w-3.5 text-brand" aria-hidden /> Race & Plan
              </div>
              <span className="pill border-brand/40 bg-brand/12 text-brand">{profile.raceDivision}</span>
            </div>
            <dl className="space-y-2 text-sm">
              {([
                ['Race date', fmtDate(profile.raceDate)],
                ['Training start', fmtDate(profile.trainingStartDate)],
                ['Planned sessions', String(data.plannedWorkouts.length)],
              ] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <button className="btn-soft mt-4 w-full text-xs" onClick={regenerate}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Rebuild plan
            </button>
          </Card>

          {/* Nutrition targets */}
          <Card spotlight>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Flame className="h-3.5 w-3.5 text-brand" aria-hidden /> Nutrition Targets
              </div>
              <button className="link tap text-xs" onClick={() => setEditTargets(true)}>Edit</button>
            </div>
            {profile.calorieTarget ? (
              <dl className="grid grid-cols-4 gap-2 text-center">
                {([
                  [profile.calorieTarget, 'kcal', 'text-brand'],
                  [profile.proteinTarget, 'protein g', 'text-foreground'],
                  [profile.carbTarget, 'carbs g', 'text-foreground'],
                  [profile.fatTarget, 'fat g', 'text-foreground'],
                ] as const).map(([v, l, cls]) => (
                  <div key={l} className="rounded-xl bg-secondary/50 py-2.5 px-1">
                    <dd className={`font-montserrat text-sm font-bold tabular-nums ${cls}`}>{v ?? '-'}</dd>
                    <dt className="text-[10px] text-muted mt-0.5">{l}</dt>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted">
                No targets set.{' '}
                {est.canEstimate
                  ? `Estimate: ${est.calories} kcal, ${est.protein} g protein.`
                  : `Add ${est.missing.join(', ')} to get an estimate.`}
              </p>
            )}
          </Card>

          {/* Supplements */}
          <Card>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              <Pill className="h-3.5 w-3.5 text-brand" aria-hidden /> Supplements
            </div>
            <p className="text-xs text-muted mb-3">Tap to mark which ones you currently take.</p>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_SUPPLEMENTS.map((s) => {
                const active = profile.supplements.some((x) => x.name === s.name && x.active);
                return (
                  <Chip
                    key={s.name}
                    active={active}
                    onClick={async () => {
                      const exists = profile.supplements.find((x) => x.name === s.name);
                      const supps: Supplement[] = exists
                        ? profile.supplements.map((x) => (x.name === s.name ? { ...x, active: !x.active } : x))
                        : [...profile.supplements, { ...s }];
                      await saveProfile({ ...profile, supplements: supps });
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {active && <Check className="h-3 w-3" aria-hidden />}
                      {s.name}
                    </span>
                  </Chip>
                );
              })}
            </div>
          </Card>

          {/* Community account */}
          <CommunityAccountSection />

          {/* Appearance & Preferences */}
          {settings && <AppearanceCard />}

          {/* About */}
          <AboutSection />
        </div>

        {/* Right column: AI Coach, Reminders & Push, Integrations, Edit History, Backup, Setup Notes */}
        <div className="lg:col-span-7 space-y-4">
          {settings && <AiCoachSection />}
          {settings && <RemindersCard />}
          <PushSettings />
          <StravaConnect />

          {/* Device integrations */}
          <Card>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand" aria-hidden /> Device Integrations
            </div>
            <p className="text-xs text-muted mb-3">None are connected. They need platform APIs and your permission.</p>
            <div className="divide-y divide-line rounded-xl border border-line bg-secondary/30">
              {settings?.integrations.filter((i) => i.key !== 'strava').map((i) => (
                <div key={i.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <div className="text-sm font-medium">{i.label}</div>
                    <div className="text-xs text-muted">{i.provides}</div>
                  </div>
                  <span className="pill border-border text-muted shrink-0">Not available</span>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <InfoNote>
                Apple Health and Health Connect need a native app; Garmin and Fitbit need developer API access and your sign-in. Until then, data is typed in and labelled as manual, never made up.
              </InfoNote>
            </div>
          </Card>

          {/* Edit History */}
          <EditHistory />

          {/* Data and backup */}
          <Card>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Database className="h-3.5 w-3.5 text-brand" aria-hidden /> Data & Backup
              </div>
              <span className="pill border-border text-muted tabular-nums">{totalRecords} records</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <button className="btn-soft text-xs" onClick={doExport}>
                <Download className="h-4 w-4" aria-hidden /> Export my data
              </button>
              <button className="btn-ghost text-xs" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" aria-hidden /> Import backup
              </button>
            </div>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImportFile} aria-label="Choose a backup file" />
            <p className="mt-2.5 text-xs text-muted">
              A JSON file of everything stored on this device: profile, settings, plan, every log and photo, and edit history. Keep it private.
            </p>
            <div className="mt-3 pt-3 border-t border-line flex justify-end">
              <button className="tap text-xs font-medium text-bad hover:underline" onClick={reset}>
                Erase all data on this device
              </button>
            </div>
          </Card>

          {/* Setup notes */}
          <Card className="space-y-2 text-xs text-muted leading-relaxed">
            <div className="text-xs font-semibold uppercase tracking-wider text-foreground">Setup Notes</div>
            <p>
              <b className="font-semibold text-foreground">Works now, offline:</b> onboarding, the 15-week plan, all logging with edit history, analytics, the rule-based coach, your local feed, reminders while the app is open, backup and install to home screen.
            </p>
            <p>
              <b className="font-semibold text-foreground">With your own setup:</b> the AI coach. Run <code>npm start</code> with an <code>ANTHROPIC_API_KEY</code>, then turn on AI coach above. The key stays on the server.
            </p>
            <p><b className="font-semibold text-foreground">Needs external services:</b></p>
            <ul className="list-disc space-y-1 pl-4">
              <li>Shared community with other athletes: a Supabase project (schema and privacy rules in <code>supabase/</code>). Health data never goes there.</li>
              <li>Device sync for steps, sleep, heart rate and routes: the platform APIs above.</li>
              <li>Notifications while the app is closed: the coach server with VAPID keys and a community account (see Notifications above).</li>
              <li>Strava import: the coach server with a Strava API app and a community account. The Strava tokens stay on the server.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Sheet open={!!pendingImport} onClose={() => setPendingImport(null)} title="Import backup">
        <p className="text-sm text-muted">
          This backup holds {importCount} records{pendingImport?.exportedAt ? `, exported ${fmtDateTimeIST(pendingImport.exportedAt)}` : ''}.
        </p>
        <div className="mt-4 space-y-2">
          <button className="btn-primary w-full" onClick={() => runImport('merge')}>Merge with my data</button>
          <p className="text-xs text-muted">Recommended. Adds new records and takes newer versions; nothing is duplicated and newer local edits are kept.</p>
          <button className="btn-ghost mt-2 w-full !text-bad" onClick={() => runImport('replace')}>Replace my data</button>
        </div>
      </Sheet>

      <Sheet open={editProfile} onClose={() => setEditProfile(false)} title="Edit profile">
        <EditProfileForm onDone={() => setEditProfile(false)} />
      </Sheet>
      <Sheet open={editTargets} onClose={() => setEditTargets(false)} title="Edit nutrition targets">
        <EditTargetsForm onDone={() => setEditTargets(false)} />
      </Sheet>
    </div>
  );
}

function AppearanceCard() {
  const { settings, saveSettings } = useApp();
  const { theme, toggle } = useTheme();
  if (!settings) return null;

  return (
    <Card spotlight className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
        <Palette className="h-3.5 w-3.5 text-brand" aria-hidden /> Appearance & Units
      </div>
      <div>
        <div className="text-xs font-medium text-foreground/80 mb-1.5">Theme</div>
        <Segmented
          label="Theme"
          value={theme}
          onChange={(v) => v !== theme && toggle()}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </div>
      <div>
        <div className="text-xs font-medium text-foreground/80 mb-1.5">Accent style</div>
        <AccentSwitcher />
      </div>
      <div>
        <div className="text-xs font-medium text-foreground/80 mb-1.5">Water serving size</div>
        <Segmented
          value={String(settings.waterServingMl)}
          onChange={(v) => saveSettings({ ...settings, waterServingMl: Number(v) })}
          options={[
            { value: '200', label: '200ml' },
            { value: '250', label: '250ml' },
            { value: '330', label: '330ml' },
            { value: '500', label: '500ml' },
          ]}
        />
      </div>
    </Card>
  );
}

function AboutSection() {
  return (
    <Card className="space-y-1.5 text-xs text-muted">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-montserrat font-bold text-foreground">Forge OS</span>
        <span className="pill border-border tabular-nums text-foreground">v{__APP_VERSION__}</span>
      </div>
      <p>Built by Vishal Bhardwaj for hybrid athletes. Your health data stays on this device.</p>
      <p className="text-[11px]">Icons by Lucide. Charts by Recharts.</p>
    </Card>
  );
}

function EditHistory() {
  const { audit } = useApp();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const shown = open ? audit.slice(0, 100) : audit.slice(0, 5);
  return (
    <div>
      <SectionTitle
        action={
          audit.length > 5 ? (
            <button className="link tap text-xs" onClick={() => setOpen((o) => !o)}>
              {open ? 'Show less' : `Show all (${audit.length})`}
            </button>
          ) : undefined
        }
      >
        Edit history
      </SectionTitle>
      <Card>
        {audit.length === 0 ? (
          <div className="text-sm text-muted">
            No edits or deletions yet. When you change or delete a logged record, the before/after is kept here.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {shown.map((a) => {
              const changed = a.action === 'update' ? diffKeys(a.before, a.after) : [];
              return (
                <button
                  key={a.id}
                  className="w-full text-left py-2.5 first:pt-0 last:pb-0"
                  onClick={() => setExpanded((e) => (e === a.id ? null : a.id))}
                >
                  <div className="flex justify-between gap-2 text-sm">
                    <span className={a.action === 'delete' ? 'text-bad font-medium' : 'font-medium'}>{a.summary}</span>
                    <span className="text-[11px] text-muted shrink-0 tabular-nums">{fmtDateTimeIST(a.at)}</span>
                  </div>
                  {changed.length > 0 && <div className="text-[11px] text-muted mt-0.5">changed: {changed.join(', ')}</div>}
                  {expanded === a.id && (
                    <pre className="text-[10px] text-muted bg-secondary/60 rounded-lg p-2.5 mt-1.5 overflow-x-auto whitespace-pre-wrap break-all">
                      {a.action === 'update'
                        ? changed
                            .map((k) => `${k}: ${JSON.stringify((a.before as Record<string, unknown>)?.[k])} -> ${JSON.stringify((a.after as Record<string, unknown>)?.[k])}`)
                            .join('\n')
                        : JSON.stringify(a.before, null, 1)}
                    </pre>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function CommunityAccountSection() {
  const { isSupabaseAvailable, isAuthenticated, user, loading } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const doSignOut = async () => {
    setBusy(true);
    // Ends the community session only. IndexedDB is NEVER cleared on sign out:
    // the athlete's health data stays on this device (R1).
    const res = await signOut();
    setBusy(false);
    toast(res.success ? 'Signed out. Your health data is still on this device.' : res.error ?? 'Could not sign out.');
  };

  return (
    <Card>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-3">
        <Shield className="h-3.5 w-3.5 text-brand" aria-hidden /> Community Account
      </div>
      {!isSupabaseAvailable ? (
        <p className="text-sm text-muted">Community sign-in isn't set up on this app yet.</p>
      ) : loading ? (
        <p className="text-sm text-muted motion-safe:animate-pulse" role="status">Checking sign-in</p>
      ) : isAuthenticated ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{user?.email ?? 'Signed in'}</div>
            <div className="text-xs text-muted">Signing out keeps all your health data on this device.</div>
          </div>
          <button className="btn-ghost shrink-0 text-xs" onClick={doSignOut} disabled={busy}>
            {busy ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      ) : (
        <Link to="/login" state={{ from: '/community' }} className="btn-soft w-full text-xs">
          Sign in to join the community
        </Link>
      )}
      {isSupabaseAvailable && !loading && isAuthenticated && (
        <div className="mt-3 flex gap-4 border-t border-line pt-3 text-xs">
          <Link to={`/community/profile/${user?.id ?? ''}`} className="link tap">Your community profile</Link>
          <Link to="/community/blocked" className="link tap">Blocked users</Link>
        </div>
      )}
    </Card>
  );
}

function AiCoachSection() {
  const { settings, saveSettings } = useApp();
  const toast = useToast();
  const [status, setStatus] = useState<string | null>(null);
  const [url, setUrl] = useState(settings?.coachUrl ?? '');
  const [token, setToken] = useState(settings?.coachToken ?? '');
  if (!settings) return null;
  const on = !!settings.aiCoachEnabled;
  const dirty = url !== (settings.coachUrl ?? '') || token !== (settings.coachToken ?? '');

  const saveConnection = async () => {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean && !/^https?:\/\/[^\s]+$/i.test(clean)) {
      toast('Server URL must start with http:// or https://');
      return;
    }
    await saveSettings({ ...settings, coachUrl: clean || undefined, coachToken: token.trim() || undefined });
    setUrl(clean);
    toast('Coach connection saved');
  };

  const check = async () => {
    setStatus('Checking...');
    const where = coachBaseUrl(settings) || 'this site';
    try {
      const res = await coachFetch(settings, '/api/health');
      const body = await res.json();
      const parts = [`Server reachable at ${where}`, body.model, body.keyPresent ? 'API key found' : 'no API key in its environment'];
      if (body.authRequired) {
        // An empty request is rejected before any API call, so this costs nothing.
        const probe = await coachFetch(settings, '/api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        parts.push(probe.status === 401 ? 'access token missing or wrong' : 'access token accepted');
      }
      setStatus(parts.join(' · '));
    } catch {
      setStatus(`Couldn't reach a coach server at ${where}. Check the URL, that the server is running, and that its ALLOWED_ORIGINS includes this site (${window.location.origin}). A server other than the default must also be listed under connect-src in vercel.json.`);
    }
  };

  return (
    <Card spotlight>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Cpu className="h-3.5 w-3.5 text-brand" aria-hidden /> AI Coach
        </div>
        <span className={`pill ${on ? 'border-brand/40 bg-brand/12 text-brand' : 'border-border text-muted'}`}>
          {on ? 'Enabled' : 'Off'}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">Use AI for coach answers</div>
          <div className="text-xs text-muted mt-0.5">
            Off: the rule-based coach answers on this device. On: your question and a 4-week summary of your logs (no photos) go to your Forge OS coach server.
          </div>
        </div>
        <Toggle on={on} label="AI coach" onClick={() => saveSettings({ ...settings, aiCoachEnabled: !on })} />
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Coach server URL" optional hint="Empty when app and server run together.">
            <input
              className="field"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={import.meta.env.VITE_COACH_URL || 'Same as this site'}
              autoCapitalize="off"
              autoCorrect="off"
            />
          </Field>
          <Field label="Access token" optional hint="Stored on this device only.">
            <input
              className="field"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="off"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-1">
          <button className="btn-primary text-xs" onClick={saveConnection} disabled={!dirty}>Save connection</button>
          <button className="btn-ghost text-xs" onClick={check}>Check coach server</button>
        </div>
        {status && <p className="mt-2.5 rounded-xl bg-secondary/50 px-3 py-2 text-xs text-muted" role="status">{status}</p>}
      </div>
    </Card>
  );
}

function RemindersCard() {
  const { settings, saveSettings, profile } = useApp();
  const toast = useToast();
  const [perm, setPerm] = useState<string>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  if (!settings) return null;
  const reminders = mergeReminders(settings.reminders);
  const writeReminders = (next: Reminder[]) => saveSettings({ ...settings, reminders: next });
  const toggleReminder = async (key: string) => {
    const turningOn = !reminders.find((r) => r.key === key)?.enabled;
    if (turningOn && perm === 'default' && typeof Notification !== 'undefined') {
      setPerm(await Notification.requestPermission());
    }
    await writeReminders(reminders.map((r) => (r.key === key ? { ...r, enabled: !r.enabled } : r)));
  };
  const setTime = (key: string, time: string) => writeReminders(reminders.map((r) => (r.key === key ? { ...r, time } : r)));
  const setMealTime = (i: number, time: string) =>
    writeReminders(reminders.map((r) => (r.key === 'meal' ? { ...r, times: (r.times ?? []).map((t, j) => (j === i ? time : t)) } : r)));
  const tz = profile?.timezone;
  const nextLabel = (key: string) => {
    const at = calculateNextReminder(key, settings, { timezone: tz });
    if (!at) return undefined;
    return at.toLocaleString('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  };
  const qh = settings.quietHours ?? { start: '', end: '' };
  const setQuiet = (patch: Partial<{ start: string; end: string }>) => {
    const next = { ...qh, ...patch };
    saveSettings({ ...settings, quietHours: next.start && next.end ? next : undefined });
  };
  const test = async () => {
    let p = perm;
    if (p === 'default' && typeof Notification !== 'undefined') {
      p = await Notification.requestPermission();
      setPerm(p);
    }
    const via = await notify('Forge OS', 'Notifications are working.', toast);
    if (via === 'toast') toast('Shown in-app, system notifications are blocked or unsupported in this browser.');
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Bell className="h-3.5 w-3.5 text-brand" aria-hidden /> Reminders
        </div>
        <button className="link tap text-xs" onClick={test}>Send test</button>
      </div>
      <div className="divide-y divide-line">
        {reminders.map((r) => {
          const next = r.enabled ? nextLabel(r.key) : undefined;
          return (
            <div key={r.key} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{r.label}</div>
                  {next && <div className="text-[11px] text-muted">Next: {next}</div>}
                </div>
                <div className="flex items-center gap-2">
                  {r.enabled && r.key !== 'meal' && (
                    <input
                      type="time"
                      value={r.time ?? '08:00'}
                      onChange={(e) => setTime(r.key, e.target.value)}
                      className="min-h-11 bg-secondary/60 border border-line rounded-lg px-2 py-1 text-xs lg:min-h-0"
                      aria-label={`${r.label} ${r.key === 'water' ? 'start time' : 'time'}`}
                    />
                  )}
                  <Toggle on={r.enabled} label={r.label} onClick={() => toggleReminder(r.key)} />
                </div>
              </div>
              {r.enabled && r.key === 'meal' && (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(r.times ?? []).map((t, i) => (
                    <input
                      key={i}
                      type="time"
                      value={t}
                      onChange={(e) => setMealTime(i, e.target.value)}
                      className="min-h-11 bg-secondary/60 border border-line rounded-lg px-2 py-1 text-xs lg:min-h-0"
                      aria-label={`${['Breakfast', 'Lunch', 'Dinner'][i] ?? 'Meal'} reminder time`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-line">
        <Field label="Quiet from" optional><input type="time" className="field py-2" value={qh.start} onChange={(e) => setQuiet({ start: e.target.value })} /></Field>
        <Field label="Quiet until" optional><input type="time" className="field py-2" value={qh.end} onChange={(e) => setQuiet({ end: e.target.value })} /></Field>
      </div>
      <div className="text-xs text-muted mb-2.5">
        Notification permission: <b className="text-foreground">{perm}</b>
      </div>
      <InfoNote>
        Reminders fire while Forge OS is open (in a tab or the installed app). With notifications on (below), they also arrive when it's closed. "Workout" and "Missing log" reminders only fire on days with an unlogged planned session. Water repeats every 2 hours from its start time until an hour before bedtime.
      </InfoNote>
    </Card>
  );
}

function EditProfileForm({ onDone }: { onDone: () => void }) {
  const { profile, saveProfile } = useApp();
  const toast = useToast();
  const [p, setP] = useState<P>(profile!);
  const set = (patch: Partial<P>) => setP((prev) => ({ ...prev, ...patch }));
  const toggleGoal = (g: GoalKey) => {
    const has = p.goals.includes(g);
    const goals = has ? p.goals.filter((x) => x !== g) : [...p.goals, g];
    set({ goals, primaryGoal: goals.includes(p.primaryGoal) ? p.primaryGoal : goals[0] ?? 'hyrox' });
  };
  const submit = async () => { await saveProfile(p); toast('Profile saved'); onDone(); };

  return (
    <div>
      <Field label="Display name"><input className="field" value={p.displayName} onChange={(e) => set({ displayName: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Age"><input className="field" inputMode="numeric" value={p.age ?? ''} onChange={(e) => set({ age: num(e.target.value) })} /></Field>
        <Field label="Date of birth" optional><input type="date" className="field" value={p.dob ?? ''} onChange={(e) => set({ dob: e.target.value, age: ageFromDob(e.target.value) })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Height (cm)"><input className="field" inputMode="decimal" value={p.heightCm ?? ''} onChange={(e) => set({ heightCm: num(e.target.value) })} /></Field>
        <Field label="Weight (kg)"><input className="field" inputMode="decimal" value={p.weightKg ?? ''} onChange={(e) => set({ weightKg: num(e.target.value) })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Goal weight (kg)" optional><input className="field" inputMode="decimal" value={p.goalWeightKg ?? ''} onChange={(e) => set({ goalWeightKg: num(e.target.value) })} /></Field>
        <Field label="Diet"><input className="field" value={p.diet} onChange={(e) => set({ diet: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Race date"><input type="date" className="field" value={p.raceDate} onChange={(e) => set({ raceDate: e.target.value })} /></Field>
        <Field label="Training start"><input type="date" className="field" value={p.trainingStartDate} onChange={(e) => set({ trainingStartDate: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Step goal"><input className="field" inputMode="numeric" value={p.stepGoal} onChange={(e) => set({ stepGoal: num(e.target.value) ?? 8000 })} /></Field>
        <Field label="Water target (ml)"><input className="field" inputMode="numeric" value={p.waterTargetMl} onChange={(e) => set({ waterTargetMl: num(e.target.value) ?? 3000 })} /></Field>
      </div>
      <Field label="Goals">
        <div className="flex flex-wrap gap-1.5">{(Object.keys(GOAL_LABELS) as GoalKey[]).map((g) => <Chip key={g} active={p.goals.includes(g)} onClick={() => toggleGoal(g)}>{GOAL_LABELS[g]}</Chip>)}</div>
      </Field>
      {p.goals.length > 0 && (
        <Field label="Primary goal"><div className="flex flex-wrap gap-1.5">{p.goals.map((g) => <Chip key={g} active={p.primaryGoal === g} onClick={() => set({ primaryGoal: g })}>{GOAL_LABELS[g]}</Chip>)}</div></Field>
      )}
      <InfoNote>Changing race or start date? Use "Regenerate plan" afterward to rebuild the calendar. Logged workouts stay intact.</InfoNote>
      <div className="h-3" />
      <button className="btn-primary w-full" onClick={submit}>Save profile</button>
    </div>
  );
}

function EditTargetsForm({ onDone }: { onDone: () => void }) {
  const { profile, saveProfile } = useApp();
  const toast = useToast();
  const [p, setP] = useState<P>(profile!);
  const est = estimateNutrition(profile!);
  const set = (patch: Partial<P>) => setP((prev) => ({ ...prev, ...patch }));
  const submit = async () => { await saveProfile(p); toast('Targets saved'); onDone(); };

  return (
    <div>
      {est.canEstimate && (
        <Card className="mb-3">
          <div className="text-sm font-semibold mb-1">Suggested (estimate)</div>
          <div className="text-xs text-muted mb-2">{est.calories} kcal · {est.protein}p · {est.carbs}c · {est.fat}f</div>
          <button className="btn-soft w-full py-2 text-xs" onClick={() => set({ calorieTarget: est.calories, proteinTarget: est.protein, carbTarget: est.carbs, fatTarget: est.fat })}>Use estimate</button>
          <div className="mt-2 text-[11px] text-muted">{est.rationale.join(' ')}</div>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Calories (kcal)"><input className="field" inputMode="numeric" value={p.calorieTarget ?? ''} onChange={(e) => set({ calorieTarget: num(e.target.value) })} /></Field>
        <Field label="Protein (g)"><input className="field" inputMode="numeric" value={p.proteinTarget ?? ''} onChange={(e) => set({ proteinTarget: num(e.target.value) })} /></Field>
        <Field label="Carbs (g)"><input className="field" inputMode="numeric" value={p.carbTarget ?? ''} onChange={(e) => set({ carbTarget: num(e.target.value) })} /></Field>
        <Field label="Fat (g)"><input className="field" inputMode="numeric" value={p.fatTarget ?? ''} onChange={(e) => set({ fatTarget: num(e.target.value) })} /></Field>
      </div>
      <InfoNote>These are your editable targets. The app won't push aggressive calorie restriction during heavy training.</InfoNote>
      <div className="h-3" />
      <button className="btn-primary w-full" onClick={submit}>Save targets</button>
    </div>
  );
}
