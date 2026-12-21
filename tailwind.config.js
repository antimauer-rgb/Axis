/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "SF Pro Display", "Segoe UI", "system-ui", "sans-serif"] },
      colors: { accent: "var(--accent)", accent2: "var(--accent2)" },
    },
  },
  plugins: [],
};
