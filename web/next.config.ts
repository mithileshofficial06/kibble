import type { NextConfig } from "next";

/**
 * The hosted site (Vercel) holds no keys, so its "Run it for real" buttons call the live-run server,
 * which does (docs/deploy.md). Other builds use their own API unless NEXT_PUBLIC_PLAYGROUND_URL is set.
 */
const LIVE_RUN_SERVER = "https://kibble-live-production.up.railway.app";

const config: NextConfig = {
  // The workspace packages ship TypeScript source.
  transpilePackages: ["@aevum-kit/aevum", "@kibble/sdk", "@kibble/agents"],
  env: {
    NEXT_PUBLIC_PLAYGROUND_URL: process.env.NEXT_PUBLIC_PLAYGROUND_URL ?? (process.env.VERCEL ? LIVE_RUN_SERVER : ""),
  },
};

export default config;
