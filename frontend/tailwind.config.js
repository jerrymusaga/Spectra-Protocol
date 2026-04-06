/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        spectra: {
          bg: '#06060B',
          surface: '#0D0D15',
          elevated: '#141420',
          border: '#1E1E2E',
          'border-light': '#2A2A3D',
          text: '#F0F0F5',
          'text-dim': '#9A9AB0',
          'text-muted': '#5A5A70',
          accent: '#00E5A0',
          'accent-dim': '#00B880',
          'accent-glow': 'rgba(0, 229, 160, 0.15)',
          amber: '#FFB547',
          'amber-dim': '#CC9038',
          danger: '#FF5C5C',
          'danger-dim': '#CC4A4A',
        },
      },
      fontFamily: {
        display: ['Instrument Serif', 'Georgia', 'serif'],
        body: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'grain': 'grain 8s steps(10) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '1' },
        },
        grain: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '10%': { transform: 'translate(-5%, -10%)' },
          '30%': { transform: 'translate(3%, -15%)' },
          '50%': { transform: 'translate(12%, 9%)' },
          '70%': { transform: 'translate(9%, 4%)' },
          '90%': { transform: 'translate(-1%, 7%)' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-mesh': 'radial-gradient(at 40% 20%, rgba(0,229,160,0.08) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(255,181,71,0.05) 0px, transparent 50%), radial-gradient(at 0% 50%, rgba(0,184,128,0.06) 0px, transparent 50%)',
      },
    },
  },
  plugins: [],
};
