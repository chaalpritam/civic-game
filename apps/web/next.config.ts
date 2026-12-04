import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The browser calls the game API same-origin, so the Auth.js session cookie
  // is sent with every request. In production CloudFront can route /api/v1 to
  // the API directly instead.
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_URL}/v1/:path*` }];
  },
};

export default nextConfig;
