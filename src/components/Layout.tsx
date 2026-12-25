import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Dumbbell,
  Utensils,
  Users,
  User,
  Plus,
  Sparkles,
  BarChart3,
  Moon,
  Footprints,
  Droplets,
  HeartPulse,
  Scale,
  type LucideIcon,
} from 'lucide-react';
import { useLog, type LogKind } from '../features/logging/QuickLog';
import { ReminderRunner } from './ReminderRunner';
import { PushRuntime } from '../features/settings/PushRuntime';
import { AccentSwitcher, ThemeSwitcher } from '../store/theme';
import { LOG_ICONS } from './icons';

// Lazy: the bell needs the community service, which stays out of the main bundle.
const NotificationBell = lazy(() => import('../features/notifications/NotificationBell').then((m) => ({ default: m.NotificationBell })));

const TABS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/training', label: 'Training', icon: Dumbbell },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/profile', label: 'Profile', icon: User },
];

const SIDEBAR_VITALS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/coach', label: 'Athlete Coach', icon: Sparkles },
  { to: '/sleep', label: 'Sleep', icon: Moon },
  { to: '/steps', label: 'Steps', icon: Footprints },
  { to: '/hydration', label: 'Hydration', icon: Droplets },
  { to: '/recovery', label: 'Recovery', icon: HeartPulse },
  { to: '/body', label: 'Body', icon: Scale },
];

const QUICK: { kind: LogKind; label: string }[] = [
  { kind: 'run', label: 'Run' },
  { kind: 'strength', label: 'Gym sets' },
  { kind: 'hyrox', label: 'HYROX' },
  { kind: 'meal', label: 'Meal' },
  { kind: 'water', label: 'Water' },
  { kind: 'weight', label: 'Weight' },
  { kind: 'sleep', label: 'Sleep' },
  { kind: 'steps', label: 'Steps' },
  { kind: 'recovery', label: 'Recovery' },
];

export function Layout({ children }: { children: ReactNode }) {
  const [quickOpen, setQuickOpen] = useState(false);

  return (
    <div className="relative isolate min-h-screen overflow-x-clip lg:flex">
      <DesktopSidebar onQuickLog={() => setQuickOpen(true)} />
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <MobileNavbar />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-28 pt-2 sm:px-6 lg:max-w-5xl lg:px-8 lg:pb-12 lg:pt-6">
          {children}
        </main>
        <ReminderRunner />
        <PushRuntime />
      </div>
      <QuickActionFab open={quickOpen} setOpen={setQuickOpen} />
      <BottomNav />
    </div>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-brand-foreground shadow-brand">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden>
          <path d="M7 4h11a1.5 1.5 0 0 1 0 3h-8.5v4.5H16a1.5 1.5 0 0 1 0 3H9.5V19a1.5 1.5 0 0 1-3 0V5.5A1.5 1.5 0 0 1 7 4z" fill="currentColor" />
          <circle cx="18" cy="17.5" r="2" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-brand text-lg font-bold tracking-tight">Forge OS</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Hybrid Athlete</span>
      </span>
    </span>
  );
}

/** Desktop persistent left rail (lg and up). */
function DesktopSidebar({ onQuickLog }: { onQuickLog: () => void }) {
  return (
    <aside
      aria-label="Primary navigation"
      className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border/80 bg-card/85 px-4 py-5 backdrop-blur-xl lg:flex"
    >
      <div className="flex items-center justify-between px-1">
        <Link to="/" aria-label="Forge OS home" className="tap">
          <Logo />
        </Link>
        <Suspense fallback={null}>
          <NotificationBell />
        </Suspense>
      </div>

      <button type="button" onClick={onQuickLog} className="btn-solid mt-5 w-full justify-center py-2.5">
        <Plus className="h-4 w-4" aria-hidden /> Quick log
      </button>

      <nav className="mt-5 flex-1 space-y-6 overflow-y-auto pr-1">
        <div>
          <div className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Workspace</div>
          <div className="space-y-1">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-brand/15 text-brand'
                      : 'text-muted hover:bg-secondary/70 hover:text-foreground'
                  }`
                }
              >
                <t.icon className="h-4 w-4 shrink-0" aria-hidden />
                {t.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Telemetry & Coach</div>
          <div className="space-y-1">
            {SIDEBAR_VITALS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-secondary text-foreground font-semibold'
                      : 'text-muted hover:bg-secondary/60 hover:text-foreground'
                  }`
                }
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      </nav>

      <div className="mt-4 space-y-3 border-t border-border/80 pt-4">
        <div className="flex items-center justify-between gap-2">
          <AccentSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
    </aside>
  );
}

/** Mobile & tablet sticky top header (hidden on lg desktop). */
function MobileNavbar() {
  const nav = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header
      className={`pt-safe sticky top-0 z-40 transition-all duration-200 lg:hidden ${
        scrolled ? 'border-b border-border/70 bg-background/80 backdrop-blur-xl' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-3">
        <Link to="/" aria-label="Forge OS home" className="tap">
          <Logo />
        </Link>
        <div className="flex items-center gap-1.5">
          <Suspense fallback={null}>
            <NotificationBell />
          </Suspense>
          <AccentSwitcher compact />
          <ThemeSwitcher />
          <button
            onClick={() => nav('/coach')}
            className="tap inline-flex h-9 items-center gap-1.5 rounded-xl border border-brand/35 bg-brand/12 px-3 text-xs font-semibold text-brand transition-colors hover:bg-brand/20"
            aria-label="Open coach"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Coach
          </button>
        </div>
      </nav>
    </header>
  );
}

/** Clean, left-aligned Athletic OS page header with optional right action slot. */
export function AppHeader({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {right && <div className="flex shrink-0 flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

function BottomNav() {
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/85 backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5 px-2">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-brand' : 'text-muted hover:text-foreground'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" aria-hidden />}
                <t.icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.7} aria-hidden />
                {t.label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function QuickActionFab({ open, setOpen }: { open: boolean; setOpen: (v: boolean | ((o: boolean) => boolean)) => void }) {
  const log = useLog();
  const { pathname } = useLocation();
  const menu = useRef<HTMLDivElement>(null);
  // Focus moves to the first action, and back to the button when it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      if (before?.isConnected) before.focus();
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const hideFloatingButton = pathname === '/coach' || pathname.startsWith('/community');

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm animate-fade" onClick={() => setOpen(false)} />}
      <aside
        aria-label="Quick log actions"
        className={`fixed bottom-20 right-4 z-50 flex flex-col items-end gap-3 lg:bottom-8 lg:right-8 ${
          hideFloatingButton && !open ? 'hidden' : ''
        }`}
      >
        {open && (
          <div
            ref={menu}
            className="card grid grid-cols-3 gap-2 p-3 shadow-2xl animate-rise"
            role="menu"
            aria-label="Quick log"
          >
            {QUICK.map((q) => {
              const Icon = LOG_ICONS[q.kind];
              return (
                <button
                  key={q.kind}
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    log(q.kind);
                  }}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-secondary/55 text-foreground transition-all hover:border-brand/60 hover:bg-brand/12 hover:text-brand"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                  <span className="text-[11px] font-semibold">{q.label}</span>
                </button>
              );
            })}
          </div>
        )}
        {!hideFloatingButton && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="btn-solid h-14 w-14 rounded-full p-0 lg:hidden"
            aria-label="Quick log"
            aria-expanded={open}
          >
            <Plus className={`h-6 w-6 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-45' : ''}`} aria-hidden />
          </button>
        )}
      </aside>
    </>
  );
}
