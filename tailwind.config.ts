/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Los valores salen de src/design-system/tokens.css. Las clases zinc-* y
      // red-* ya repartidas por la app cogen así la misma paleta.
      colors: {
        ink: 'var(--ink)',
        panel: 'var(--panel)',
        raised: 'var(--raised)',
        field: 'var(--field)',
        rule: 'var(--line)',
        body: 'var(--body)',
        muted: 'var(--muted)',
        gold: 'var(--gold)',
        ok: 'var(--ok)',
        warn: 'var(--warn)',
        zinc: {
          300: '#d3d3d9',
          400: '#bcbcc4',
          500: '#92929c',
          600: '#7e7e88',
          700: '#34343b',
          800: '#202025',
          900: '#151518',
          950: '#0b0b0d',
        },
        red: {
          300: '#ff9a92',
          400: '#ff6257',
          500: '#ef2a20',
          600: '#e10600',
          700: '#b80500',
        },
        rankd: { red: '#e10600', black: '#0b0b0d', dark: '#202025', white: '#ffffff' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        unbounded: ['Unbounded', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        display: ['"Bebas Neue"', '"Arial Narrow"', 'sans-serif'],
        label: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
