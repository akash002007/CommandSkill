import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {(phase: string) => import('next').NextConfig} */
const createNextConfig = (phase) => ({
  // Isolate development artifacts from production `next build` output so
  // running a build while `next dev` is active never corrupts `.next`.
  distDir:
    process.env.NEXT_DIST_DIR ||
    (phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next"),
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  // Dev chunks reuse filenames. Bypass older immutable copies and let Next
  // serve fresh code on local reloads.
  ...(phase === PHASE_DEVELOPMENT_SERVER ? { deploymentId: "local-dev" } : {}),
  headers: async () => phase === PHASE_DEVELOPMENT_SERVER ? [] : [
    {
      source: "/_next/static/:path*",
      headers: [
        {
          key: "Cache-Control",
          value: phase === PHASE_DEVELOPMENT_SERVER ? "no-store" : "public, max-age=31536000, immutable",
        },
      ],
    },
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
});

export default createNextConfig;
