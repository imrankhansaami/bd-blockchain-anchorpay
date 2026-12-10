import type { NextConfig } from "next";

const rawApiBase = process.env.API_PROXY_URL || "http://127.0.0.1:8000";
// Render hands out private hostnames such as "api-service:10000" without a
// scheme, while local development and Docker Compose use full URLs.
const apiBase = rawApiBase.startsWith("http") ? rawApiBase : `http://${rawApiBase}`;

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiBase}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
