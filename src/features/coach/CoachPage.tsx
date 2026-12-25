import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity,
  Bot,
  ClipboardList,
  Cpu,
  Moon,
  Send,
  Sparkles,
  Utensils,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AppHeader } from '../../components/Layout';
import { Bar, Card, Chip, Highlight, Segmented } from '../../components/ui';
import { generateWeeklyReport } from '../../lib/coach';
import {
  askCoach,
  checkCoachHealth,
  getRemainingQuestions,
  hasCoachUrl,
  type CoachResponse,
  type CoachTurn,
} from '../../lib/coachService';
import { parseSimpleMarkdown, type Inline } from '../../lib/simpleMarkdown';

interface Msg extends Partial<CoachResponse> {
  id: number;
  role: 'user' | 'coach';
  text: string;
}

const QUICK_QUESTIONS = [
  'How was my week?',
  'Am I on track for HYROX?',
  'What should I eat today?',
  "How's my recovery?",
  "Suggest tomorrow's workout",
];

const SOURCE_LABEL = { 'rule-based': 'Rule-based', ai: 'AI', 'ai-fallback': 'AI (offline fallback)' } as const;
const TAG_STYLE: Record<string, string> = {
  fact: 'border-good/40 bg-good/10 text-good',
  calculation: 'border-border bg-secondary/60 text-foreground/80',
  estimate: 'border-warn/40 bg-warn/10 text-warn',
  suggestion: 'border-brand/40 bg-brand/10 text-brand',
  missing: 'border-border text-muted',
};
const NOTICE_KEY = 'forge-os:coach-ai-notice-dismissed';
const readFlag = (k: string) => {
  try {
    return localStorage.getItem(k) === '1';
  } catch {
    return false;
  }
};

function InlineText({ runs }: { runs: Inline[] }) {
  return <>{runs.map((r, i) => (r.bold ? <strong key={i} className="font-semibold">{r.text}</strong> : <span key={i}>{r.text}</span>))}</>;
}

/** **bold** and "- " bullets only, rendered as elements (never as HTML). */
function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2 leading-relaxed">
      {parseSimpleMarkdown(text).map((b, i) =>
        b.type === 'list' ? (
          <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((item, j) => <li key={j}><InlineText runs={item} /></li>)}</ul>
        ) : (
          <p key={i}>{b.lines.map((line, j) => <span key={j} className="block"><InlineText runs={line} /></span>)}</p>
        ),
      )}
    </div>
  );
}

