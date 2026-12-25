import { useMemo, useState } from 'react';
import { Dumbbell, Moon, Route, Utensils } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AppHeader } from '../../components/Layout';
import { Highlight, SectionTitle, Segmented, StatTile } from '../../components/ui';
import { SkeletonCard, SkeletonChart } from '../../components/Skeleton';
import {
  PERIOD_LABELS,
  PERIOD_PHRASE,
  hyroxSummary,
  nutritionSeries,
  periodRange,
  recoverySeries,
  runningSeries,
  sleepSeries,
  strengthSeries,
  type Period,
} from '../../lib/analytics';
import { WeeklyReview } from './WeeklyReview';
import { HyroxChart, NutritionChart, RecoveryChart, RunningChart, SleepChart, StrengthChart } from './AnalyticsCharts';
import { LongTermTrends } from './Analytics';

// Progress: this week's review, six charts for the chosen period, then the
// all-time trends. Every number comes from records on this device (R1).

const PERIODS: Period[] = ['week', 'month', 'last4'];

export function AnalyticsPage() {
  const { data, profile, today, loading } = useApp();
  const [period, setPeriod] = useState<Period>('week');
  const range = useMemo(() => periodRange(period, today), [period, today]);

  const running = useMemo(() => runningSeries(data.runs, data.plannedWorkouts, range, today), [data.runs, data.plannedWorkouts, range, today]);
  const strength = useMemo(() => strengthSeries(data.strength, range), [data.strength, range]);
  const hyrox = useMemo(() => hyroxSummary(data.hyrox, range), [data.hyrox, range]);
  const nutrition = useMemo(() => nutritionSeries(data.nutrition, range, profile), [data.nutrition, range, profile]);
  const recovery = useMemo(() => recoverySeries(data.recovery, range, today), [data.recovery, range, today]);
  const sleep = useMemo(() => sleepSeries(data.sleep, range, today), [data.sleep, range, today]);

  const phrase = PERIOD_PHRASE[period];

  const periodPicker = (
    <Segmented
      label="Period"
      value={period}
      onChange={setPeriod}
      options={PERIODS.map((p) => ({ value: p, label: PERIOD_LABELS[p] }))}
    />
  );

  return (
    <div className="pb-8">
      <AppHeader
        title="Progress"
        subtitle={<>Trends from <Highlight>your real records</Highlight>, never filled in.</>}
        right={<div className="hidden sm:block sm:w-72">{periodPicker}</div>}
      />

      {loading ? (
        <AnalyticsSkeleton />
      ) : (
        <div className="space-y-5">
          {/* Mobile period selector */}
          <div className="sm:hidden">{periodPicker}</div>

          {/* Period KPI telemetry strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Running"
              value={`${running.totalKm} km`}
              sub={phrase}
              icon={Route}
              tone="accent"
            />
            <StatTile
              label="Strength"
              value={`${strength.totalSets} sets`}
              sub={`${strength.sessions} ${strength.sessions === 1 ? 'session' : 'sessions'} · ${strength.volumeKg.toLocaleString('en-GB')} kg`}
              icon={Dumbbell}
            />
            <StatTile
              label="Avg Fuel"
              value={nutrition.avgCalories !== undefined ? `${Math.round(nutrition.avgCalories)} kcal` : '-'}
              sub="Daily average"
              icon={Utensils}
            />
            <StatTile
              label="Avg Sleep"
              value={sleep.avgHours !== undefined ? `${sleep.avgHours} h` : '-'}
              sub={`${sleep.nights} ${sleep.nights === 1 ? 'night' : 'nights'} logged`}
              icon={Moon}
              tone={sleep.avgHours !== undefined && sleep.avgHours >= 7 ? 'good' : 'default'}
            />
          </div>

          {/* Weekly review */}
          <WeeklyReview />

          {/* 2-column desktop chart grid */}
          <div>
            <SectionTitle lead={`Breakdown for ${phrase}.`}>Telemetry charts</SectionTitle>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
              <RunningChart data={running} period={period} phrase={phrase} />
              <StrengthChart data={strength} period={period} phrase={phrase} />
              <HyroxChart data={hyrox} phrase={phrase} />
              <NutritionChart data={nutrition} period={period} phrase={phrase} />
              <RecoveryChart data={recovery} period={period} phrase={phrase} />
              <SleepChart data={sleep} period={period} phrase={phrase} />
            </div>
          </div>

          {/* All-time long-term trends */}
          <div>
            <SectionTitle lead="Everything you have logged, week by week.">Long-term trends</SectionTitle>
            <LongTermTrends />
          </div>
        </div>
      )}
    </div>
  );
}

/** Placeholder in the page's shape while data or the chart code loads. */
export function AnalyticsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading progress">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SkeletonChart />
        <SkeletonChart />
      </div>
    </div>
  );
}
