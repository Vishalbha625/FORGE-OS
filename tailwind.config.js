/** @type {import('tailwindcss').Config} */
// Forge OS Athletic Design System on Tailwind 3.
// Colour variables hold oklch channels so Tailwind opacity modifiers work cleanly.
const oklch = (v) => `oklch(var(${v}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: oklch('--background'),
        foreground: oklch('--foreground'),
        card: oklch('--card'),
        primary: { DEFAULT: oklch('--primary'), foreground: oklch('--primary-foreground') },
        secondary: oklch('--secondary'),
        border: oklch('--border-c'),
        brand: oklch('--brand'),
        'brand-foreground': oklch('--brand-foreground'),
        highlight: oklch('--highlight'),
        // App aliases mapped onto design tokens.
        bg: oklch('--background'),
        surface: oklch('--card'),
        'surface-2': oklch('--secondary'),
        line: oklch('--border-c'),
        muted: oklch('--muted-foreground'),
        text: oklch('--foreground'),
        accent: oklch('--brand'),
        // Athletic telemetry semantic colours.
        good: oklch('--good'),
        warn: oklch('--warn'),
        bad: oklch('--bad'),
        info: oklch('--special'),
        water: oklch('--water'),
      },
      // Text uses the readable "ink" shade; fills, borders and strokes keep the bright one.
      textColor: {
        brand: oklch('--brand-ink'),
        accent: oklch('--brand-ink'),
        good: oklch('--good-ink'),
        warn: oklch('--warn-ink'),
        bad: oklch('--bad-ink'),
        info: oklch('--special-ink'),
        water: oklch('--water-ink'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        montserrat: ['Montserrat', 'system-ui', 'sans-serif'],
        brand: ['Onest', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        brand: 'var(--shadow-brand)',
      },
      keyframes: {
        'chai-spin': { to: { transform: 'translate(-50%, -50%) rotate(360deg)' } },
      },
    },
  },
  plugins: [],
};
