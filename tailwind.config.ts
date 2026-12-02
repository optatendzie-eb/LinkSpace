import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ac: "#5b5bf0", ac2: "#9b5cf6" } } },
  plugins: [],
} satisfies Config;
