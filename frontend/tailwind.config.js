/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Light theme — white surfaces + navy #002060 ──
        // App canvas — soft cool white so white cards lift off it
        canvas: '#F4F6FB',
        'canvas-mid': '#EAEFF7',
        // Panel surfaces — white, layered
        panel: {
          DEFAULT: '#FFFFFF',
          surface: '#FFFFFF',
          raised: '#F5F8FD',
          border: 'rgba(0,32,96,0.12)',
          input: '#FFFFFF',
        },
        // Sidebar — navy (the single colored chrome, white icons)
        sidebar: {
          DEFAULT: '#002060',
          border: 'rgba(255,255,255,0.12)',
          hover: 'rgba(255,255,255,0.08)',
        },
        // Brand palette — navy is the single accent (orange names mapped to navy for compat)
        tms: {
          navy: '#002060',
          'navy-dark': '#001640',
          'navy-light': '#0A348A',
          'navy-mid': '#0A348A',
          orange: '#002060',
          'orange-dark': '#001640',
          'orange-light': '#0A348A',
          blue: '#0A348A',
          'blue-light': '#3B5C9E',
        },
        // Text scale — dark navy → faint (kept "ink-50 = primary" naming for component compat)
        ink: {
          50: '#0F1B33',   // primary text — near navy-black
          200: '#24365A',
          300: '#475569',  // secondary
          500: '#64748B',  // muted
          700: '#94A3B8',  // faint / placeholder
        },
        // Remap slate text scale for the light theme:
        // panels hardcode text-slate-100/200/300 (originally light text) — invert so
        // they read as dark navy-ink on white. Tailwind merges, so slate-700+ keep defaults.
        slate: {
          100: '#0F1B33',  // primary strong
          200: '#1E293B',  // primary
          300: '#334155',  // secondary
          400: '#475569',  // tertiary
          500: '#64748B',  // muted
          600: '#94A3B8',  // faint
        },
        // Semantic accents — restrained, legible on white
        accent: {
          blue: '#0A348A',
          'blue-light': '#3B5C9E',
          green: '#16794C',
          amber: '#B27A1E',
          red: '#C0432B',
          purple: '#6D5B9E',
          teal: '#0E7C86',
          cyan: '#0E7C86',
        },
      },
      fontFamily: {
        // Editorial serif for display — the human signal
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.03em',
      },
      animation: {
        'fade-in': 'fadeIn 0.22s cubic-bezier(0.22,1,0.36,1)',
        'slide-in': 'slideIn 0.28s cubic-bezier(0.22,1,0.36,1)',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(5px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(-12px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
      boxShadow: {
        // Soft, light — gentle elevation on white
        panel: '0 1px 2px rgba(15,27,51,0.06), 0 12px 28px -10px rgba(15,27,51,0.14)',
        card: '0 1px 2px rgba(15,27,51,0.05), 0 6px 16px -8px rgba(15,27,51,0.12)',
        lift: '0 2px 6px rgba(15,27,51,0.08), 0 20px 44px -14px rgba(15,27,51,0.20)',
      },
    },
  },
  plugins: [],
};
