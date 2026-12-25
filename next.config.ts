import type { NextConfig } from "next";
import { imageConfig } from "./src/lib/supabase/image-hosts";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Uploaded photos are served from Supabase storage and gallery video thumbnails from YouTube;
  // next/image refuses unlisted hosts.
  images: imageConfig(process.env.NEXT_PUBLIC_SUPABASE_URL),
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
