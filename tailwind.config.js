/** @type {import('tailwindcss/types').Config} */

module.exports = {
  darkMode: 'class',
  content: [
    './components/**/*.{js,vue,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './plugins/**/*.{js,ts}',
    './app.vue',
    './assets/**/*.scss',
    './assets/**/*.css',
  ],
  theme: {
    letterSpacing: {
      tightest: '-.075em',
      tighter: '-.05em',
      tight: '-.025em',
      normal: '0',
      wide: '.1em',
      wider: '.25em',
      widest: '.35em',
    },
    transformOrigin: {
      0: '0%',
    },
    zIndex: {
      '-1': '-1',
    },
    fontFamily: {
      sans: [
        'Proxima Nova W01 Light',
        '-apple-system',
        'Roboto',
        'Helvetica Neue',
        'Helvetica',
        'Arial',
        'sans-serif',
      ],
      body: [
        'Proxima Nova W01 Light',
        '-apple-system',
        'Roboto',
        'Helvetica Neue',
        'Helvetica',
        'Arial',
        'sans-serif',
      ],
      bold: [
        'Proxima Nova W01 Regular',
        '-apple-system',
        'Roboto',
        'Helvetica Neue',
        'Helvetica',
        'Arial',
        'sans-serif',
      ],
      light: [
        'Proxima Nova W01 Thin',
        'Helvetica Neue',
        'Helvetica',
        'Arial',
        'sans-serif',
      ],
      serif: [
        'Bauer Bodoni Pro_1 W05 Roman',
        'Times',
        'Times New Roman',
        'serif',
      ],
    },

  },
  variants: {
    extend: {},
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}