import type { NextConfig } from "next";
import { imageConfig } from "./src/lib/supabase/image-hosts";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Uploaded photos are served from Supabase storage and gallery video thumbnails from YouTube;
  // next/image refuses unlisted hosts.
  images: imageConfig(process.env.NEXT_PUBLIC_SUPABASE_URL),
  partialPrefetching: true,
  // exceljs pulls in unzipper, whose S3 helper requires @aws-sdk/client-s3 only when it is called.
  // Bundling it makes the build look for that optional package, so load exceljs from node_modules.
  serverExternalPackages: ["exceljs"],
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
