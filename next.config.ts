import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Staff upload documents (max 5 MB, src/lib/files.ts) through a server action.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  images: { remotePatterns: [new URL("https://images.unsplash.com/photo-*?w=2400&q=70")] },
  async redirects() {
    return [
      // The brief allows either path; the canonical page lives under /visa-immigration.
      { source: "/investor-kitas", destination: "/visa-immigration/investor-kitas", permanent: true },
      // "Minerals" was merged into "Coal & Minerals"
      {
        source: "/:lang/international-trading/minerals",
        destination: "/:lang/international-trading/coal-minerals",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
