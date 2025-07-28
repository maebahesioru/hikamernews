/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'hikamer-blue': '#1DA1F2',
        'hikamer-gray': '#657786',
      },
    },
  },
  plugins: [
    require('@tailwindcss/line-clamp'),
  ],
};
