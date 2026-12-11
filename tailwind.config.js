/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', card: 'var(--card)', card2: 'var(--card2)', field: 'var(--field)', line: 'var(--line)',
        tx: 'var(--tx)', mu: 'var(--mu)', ac: 'var(--ac)', ac2: 'var(--ac2)', tint: 'var(--tint)', onac: 'var(--onac)',
        warn: 'var(--warn)', bad: 'var(--bad)'
      },
      fontFamily: { sans: ['Inter', 'Vazirmatn', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
};
