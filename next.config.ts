import type { NextConfig } from "next";

const apiUpstreamOrigin = process.env.API_UPSTREAM_ORIGIN;

if (!apiUpstreamOrigin) {
  throw new Error(
    "Missing required environment variable API_UPSTREAM_ORIGIN. Set it to the backend origin, e.g. API_UPSTREAM_ORIGIN=http://localhost:4000"
  );
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Proxies API calls through this app's own origin so the backend's
        // httpOnly refresh_token cookie is first-party from the browser's
        // perspective. Without this, the cookie is cross-site (frontend on
        // vercel.app, backend on railway.app) and gets blocked by third-party
        // cookie restrictions (Safari/Firefox by default, Chrome moving that
        // direction), breaking session restore on hard refresh.
        source: "/api/v1/:path*",
        destination: `${apiUpstreamOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
