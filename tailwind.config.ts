// Brand colors read the CSS variables in app/styles/global.scss. The function form keeps
// opacity modifiers (bg-white/10, text-brand/60) working via color-mix.
const brandColor =
  (variable: string) =>
  ({ opacityValue }: { opacityValue?: string }) =>
    opacityValue === undefined || Number(opacityValue) === 1
      ? `var(${variable})`
      : `color-mix(in srgb, var(${variable}) calc(${opacityValue} * 100%), transparent)`;

module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  mode: 'jit',
  theme: {
    fontFamily: {
      body: ['Poppins', 'sans-serif'],
      heading: 'Pecita',
      ink_free: 'Ink Free',
    },
    extend: {
      spacing: {
        68: '280px',
      },
      width: {
        22: '22.5rem',
        70: '17rem',
      },
      container: {
        center: true, // Center the container
        padding: '1rem', // Default padding
        screens: {
          sm: '640px',
          md: '768px',
          lg: '1024px',
          xl: '1170px', // Custom container width for xl
          '2xl': '1170px', // Ensure the container does not grow beyond 1170px
        },
      },
      height: {
        84: '22rem',
      },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'none' },
        },
        pop: { '50%': { transform: 'scale(1.35)' } },
        heroDrift: {
          from: { transform: 'scale(1.08)' },
          to: { transform: 'scale(1.16) translate3d(-1.5%, 1%, 0)' },
        },
      },
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: brandColor('--color-white'),
      black: brandColor('--color-black'),
      primary: brandColor('--color-brand-green'),
      brand: brandColor('--color-brand-green'),
      secondary: '#12312b',
      red: '#FF5454',
      grey: '#9E9E9E',
      'light-primary': '#262F2D',
      'lighter-primary': '#C4E5DC',
      'body-primary': '#1B2422',
      'light-blue': '#49a8ff',
      'light-grey': '#A8A8A8',
    },
  },
  variants: {
    extend: {},
  },
  plugins: [],
};
