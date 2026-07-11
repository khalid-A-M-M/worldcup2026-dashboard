import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0C1B2A",
        surface: "#15293F",
        surface2: "#1B3350",
        line: "#26415F",
        chalk: "#EAF1F7",
        muted: "#9DB2C7",
        kickoff: "#FF3B30",
        flood: "#FFC83D",
        turf: "#1FE09B",
      },
      fontFamily: {
        arch: ["var(--font-archivo)", "sans-serif"],
        body: ["var(--font-plex)", "sans-serif"],
        kf: ["var(--font-reem)", "sans-serif"],
        aj: ["var(--font-tajawal)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        brand: "linear-gradient(135deg,#FF2D78 0%,#7B2FF7 38%,#2D8CFF 70%,#1FE09B 100%)",
      },
      keyframes: {
        pulseDot: {
          "0%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.7)", opacity: "0.4" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        ticker: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
      animation: {
        pulseDot: "pulseDot 1.1s infinite",
        ticker: "ticker 22s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
