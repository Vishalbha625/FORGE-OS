import type { MouseEvent, ReactNode } from 'react';
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Info, TriangleAlert, BarChart3, Inbox, type LucideIcon } from 'lucide-react';
import { useDialogFocus } from '../lib/dialogFocus';

// Forge OS Athletic UI Kit: elevated dark-first surfaces, cursor-reactive
// hairline spotlight, colour-coded athletic telemetry, and clean geometry.

function trackSpotlight(e: MouseEvent<HTMLDivElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function Card({
  children,
  className = '',
  onClick,
  spotlight = false,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  spotlight?: boolean;
}) {
  const interactive = Boolean(onClick) || spotlight;
  return (
    <div
      className={`card p-4 ${onClick ? 'card-link' : ''} ${interactive ? 'card-spotlight' : ''} ${className}`}
      onClick={onClick}
      onMouseMove={interactive ? trackSpotlight : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick()) : undefined}
    >
      {children}
    </div>
  );
}

/** Accent highlight phrase. */
export function Highlight({ children }: { children: ReactNode }) {
  return <span className="highlight">{children}</span>;
}

export function SectionTitle({ children, action, lead }: { children: ReactNode; action?: ReactNode; lead?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 first:mt-1">
      <div className="flex items-center justify-between gap-3">
        <h2 className="section-title">{children}</h2>
        {action}
      </div>
      {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  tone = 'default',
  icon: Icon,
  onClick,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'default' | 'good' | 'warn' | 'bad' | 'accent' | 'info' | 'water';
  icon?: LucideIcon;
  onClick?: () => void;
}) {
  const toneClass =
    tone === 'good'
      ? 'text-good'
      : tone === 'warn'
        ? 'text-warn'
        : tone === 'bad'
          ? 'text-bad'
          : tone === 'accent'
            ? 'text-brand'
            : tone === 'info'
              ? 'text-info'
              : tone === 'water'
                ? 'text-water'
                : 'text-foreground';
  const iconBg =
    tone === 'good'
      ? 'bg-good/15 text-good'
      : tone === 'warn'
        ? 'bg-warn/15 text-warn'
        : tone === 'bad'
          ? 'bg-bad/15 text-bad'
          : tone === 'accent'
            ? 'bg-brand/15 text-brand'
            : tone === 'info'
              ? 'bg-info/15 text-info'
              : tone === 'water'
                ? 'bg-water/15 text-water'
                : 'bg-secondary text-muted';
  return (
    <Card onClick={onClick} spotlight className="p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
        {Icon && (
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${iconBg}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
      </div>
      <div className={`mt-2 font-montserrat text-2xl font-bold tabular-nums tracking-tight ${toneClass}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}

export function EmptyState({ title, hint, icon: Icon = Inbox, action }: { title: string; hint?: string; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <Card className="p-7 text-center">
      <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-muted">
        <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden />
      </span>
      <div className="font-montserrat text-base font-semibold">{title}</div>
      {hint && <div className="mx-auto mt-1 max-w-xs text-sm text-muted">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function NotEnoughData({ what = 'this chart' }: { what?: string }) {
  return (
    <div className="py-8 text-center text-sm text-muted">
      <span className="mx-auto mb-2.5 grid h-10 w-10 place-items-center rounded-xl bg-secondary/80 text-muted">
        <BarChart3 className="h-5 w-5" strokeWidth={1.6} aria-hidden />
      </span>
      Not enough data yet for {what}. Keep logging and it will fill in.
    </div>
  );
}

const STATUS: Record<'on_track' | 'needs_attention' | 'recovery' | 'missing', { label: string; cls: string; dot: string }> = {
  on_track: { label: 'On track', cls: 'border-good/35 bg-good/12 text-good', dot: 'bg-good' },
  needs_attention: { label: 'Needs attention', cls: 'border-warn/35 bg-warn/12 text-warn', dot: 'bg-warn' },
  recovery: { label: 'Recovery recommended', cls: 'border-info/35 bg-info/12 text-info', dot: 'bg-info' },
  missing: { label: 'Missing data', cls: 'border-border bg-secondary/70 text-muted', dot: 'bg-muted' },
};
export function StatusPill({ status }: { status: keyof typeof STATUS }) {
  const { label, cls, dot } = STATUS[status];
  return (
    <span className={`pill ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {label}
    </span>
  );
}

type MeterTone = 'brand' | 'good' | 'water' | 'warn' | 'info' | 'default';

const RING_STROKE: Record<MeterTone, string> = {
  brand: 'stroke-brand',
  good: 'stroke-good',
  water: 'stroke-water',
  warn: 'stroke-warn',
  info: 'stroke-info',
  default: 'stroke-brand',
};

const BAR_FILL: Record<MeterTone, string> = {
  brand: 'bg-brand',
  good: 'bg-good',
  water: 'bg-water',
  warn: 'bg-warn',
  info: 'bg-info',
  default: 'bg-brand',
};

/** Circular progress ring with high-contrast athletic telemetry stroke. */
export function Ring({
  pct,
  size = 64,
  stroke = 6,
  tone = 'brand',
  children,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  tone?: MeterTone;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const off = c - (clamped / 100) * c;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" className="stroke-secondary" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={off}
          strokeLinecap="round"
          className={`${RING_STROKE[tone]} transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-montserrat text-xs font-bold tabular-nums">{children}</div>
    </div>
  );
}

/** Linear progress bar with telemetry tone. */
export function Bar({ pct, height = 7, label, tone = 'brand' }: { pct: number; height?: number; label?: string; tone?: MeterTone }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-secondary"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${BAR_FILL[tone]} transition-[width] duration-500 motion-reduce:transition-none`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function IconButton({ label, onClick, children, className = '' }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`tap grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border/80 bg-secondary/50 text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-30 ${className}`}
    >
      {children}
    </button>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useDialogFocus(open, onClose, panel);
  if (!open) return null;
  // Rendered on <body>: inside a card, its backdrop blur would trap the sheet.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border bg-card pb-safe shadow-2xl animate-sheet sm:max-w-lg sm:rounded-3xl"
        style={{ borderColor: 'var(--card-edge)' }}
      >
        <div className="sticky top-0 z-10 border-b border-border/80 bg-card/95 px-5 pb-3 pt-2.5 backdrop-blur-md">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-border sm:hidden" aria-hidden />
          <div className="flex items-center justify-between">
            <h3 className="font-montserrat text-base font-bold tracking-tight">{title}</h3>
            <IconButton label="Close" onClick={onClose}>
              <X className="h-4 w-4" aria-hidden />
            </IconButton>
          </div>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-full gap-1 rounded-xl border border-border/80 bg-secondary/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${value === o.value ? 'seg-on' : 'seg-off'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint, optional }: { label: string; children: ReactNode; hint?: string; optional?: boolean }) {
  return (
    <label className="mb-4 block">
      <span className="label">
        {label}
        {optional && <span className="ml-1.5 font-normal normal-case tracking-normal text-muted">(optional)</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`btn-chip ${active ? 'chip-on' : 'chip-off'}`}>
      {children}
    </button>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-full border border-brand/30 bg-card/95 px-4 py-2.5 text-sm font-semibold text-foreground shadow-card-hover backdrop-blur-md animate-rise lg:bottom-8"
    >
      {msg}
    </div>
  );
}

export function InfoNote({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  const warn = tone === 'warn';
  const Icon = warn ? TriangleAlert : Info;
  return (
    <div
      className={`flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
        warn ? 'border-warn/35 bg-warn/10 text-warn' : 'border-border/80 bg-secondary/45 text-muted'
      }`}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

/** Animated ember-glint pill badge. */
export function AnimatedBadge({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-flex w-fit overflow-hidden rounded-full p-px">
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 h-5 w-[320px] rounded-full bg-gradient-to-r from-transparent via-brand to-transparent motion-safe:animate-[chai-spin_4s_linear_infinite]"
        style={{ transform: 'translate(-50%,-50%)' }}
      />
      <span className="relative z-10 inline-flex items-center gap-2 rounded-full bg-card px-4 py-1.5 text-xs font-semibold tracking-wide text-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
        {children}
      </span>
    </span>
  );
}

/** High-contrast toggle switch. */
export function Toggle({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={`tap relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
        on ? 'border-transparent bg-brand' : 'border-border bg-secondary'
      }`}
    >
      <span
        className={`absolute top-[3px] h-4 w-4 rounded-full transition-all motion-reduce:transition-none ${
          on ? 'left-[22px] bg-brand-foreground' : 'left-[3px] bg-foreground/60'
        }`}
      />
    </button>
  );
}
