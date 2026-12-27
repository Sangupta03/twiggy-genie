import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // the badge covered our day and night button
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
