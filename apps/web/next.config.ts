import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/bd-blockchain-anchorpay" : "";
const rawApiBase = process.env.API_PROXY_URL || "http://127.0.0.1:8000";
// Some hosts hand out private hostnames such as "api-service:10000" without a
// scheme, while local development and Docker Compose use full URLs.
const apiBase = rawApiBase.startsWith("http") ? rawApiBase : `http://${rawApiBase}`;

const nextConfig: NextConfig = {
  output: isGithubPages ? "export" : "standalone",
  basePath: basePath || undefined,
  trailingSlash: isGithubPages,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_STATIC_DEMO: isGithubPages ? "1" : "0",
  },
  ...(isGithubPages
    ? {}
    : {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: `${apiBase}/api/:path*`,
            },
          ];
        },
      }),
};

export default nextConfig;
