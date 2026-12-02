import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev saja: izinkan dibuka dari PC lain lewat IP LAN (DEV_ALLOWED_ORIGINS di web/.env.local, pisah koma).
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGINS?.split(",").map((origin) => origin.trim()) ?? [],
  cacheComponents: true,
  partialPrefetching: true,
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
