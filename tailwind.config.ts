import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#08010f",
        foreground: "#ffffff",
        brand: {
          pink: "#f0a0b0",
          gold: "#f59e0b",
          surface: "rgba(255,255,255,0.04)",
          border: "rgba(255,255,255,0.08)",
          muted: "rgba(255,255,255,0.45)",
        },
      },
      fontFamily: {
        serif: ["var(--font-display)", "serif"],
        sans: ["var(--font-body)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;

