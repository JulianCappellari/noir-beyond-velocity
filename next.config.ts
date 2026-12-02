import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export", // fully static: deployable on any CDN, no server, no secrets
  images: { unoptimized: true }, // media are pre-optimised WebP/MP4 produced upstream
  reactStrictMode: true,
  poweredByHeader: false,
};
export default config;
