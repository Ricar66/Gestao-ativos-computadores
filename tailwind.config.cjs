/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cores principais John Deere
        primary: {
          50: '#f0f7ed',   // Verde muito claro
          100: '#dfefd8',  // Verde claro
          200: '#c0dfb1',  // Verde suave
          300: '#9BB36B',  // PUTTING GREEN
          400: '#5A7A3F',  // FAIRWAY
          500: '#367C2B',  // Verde JD Principal
          600: '#385312',  // DEEP ROUGH
          700: '#415813',  // PINE
          800: '#2d4a1e',  // Verde escuro
          900: '#1f3314',  // Verde muito escuro
          950: '#0f1a0a',  // Verde quase preto
        },
        // Success usando verdes JD
        success: {
          50: '#f0f7ed',
          100: '#dfefd8',
          200: '#c0dfb1',
          300: '#9DB053',  // SOYBEAN
          400: '#4FA93F',  // Lizard green
          500: '#1DA237',  // Bottle green
          600: '#1A9D49',  // Get Up and Go
          700: '#008A41',  // Verde Hoja
        },
        // Warning usando amarelos JD
        warning: {
          50: '#fffef0',
          100: '#FFF9D6',
          200: '#FFE76C',  // SUNNY SKY
          300: '#FFDE00',  // Amarelo JD Principal
          400: '#DCC060',  // WHEAT FIELD
          500: '#C6990B',  // HARVEST TIME
          600: '#a67d09',
          700: '#5C4D2A',  // BOOT
        },
        // Danger mantendo vermelho para alertas críticos
        danger: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
        },
        // Cinzas JD
        gray: {
          50: '#f9fafb',
          100: '#E7E2D4',   // TAN
          200: '#E5E6E6',   // Cinza JD
          300: '#E4E4E2',   // CHERRY GRAY LIGHT
          400: '#BDB596',   // KHAKI
          500: '#929799',   // CHERRY GRAY MEDIUM
          600: '#5D6367',   // CHERRY GRAY DARK
          700: '#4b5563',
          800: '#374151',
          900: '#1f2937',
          950: '#0f172a',
        },
        // Cores de marca extras
        jd: {
          green: '#367C2B',
          yellow: '#FFDE00',
          'deep-rough': '#385312',
          'fairway': '#5A7A3F',
          'putting-green': '#9BB36B',
          'pine': '#415813',
          'soybean': '#9DB053',
          'rice-paddy': '#CFD78D',
          'harvest-time': '#C6990B',
          'wheat-field': '#DCC060',
          'sunny-sky': '#FFE76C',
          'boot': '#5C4D2A',
          'khaki': '#BDB596',
          'tan': '#E7E2D4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
