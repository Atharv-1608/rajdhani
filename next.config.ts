import type { NextConfig } from "next";

// Every private page is rendered fresh per request. Cache Components stays off:
// it keeps previous pages alive in the background, which would leave filled-in
// forms and open dialogs behind after saving.
const nextConfig: NextConfig = {
  // The dev badge sits on top of the phone tab bar. Errors still show.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
