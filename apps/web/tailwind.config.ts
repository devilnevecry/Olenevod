import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#FBFBF9",
        bgalt: "#F2F1EC",
        ink: "#1D1D1F",
        ink2: "#6E6E73",
        line: "#D2D2D7",
        dark: "#0B0B0C",
        accent: "#9B2D3A",
        accenthover: "#7F2430",
        success: "#2F7D57"
      },
      fontFamily: { sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"] },
      maxWidth: { container: "1200px" },
      borderRadius: { card: "24px" }
    }
  },
  plugins: []
};

export default config;
