import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Photos may be up to 5 MB (MAX_PHOTO_BYTES); leave room for the multipart wrapper.
    serverActions: { bodySizeLimit: "6mb" },
    // Hostinger's build host refuses loopback sockets, so run PostCSS/Tailwind
    // in worker threads instead of child processes.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
