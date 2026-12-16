/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#811B40",
          dark: "#5E112D",
          crimson: "#A52727",
          blush: "#FAF3F5",
        },
      },
    },
  },
  plugins: [],
};
