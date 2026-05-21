/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        'orelega-one': ['Orelega One'],
        'geist': ['Geist'],
        'geist-medium': ['Geist Medium'],
        'geist-semibold': ['Geist SemiBold'],
        'geist-bold': ['Geist Bold'],
      },
    },
  },
  plugins: [],
}
