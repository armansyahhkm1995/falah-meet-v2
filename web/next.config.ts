import type { NextConfig } from "next";

// Lokal: /api diteruskan ke Express. Di server, reverse proxy infra me-route /api langsung ke Express.
const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:7002";

const nextConfig: NextConfig = {
  output: "standalone",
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
  rewrites: async () => [{ source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` }],
};

export default nextConfig;