function Notice({ children, onClose, tone = 'muted' }: { children: ReactNode; onClose?: () => void; tone?: 'muted' | 'warn' }) {
  return (
    <div
      role="status"
      className={`mb-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
        tone === 'warn' ? 'border-warn/40 bg-warn/10 text-warn' : 'border-line bg-secondary/50 text-muted'
      }`}
    >
      <div className="flex-1">{children}</div>
      {onClose && (
        <button className="shrink-0 text-muted hover:text-foreground" onClick={onClose} aria-label="Dismiss">
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}

export function CoachPage() {
  const { snapshot, profile, settings, saveSettings } = useApp();
  const firstName = profile?.displayName?.trim().split(/\s+/)[0] || 'there';
  const nextId = useRef(1);
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    {
      id: 0,
      role: 'coach',
      source: 'rule-based',
      text: `Hey ${firstName}! I'm your training coach. Ask me about your workouts, nutrition, recovery, or race preparation. What's on your mind?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [noticeDismissed, setNoticeDismissed] = useState(() => readFlag(NOTICE_KEY));
  const [quota, setQuota] = useState(getRemainingQuestions);
  // Is there a coach server? A configured URL counts; otherwise ask this site (npm start serves both).
  const [aiAvailable, setAiAvailable] = useState<'checking' | 'yes' | 'no'>(() => (hasCoachUrl(settings) ? 'yes' : 'checking'));
  const warm = useRef(false); // the server has answered once this session
  const endRef = useRef<HTMLDivElement>(null);

  const aiPreferred = Boolean(settings?.aiCoachEnabled);
  const limitReached = quota.remaining <= 0;
  const mode: 'rule' | 'ai' = aiPreferred && online && aiAvailable === 'yes' && !limitReached ? 'ai' : 'rule';
  const userAsked = msgs.some((m) => m.role === 'user');

  // Grounded live snapshot summary for the desktop telemetry sidebar.
  const liveSummary = useMemo(() => generateWeeklyReport(snapshot), [snapshot]);

  useEffect(() => {
    if (hasCoachUrl(settings)) {
      setAiAvailable('yes');
      return;
    }
    let live = true;
    checkCoachHealth(settings, 5000).then((h) => live && setAiAvailable(h.available ? 'yes' : 'no'));
    return () => {
      live = false;
    };
  }, [settings]);

  // In AI mode, nudge a sleeping server awake before the first question arrives.
  useEffect(() => {
    if (mode !== 'ai' || warm.current) return;
    checkCoachHealth(settings).then((h) => {
      if (h.available) warm.current = true;
    });
  }, [mode, settings]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const tick = window.setInterval(() => setQuota(getRemainingQuestions()), 30_000);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.clearInterval(tick);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs, busy]);

  const push = (m: Omit<Msg, 'id'>) => setMsgs((list) => [...list, { ...m, id: nextId.current++ }]);

  const send = useCallback(
    async (raw: string) => {
      const q = raw.trim();
      if (!q || busy) return;
      setInput('');
      const history: CoachTurn[] = msgs
        .filter((m) => m.id !== 0)
        .slice(-8)
        .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.text }));
      push({ role: 'user', text: q });
      setBusy(true);
      if (mode === 'ai' && !warm.current) setWaking(true);
      const res = await askCoach(q, mode, snapshot, { settings, history });
      if (res.source === 'ai') warm.current = true;
      setWaking(false);
      setBusy(false);
      push({ role: 'coach', ...res });
      setQuota(getRemainingQuestions());
    },
    [busy, mode, msgs, snapshot, settings],
  );

  const weeklyReport = () => {
    const r = generateWeeklyReport(snapshot);
    const text = [
      `**Weekly report, ${r.weekStart} to ${r.weekEnd}**`,
      `- Sessions: ${r.planned.completed}/${r.planned.total} completed${r.planned.missed ? `, ${r.planned.missed} missed` : ''}`,
      `- Running: ${r.running.actualKm} km actual vs ${r.running.plannedKm} km planned`,
      `- Strength sessions: ${r.strengthSessions}`,
      `- Nutrition: ${r.nutrition.daysLogged} days logged${r.nutrition.avgProtein ? `, about ${r.nutrition.avgProtein} g protein a day` : ''}`,
      `- Sleep: ${r.avgSleepHours !== undefined ? `${r.avgSleepHours} h average` : 'no data'}. Steps: ${r.stepsAvg !== undefined ? `${r.stepsAvg} a day` : 'no data'}`,
      r.recovery.concerns.length ? `- Recovery: ${r.recovery.concerns.join(' ')}` : '',
      r.improvements.length ? `\nGoing well: ${r.improvements.join(' ')}` : '',
      r.setbacks.length ? `Watch: ${r.setbacks.join(' ')}` : '',
      `\n**Next week**\n${r.priorities.map((p) => `- ${p}`).join('\n')}`,
    ].filter(Boolean).join('\n');
    push({ role: 'user', text: 'Generate my weekly report' });
    push({ role: 'coach', text, source: 'rule-based', tags: ['calculation'] });
  };

  const chooseMode = async (next: 'rule' | 'ai') => {
    if (!settings || (next === 'ai') === aiPreferred) return;
    await saveSettings({ ...settings, aiCoachEnabled: next === 'ai' });
  };

  const dismissNotice = () => {
    setNoticeDismissed(true);
    try {
      localStorage.setItem(NOTICE_KEY, '1');
    } catch {
      /* private mode: the notice just shows again next time */
    }
  };

  const aiDisabled = aiAvailable !== 'yes';
  const HOURLY_QUOTA_MAX = 10;
  const quotaPct = Math.min(100, (quota.remaining / HOURLY_QUOTA_MAX) * 100);

  return (
    <div>
      <AppHeader
        title="My Athlete Coach"
        subtitle={
          mode === 'ai'
            ? <>Answers by <Highlight>AI</Highlight>, grounded in your logs.</>
            : <>Answers from <Highlight>your own logs</Highlight>, on this device.</>
        }
        right={
          <span className={`pill ${mode === 'ai' ? 'border-brand/40 bg-brand/12 text-brand' : 'border-good/40 bg-good/10 text-good'}`}>
            {mode === 'ai' ? 'AI Active' : 'On-Device'}
          </span>
        }
      />

      {/* Mobile mode switch */}
      <div className="mb-3 lg:hidden">
        <div title={aiDisabled ? (aiAvailable === 'checking' ? 'Checking for the AI coach' : 'AI coach is not configured') : undefined}>
          <Segmented
            value={aiPreferred && !aiDisabled ? 'ai' : 'rule'}
            onChange={(v) => {
              if (v === 'ai' && aiDisabled) return;
              void chooseMode(v);
            }}
            options={[
              { value: 'rule', label: 'Rule-based' },
              { value: 'ai', label: aiDisabled ? 'AI (not set up)' : 'AI' },
            ]}
            label="Coach mode"
          />
        </div>
        {aiPreferred && !aiDisabled && online && (
          <p className="mt-1.5 text-xs text-muted" aria-live="polite">
            {limitReached
              ? `Switched to rule-based (limit reached). AI is back in ${quota.resetInMinutes} min.`
              : `${quota.remaining} question${quota.remaining === 1 ? '' : 's'} remaining this hour`}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Main chat column */}
        <div className="flex min-h-[calc(100dvh-13rem)] flex-col lg:col-span-8 lg:min-h-[calc(100dvh-10rem)]">
          {aiPreferred && !aiDisabled && !noticeDismissed && (
            <Notice onClose={dismissNotice}>
              AI mode sends your training summary to our server. Your detailed health data stays on your device.
            </Notice>
          )}
          {aiPreferred && !online && (
            <Notice tone="warn">
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5" aria-hidden /> You're offline. Using rule-based coach.
              </span>
            </Notice>
          )}

          <div className="flex-1 space-y-3.5 pb-4" aria-live="polite">
            {msgs.map((m) => (
              <div key={m.id} className={`flex items-end gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'coach' && (
                  <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                    {m.source === 'ai' ? <Sparkles className="h-4 w-4" aria-hidden /> : <Bot className="h-4 w-4" aria-hidden />}
                  </div>
                )}
                <div
                  className={`max-w-[88%] sm:max-w-[82%] px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'whitespace-pre-line rounded-2xl rounded-br-sm bg-brand text-brand-foreground shadow-brand'
                      : 'card rounded-2xl rounded-bl-sm'
                  }`}
                >
                  {m.role === 'user' ? m.text : <Markdown text={m.text} />}
                  {m.role === 'coach' && m.source === 'ai-fallback' && (
                    <p className="mt-2 text-xs text-muted">
                      AI coach is unavailable{m.fallbackReason ? ` (${m.fallbackReason})` : ''}. Using rule-based answers.
                    </p>
                  )}
                  {m.role === 'coach' && m.id !== 0 && m.source && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-line pt-2">
                      <span
                        className={`pill ${
                          m.source === 'ai' ? 'border-brand/40 bg-brand/10 text-brand' : 'border-border text-muted'
                        }`}
                      >
                        {SOURCE_LABEL[m.source]}
                      </span>
                      {m.tags?.map((t) => (
                        <span key={t} className={`pill ${TAG_STYLE[t] ?? 'border-border text-muted'}`}>
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex items-end gap-2.5 justify-start" role="status" aria-label="Coach is typing">
                <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  <Sparkles className="h-4 w-4" aria-hidden />
                </div>
                <div className="card rounded-2xl rounded-bl-sm px-4 py-3 text-sm">
                  {waking && (
                    <p className="mb-2 text-xs text-muted motion-safe:animate-pulse">
                      Waking up the AI coach... this can take up to 50 seconds on the first request.
                    </p>
                  )}
                  <span className="flex gap-1.5" aria-hidden>
                    {[0, 150, 300].map((d) => (
                      <span
                        key={d}
                        className="h-2 w-2 rounded-full bg-brand/70 motion-safe:animate-pulse"
                        style={{ animationDelay: `${d}ms` }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            )}

            {/* Mobile quick prompts before first message */}
            {!userAsked && (
              <div className="space-y-2.5 pt-2 lg:hidden">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((s) => (
                    <Chip key={s} onClick={() => void send(s)}>{s}</Chip>
                  ))}
                </div>
                <button className="btn-soft w-full" onClick={weeklyReport}>
                  <ClipboardList className="h-4 w-4" aria-hidden /> Generate weekly report
                </button>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="sticky bottom-16 lg:bottom-4 flex gap-2 rounded-2xl border border-line bg-card/95 p-2 shadow-card backdrop-blur-md"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              className="field border-0 bg-transparent shadow-none focus:ring-0"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'ai' ? 'Ask AI coach...' : 'Ask your coach...'}
              aria-label="Ask your coach"
              disabled={busy}
              maxLength={2000}
            />
            <button
              type="submit"
              className="btn-primary h-11 w-11 shrink-0 rounded-xl p-0"
              disabled={busy || !input.trim()}
              aria-label="Send"
            >
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>

        {/* Desktop right sidebar: Engine + Telemetry Context + Quick Prompts */}
        <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          {/* Engine & Quota */}
          <Card spotlight>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Cpu className="h-3.5 w-3.5 text-brand" aria-hidden /> Coach Engine
              </div>
              <span className={`pill ${mode === 'ai' ? 'border-brand/40 bg-brand/12 text-brand' : 'border-good/40 bg-good/10 text-good'}`}>
                {mode === 'ai' ? 'AI' : 'Local'}
              </span>
            </div>
            <div title={aiDisabled ? (aiAvailable === 'checking' ? 'Checking for the AI coach' : 'AI coach is not configured') : undefined}>
              <Segmented
                value={aiPreferred && !aiDisabled ? 'ai' : 'rule'}
                onChange={(v) => {
                  if (v === 'ai' && aiDisabled) return;
                  void chooseMode(v);
                }}
                options={[
                  { value: 'rule', label: 'Rule-based' },
                  { value: 'ai', label: aiDisabled ? 'AI (not set up)' : 'AI' },
                ]}
                label="Coach mode"
              />
            </div>
            {aiPreferred && !aiDisabled && online && (
              <div className="mt-3 space-y-1.5" aria-live="polite">
                <div className="flex justify-between text-xs text-muted">
                  <span>Hourly AI quota</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {quota.remaining}/{HOURLY_QUOTA_MAX}
                  </span>
                </div>
                <Bar pct={quotaPct} height={5} tone={limitReached ? 'warn' : 'brand'} label="AI hourly quota" />
                {limitReached && (
                  <p className="text-[11px] text-warn">
                    Limit reached. AI resets in {quota.resetInMinutes} min.
                  </p>
                )}
              </div>
            )}
          </Card>

          {/* Grounded Athlete Telemetry Snapshot */}
          <Card spotlight>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Grounded Context (This Week)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Activity className="h-3.5 w-3.5 text-brand" aria-hidden /> Running
                </div>
                <div className="mt-1 font-montserrat text-sm font-bold tabular-nums">
                  {liveSummary.running.actualKm} km
                </div>
                <div className="text-[10px] text-muted">of {liveSummary.running.plannedKm} km plan</div>
              </div>
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <ClipboardList className="h-3.5 w-3.5 text-good" aria-hidden /> Sessions
                </div>
                <div className="mt-1 font-montserrat text-sm font-bold tabular-nums">
                  {liveSummary.planned.completed}/{liveSummary.planned.total}
                </div>
                <div className="text-[10px] text-muted">{liveSummary.strengthSessions} strength logged</div>
              </div>
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Moon className="h-3.5 w-3.5 text-info" aria-hidden /> Avg Sleep
                </div>
                <div className="mt-1 font-montserrat text-sm font-bold tabular-nums">
                  {liveSummary.avgSleepHours !== undefined ? `${liveSummary.avgSleepHours} h` : '-'}
                </div>
                <div className="text-[10px] text-muted">Last 7 days</div>
              </div>
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Utensils className="h-3.5 w-3.5 text-warn" aria-hidden /> Avg Protein
                </div>
                <div className="mt-1 font-montserrat text-sm font-bold tabular-nums">
                  {liveSummary.nutrition.avgProtein !== undefined ? `${liveSummary.nutrition.avgProtein} g` : '-'}
                </div>
                <div className="text-[10px] text-muted">{liveSummary.nutrition.daysLogged}d logged</div>
              </div>
            </div>
          </Card>

          {/* Quick Prompts & Weekly Report */}
          <Card>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
              Quick Actions
            </div>
            <button className="btn-primary w-full mb-3 text-xs" onClick={weeklyReport} disabled={busy}>
              <ClipboardList className="h-4 w-4" aria-hidden /> Generate weekly report
            </button>
            <div className="space-y-1.5">
              {QUICK_QUESTIONS.map((s) => (
                <button
                  key={s}
                  disabled={busy}
                  onClick={() => void send(s)}
                  className="w-full rounded-xl border border-line bg-secondary/40 px-3 py-2 text-left text-xs font-medium text-foreground/90 transition hover:border-brand/40 hover:bg-secondary disabled:opacity-40"
                >
                  {s}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
