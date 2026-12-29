import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next blocks the dev server's JS (/_next/webpack-hmr etc.) for any origin it doesn't know.
  // Without this, 127.0.0.1 loads the HTML but nothing is interactive, and Join does a native
  // form POST that wipes the page.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
