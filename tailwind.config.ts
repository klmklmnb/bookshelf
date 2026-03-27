import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#58CC02',
          red: '#FF4B4B',
        },
      },
    },
  },
  plugins: [],
};

export default config;
