import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx,js,jsx}',
    './components/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        game: ['var(--font-chakra)', 'Chakra Petch', 'monospace'],
      },
      colors: {
        solana: {
          purple: '#9945FF',
          green: '#00FFA3',
        },
        wood: {
          dark: '#5C3317',
          mid: '#8B5A2B',
          light: '#D2B48C',
        },
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-200%) skewX(-12deg)' },
          '100%': { transform: 'translateX(200%) skewX(-12deg)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(153,69,255,0.5), 0 0 40px rgba(0,255,163,0.2)' },
          '50%': { boxShadow: '0 0 35px rgba(0,255,163,0.5), 0 0 60px rgba(153,69,255,0.3)' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.5s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
