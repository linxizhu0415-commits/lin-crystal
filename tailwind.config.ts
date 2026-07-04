import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1B2422",
        mist: "#F4F7F5",
        pine: "#0D7568",
        jade: "#13A38F",
        blush: "#C8798A",
        champagne: "#F2E7D1",
      },
      boxShadow: {
        soft: "0 20px 70px rgba(27, 36, 34, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
