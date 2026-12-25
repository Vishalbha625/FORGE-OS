import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Palette, Moon, Sun } from 'lucide-react';

// Theme and visual style presets: dark ember by default.
// Keeps `chaiui-theme` key for full backward compatibility (R10).
export type Theme = 'dark' | 'light';
export type AccentStyle = 'ember' | 'volt' | 'cobalt' | 'mono';

const THEME_KEY = 'chaiui-theme';
const ACCENT_KEY = 'forge-accent';

const ACCENTS: { id: AccentStyle; label: string; dot: string }[] = [
  { id: 'ember', label: 'Ember', dot: '#ff5a1f' },
  { id: 'volt', label: 'Volt', dot: '#a3e635' },
  { id: 'cobalt', label: 'Cobalt', dot: '#3b82f6' },
  { id: 'mono', label: 'Stealth', dot: '#e4e4e7' },
];

function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function readAccent(): AccentStyle {
  try {
    const v = localStorage.getItem(ACCENT_KEY);
    return v === 'volt' || v === 'cobalt' || v === 'mono' ? v : 'ember';
  } catch {
    return 'ember';
  }
}

const ThemeCtx = createContext<{
  theme: Theme;
  toggle: () => void;
  accent: AccentStyle;
  setAccent: (a: AccentStyle) => void;
  cycleAccent: () => void;
}>({
  theme: 'dark',
  toggle: () => {},
  accent: 'ember',
  setAccent: () => {},
  cycleAccent: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [accent, setAccentState] = useState<AccentStyle>(readAccent);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#090a0d' : '#f5f7fa');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* private mode: theme just won't persist */
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (accent === 'ember') root.removeAttribute('data-accent');
    else root.setAttribute('data-accent', accent);
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      /* private mode */
    }
  }, [accent]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const setAccent = useCallback((a: AccentStyle) => setAccentState(a), []);
  const cycleAccent = useCallback(() => {
    setAccentState((cur) => {
      const idx = ACCENTS.findIndex((x) => x.id === cur);
      return ACCENTS[(idx + 1) % ACCENTS.length].id;
    });
  }, []);

  return <ThemeCtx.Provider value={{ theme, toggle, accent, setAccent, cycleAccent }}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  return useContext(ThemeCtx);
}

/** Light/dark switch with crisp icon feedback. */
export function ThemeSwitcher() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch theme"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="tap grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-secondary/50 text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
    </button>
  );
}

/** Hallmark-style visual accent switcher: cycles Ember, Volt, Cobalt, and Stealth live on any page. */
export function AccentSwitcher({ compact = false }: { compact?: boolean }) {
  const { accent, setAccent, cycleAccent } = useTheme();
  const current = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0];

  if (compact) {
    return (
      <button
        type="button"
        onClick={cycleAccent}
        aria-label={`Style: ${current.label}. Switch accent style`}
        title={`Accent style: ${current.label} (click to switch)`}
        className="tap relative grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-secondary/50 text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
      >
        <Palette className="h-4 w-4" aria-hidden />
        <span
          aria-hidden
          className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full ring-1 ring-background"
          style={{ backgroundColor: current.dot }}
        />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Accent style">
      {ACCENTS.map((a) => {
        const active = a.id === accent;
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => setAccent(a.id)}
            aria-label={`${a.label} style`}
            aria-pressed={active}
            title={a.label}
            className={`tap flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-all ${
              active ? 'border-brand/70 bg-brand/15 text-foreground' : 'border-border/70 bg-secondary/40 text-muted hover:text-foreground'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: a.dot }} aria-hidden />
            {active && <span>{a.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
