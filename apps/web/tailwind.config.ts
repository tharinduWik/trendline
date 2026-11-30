import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        surface: {
          light: '#FBFBF9',
          dark: '#121216',
          muted: '#F4F4F5',
        },
        editorial: {
          ink: '#0A0A0C',
          charcoal: '#1E1E24',
          subtle: '#71717A',
          border: '#E4E4E7',
          borderDark: '#27272A',
        },
        brand: {
          crimson: '#E11D48',
          crimsonHover: '#BE123C',
          crimsonSubtle: '#FFE4E6',
          gold: '#D97706',
          goldHover: '#B45309',
          goldSubtle: '#FEF3C7',
          breaking: '#DC2626',
        },
      },
      fontFamily: {
        headline: ['var(--font-headline)', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: [
          'var(--font-sans)',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['var(--font-mono)', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        editorial: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.08)',
        modal: '0 20px 40px -15px rgba(0, 0, 0, 0.25)',
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '4px',
        md: '6px',
        lg: '8px',
        xl: '12px',
      },
      screens: {
        xs: '390px',
      },
    },
  },
  plugins: [],
};

export default config;
