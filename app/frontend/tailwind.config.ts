import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "Liberation Mono", "monospace"],
      },
      borderRadius: { xl: "0.625rem", "2xl": "0.75rem" },
      boxShadow: { sm: "0 1px 2px 0 rgb(15 23 42 / 0.05)" },
      colors: {
        teal: {
          50: "#effaf8", 100: "#d5f2ed", 200: "#aae3da", 300: "#74cdc0", 400: "#3fb8a8",
          500: "#1f9a8b", 600: "#137f74", 700: "#0f655d", 800: "#0d514c", 900: "#0b423e", 950: "#062a28",
        },
        ayush: {
          50: "#f0fdf4",
          100: "#dcfce7",
          200: "#bbf7d0",
          600: "#16a34a",
          700: "#15803d",
          800: "#166534",
          900: "#14532d",
        },
      },
    },
  },
  plugins: [],
};
export default config;

