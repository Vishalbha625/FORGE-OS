import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Pill,
  Plus,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useApp, newRecord } from '../../store/AppContext';
import { useLog } from '../../features/logging/QuickLog';
import { useToast } from '../../store/toast';
import { useConfirmDelete, useConfirmDuplicate } from '../../store/confirm';
import { AppHeader } from '../../components/Layout';
import {
  Bar,
  Card,
  Chip,
  EmptyState,
  Highlight,
  IconButton,
  InfoNote,
  Ring,
  SectionTitle,
} from '../../components/ui';
import { estimateNutrition, round0 } from '../../lib/calc';
import { answerQuestion } from '../../lib/coach';
import { addDays, fmtDate } from '../../lib/dates';
import type { NutritionEntry } from '../../db/types';

const MEALS: NutritionEntry['meal'][] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function Nutrition() {
  const { profile, data, snapshot, today, remove, saveProfile } = useApp();
  const log = useLog();
  const toast = useToast();
  const confirmDelete = useConfirmDelete();
  const [date, setDate] = useState(today);

  const dayEntries = useMemo(() => data.nutrition.filter((n) => n.eventDate === date), [data.nutrition, date]);
  const totals = useMemo(
    () =>
      dayEntries.reduce(
        (a, n) => ({
          cal: a.cal + (n.calories ?? 0),
          prot: a.prot + (n.protein ?? 0),
          carb: a.carb + (n.carbs ?? 0),
          fat: a.fat + (n.fat ?? 0),
          fiber: a.fiber + (n.fiber ?? 0),
        }),
        { cal: 0, prot: 0, carb: 0, fat: 0, fiber: 0 },
      ),
    [dayEntries],
  );

  const water = round0(data.water.filter((w) => w.eventDate === date).reduce((a, w) => a + w.amountMl, 0));

  if (!profile) return null;
  const est = estimateNutrition(profile);
  const calTarget = profile.calorieTarget;
  const protTarget = profile.proteinTarget;
  const waterPct = profile.waterTargetMl > 0 ? Math.round((water / profile.waterTargetMl) * 100) : 0;
  const remainingCal = calTarget ? round0(calTarget - totals.cal) : 0;

  const applyEstimate = async () => {
    if (!est.canEstimate) return;
    await saveProfile({ ...profile, calorieTarget: est.calories, proteinTarget: est.protein, carbTarget: est.carbs, fatTarget: est.fat });
    toast('Targets applied');
  };

  return (
    <div>
      <AppHeader
        title="Nutrition"
        subtitle={<>Your <Highlight>{profile.diet}</Highlight> food log, targets and hydration.</>}
        right={
          <button className="btn-primary h-9 px-3.5 text-xs" onClick={() => log('meal', { date })}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add meal
          </button>
        }
      />

      {/* Date nav */}
      <Card className="mb-4 flex items-center justify-between py-2.5">
        <IconButton label="Previous day" onClick={() => setDate(addDays(date, -1))}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </IconButton>
        <div className="flex items-center gap-2">
          <span className="font-montserrat text-sm font-bold">
            {date === today ? 'Today' : fmtDate(date, { weekday: 'short' })}
          </span>
          {date !== today && (
            <button className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand" onClick={() => setDate(today)}>
              Jump to today
            </button>
          )}
        </div>
        <IconButton
          label="Next day"
          onClick={() => setDate(addDays(date, 1))}
          className={date >= today ? 'pointer-events-none opacity-30' : ''}
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </IconButton>
      </Card>

      {/* 12-column responsive bento */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Right on desktop (top on mobile): Macro Cockpit + Hydration + Coach */}
        <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          {!calTarget ? (
            <Card spotlight>
              {est.canEstimate ? (
                <>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Flame className="h-4 w-4 text-brand" aria-hidden />
                    <div className="font-semibold text-sm">Set your nutrition targets</div>
                  </div>
                  <p className="text-xs text-muted mb-3">
                    Estimated for your profile (not measurements, editable anytime):
                  </p>
                  <div className="grid grid-cols-4 gap-2 mb-3 text-center">
                    <div className="rounded-xl bg-secondary/60 p-2">
                      <div className="font-montserrat text-sm font-bold text-brand tabular-nums">{est.calories}</div>
                      <div className="text-[10px] text-muted">kcal</div>
                    </div>
                    <div className="rounded-xl bg-secondary/60 p-2">
                      <div className="font-montserrat text-sm font-bold tabular-nums">{est.protein}g</div>
                      <div className="text-[10px] text-muted">Protein</div>
                    </div>
                    <div className="rounded-xl bg-secondary/60 p-2">
                      <div className="font-montserrat text-sm font-bold tabular-nums">{est.carbs}g</div>
                      <div className="text-[10px] text-muted">Carbs</div>
                    </div>
                    <div className="rounded-xl bg-secondary/60 p-2">
                      <div className="font-montserrat text-sm font-bold tabular-nums">{est.fat}g</div>
                      <div className="text-[10px] text-muted">Fat</div>
                    </div>
                  </div>
                  <button className="btn-primary w-full" onClick={applyEstimate}>Apply estimated targets</button>
                </>
              ) : (
                <InfoNote tone="warn">
                  Add {est.missing.join(', ')} in your profile to estimate nutrition targets. Until then, logs still total correctly.
                </InfoNote>
              )}
            </Card>
          ) : (
            <Card spotlight>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Daily Fuel</span>
                <span className={`pill ${remainingCal < 0 ? 'border-warn/40 bg-warn/10 text-warn' : totals.cal > 0 ? 'border-brand/40 bg-brand/12 text-brand' : 'border-border text-muted'}`}>
                  {remainingCal >= 0 ? `${remainingCal} kcal left` : `${Math.abs(remainingCal)} kcal over`}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <Ring
                  pct={(totals.cal / calTarget) * 100}
                  size={92}
                  stroke={9}
                  tone={totals.cal > calTarget ? 'warn' : 'brand'}
                >
                  <div className="text-center leading-tight">
                    <div className="font-montserrat text-lg font-bold tabular-nums">{round0(totals.cal)}</div>
                    <div className="text-[10px] text-muted">/{calTarget}</div>
                  </div>
                </Ring>
                <div className="flex-1 space-y-2.5">
                  <MacroBar label="Protein" val={totals.prot} target={protTarget ?? 0} unit="g" tone="brand" />
                  <MacroBar label="Carbs" val={totals.carb} target={profile.carbTarget ?? 0} unit="g" tone="warn" />
                  <MacroBar label="Fat" val={totals.fat} target={profile.fatTarget ?? 0} unit="g" tone="info" />
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3">
                <div className="rounded-xl bg-secondary/50 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted">Remaining</div>
                  <div className="font-montserrat text-sm font-bold tabular-nums mt-0.5">
                    {remainingCal} kcal
                  </div>
                </div>
                <div className="rounded-xl bg-secondary/50 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted">Fibre</div>
                  <div className="font-montserrat text-sm font-bold tabular-nums mt-0.5">
                    {round0(totals.fiber)} g
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Hydration */}
          <Card spotlight>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-water/15 text-water">
                  <Droplets className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <div className="text-sm font-semibold">Hydration</div>
                  <div className="text-xs text-muted tabular-nums">
                    {(water / 1000).toFixed(1)} L of {(profile.waterTargetMl / 1000).toFixed(1)} L
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-montserrat text-sm font-bold text-water tabular-nums">{waterPct}%</span>
                <button className="btn-soft h-8 px-2.5 text-xs" onClick={() => log('water')}>
                  + Water
                </button>
              </div>
            </div>
            <Bar pct={waterPct} height={7} tone="water" label="Water of target" />
          </Card>

          {/* Nutrition coach */}
          <NutritionCoach snapshot={snapshot} />
        </div>

        {/* Left on desktop: Saved meals + Meals log + Supplements */}
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <SavedMeals date={date} />

          <div>
            <SectionTitle
              action={
                <button className="btn-outline h-8 px-3 text-xs" onClick={() => log('meal', { date })}>
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Add meal
                </button>
              }
            >
              Meals
            </SectionTitle>
            {dayEntries.filter((e) => !e.isSupplement).length === 0 ? (
              <EmptyState title="Nothing logged for this day" hint="Add a meal, or tap a saved one above." icon={Utensils} />
            ) : (
              <div className="space-y-4">
                {MEALS.map((m) => {
                  const items = dayEntries.filter((e) => e.meal === m);
                  if (!items.length) return null;
                  const mealCal = round0(items.reduce((a, e) => a + (e.calories ?? 0), 0));
                  const mealProt = round0(items.reduce((a, e) => a + (e.protein ?? 0), 0));
                  return (
                    <div key={m}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted">{m}</span>
                        <div className="flex items-center gap-2 text-xs tabular-nums">
                          <span className="font-semibold text-foreground">{mealCal} kcal</span>
                          {mealProt > 0 && <span className="text-brand font-medium">{mealProt}g P</span>}
                        </div>
                      </div>
                      <div className="space-y-2">
                        {items.map((e) => (
                          <Card key={e.id} className="py-3">
                            <div className="flex justify-between items-start gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2">
                                  <span className="font-semibold text-sm truncate">{e.name}</span>
                                  {e.servingSize && <span className="text-xs text-muted shrink-0">{e.servingSize}</span>}
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] tabular-nums">
                                  {e.calories !== undefined && (
                                    <span className="rounded-md bg-secondary px-2 py-0.5 font-semibold text-foreground">
                                      {e.calories} kcal
                                    </span>
                                  )}
                                  {e.protein !== undefined && (
                                    <span className="rounded-md bg-brand/12 px-2 py-0.5 font-medium text-brand">
                                      {e.protein}g P
                                    </span>
                                  )}
                                  {e.carbs !== undefined && (
                                    <span className="rounded-md bg-warn/12 px-2 py-0.5 font-medium text-warn">
                                      {e.carbs}g C
                                    </span>
                                  )}
                                  {e.fat !== undefined && (
                                    <span className="rounded-md bg-info/12 px-2 py-0.5 font-medium text-info">
                                      {e.fat}g F
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  className="tap rounded-lg bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-secondary"
                                  onClick={() => log('meal', { existing: e })}
                                >
                                  Edit
                                </button>
                                <button
                                  className="tap rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-bad/10 hover:text-bad"
                                  onClick={async () => {
                                    if (await confirmDelete(`"${e.name}" from ${e.meal}`)) remove('nutrition', e.id);
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Supplements date={date} />
        </div>
      </div>

      <div className="h-6" />
    </div>
  );
}

function SavedMeals({ date }: { date: string }) {
  const { settings, saveSettings, save, data } = useApp();
  const toast = useToast();
  const [manage, setManage] = useState(false);
  const confirmDup = useConfirmDuplicate();
  const saved = settings?.savedMeals ?? [];
  if (!settings || !saved.length) return null;

  const quickLog = async (id: string) => {
    const m = saved.find((x) => x.id === id);
    if (!m) return;
    const dup = data.nutrition.find((e) => e.eventDate === date && e.meal === m.meal && e.name.toLowerCase() === m.name.toLowerCase());
    if (dup && !(await confirmDup(`"${m.name}" is already logged for ${m.meal} on this day. Log it again?`))) return;
    const rec = newRecord({
      eventDate: date,
      source: 'manual',
      meal: m.meal,
      name: m.name,
      servingSize: m.servingSize,
      calories: m.calories,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      fiber: m.fiber,
    }) as NutritionEntry;
    await save('nutrition', rec);
    toast(`${m.name} logged`);
  };
  const removeSaved = async (id: string) => {
    await saveSettings({ ...settings, savedMeals: saved.filter((m) => m.id !== id) });
  };

  return (
    <Card>
      <div className="flex justify-between items-center mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
          <Bookmark className="h-3.5 w-3.5 text-brand" aria-hidden /> Saved meals, tap to log
        </div>
        <button className="link tap text-xs" onClick={() => setManage((v) => !v)}>
          {manage ? 'Done' : 'Manage'}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {saved.map((m) => (
          <Chip key={m.id} onClick={() => (manage ? removeSaved(m.id) : quickLog(m.id))}>
            {manage ? 'Remove ' : ''}{m.name}{m.calories ? ` · ${m.calories}` : ''}
          </Chip>
        ))}
      </div>
    </Card>
  );
}

function MacroBar({
  label,
  val,
  target,
  unit,
  tone,
}: {
  label: string;
  val: number;
  target: number;
  unit: string;
  tone: 'brand' | 'warn' | 'info';
}) {
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-1">
        <span className="font-medium text-foreground/80">{label}</span>
        <span className="tabular-nums text-muted">
          <strong className="text-foreground font-semibold">{round0(val)}</strong>
          {target ? ` / ${target}` : ''} {unit}
        </span>
      </div>
      <Bar pct={target ? (val / target) * 100 : 0} height={6} tone={tone} label={`${label} of target`} />
    </div>
  );
}

function NutritionCoach({ snapshot }: { snapshot: ReturnType<typeof useApp>['snapshot'] }) {
  const [q, setQ] = useState('');
  const [a, setA] = useState<string | null>(null);
  const suggestions = [
    'What should I eat after a long run?',
    'How much protein have I logged today?',
    'Meet my protein target with veg food',
  ];

  const ask = (question: string) => {
    setQ(question);
    const ans = answerQuestion(question, snapshot);
    setA(ans.text);
  };

  return (
    <Card spotlight>
      <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/15 text-brand">
          <Sparkles className="h-4 w-4" aria-hidden />
        </span>
        Ask Nutrition Coach
      </div>
      <div className="mb-2.5 flex gap-2">
        <input
          className="field py-2 text-sm"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about your food log"
          aria-label="Ask the nutrition coach"
          onKeyDown={(e) => e.key === 'Enter' && q && ask(q)}
        />
        <button className="btn-primary px-3.5 text-xs shrink-0" onClick={() => q && ask(q)}>
          Ask
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((s) => (
          <Chip key={s} onClick={() => ask(s)}>{s}</Chip>
        ))}
      </div>
      {a && (
        <div className="mt-3 whitespace-pre-line rounded-xl border border-line bg-secondary/40 p-3 text-sm leading-relaxed" aria-live="polite">
          {a}
        </div>
      )}
    </Card>
  );
}

function Supplements({ date }: { date: string }) {
  const { profile, data, save, remove } = useApp();
  const toast = useToast();
  if (!profile || profile.supplements.filter((s) => s.active).length === 0) return null;

  const takenToday = (name: string) => data.nutrition.find((n) => n.eventDate === date && n.isSupplement && n.name === name);

  const toggle = async (name: string, serving?: string) => {
    const existing = takenToday(name);
    if (existing) {
      await remove('nutrition', existing.id);
      toast('Removed');
    } else {
      const rec = newRecord<Omit<NutritionEntry, 'id' | 'createdAt' | 'updatedAt'>>({
        eventDate: date,
        source: 'manual',
        meal: 'supplement',
        name,
        servingSize: serving,
        isSupplement: true,
      }) as NutritionEntry;
      await save('nutrition', rec);
      toast('Logged');
    }
  };

  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <Pill className="h-4 w-4 text-brand" aria-hidden />
        <span className="text-sm font-semibold">Supplements</span>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        {profile.supplements.filter((s) => s.active).map((s) => {
          const taken = !!takenToday(s.name);
          return (
            <Chip key={s.name} active={taken} onClick={() => toggle(s.name, s.serving)}>
              <span className="inline-flex items-center gap-1.5">
                {taken && <Check className="h-3.5 w-3.5" aria-hidden />}
                {s.name}{s.serving ? ` (${s.serving})` : ''}
              </span>
            </Chip>
          );
        })}
      </div>
      <InfoNote>
        Supplements are tracked separately from food. Forge OS doesn't prescribe doses or timing: follow the product label and professional advice.
      </InfoNote>
    </Card>
  );
}
