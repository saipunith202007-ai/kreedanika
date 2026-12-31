/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Lato', 'system-ui', 'sans-serif'],
        'display': ['Lora', 'Georgia', 'serif'],
      },
      colors: {
        'kreedanika': {
          'red': '#E63946',
          'darkred': '#C1121F',
          'orange': '#F77F00',
          'yellow': '#FCBF49',
          'green': '#90BE6D',
          'blue': '#4EA8DE',
          'darkblue': '#2A5F8F',
          'purple': '#9B59B6',
          'navy': '#2D3E50',
          'black': '#1A1A2E',
        }
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      }
    },
  },
  plugins: [],
};
