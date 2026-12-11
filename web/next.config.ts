import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Two root layouts (de, en), so the 404 page needs its own entry point.
  experimental: { globalNotFound: true },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
