import type { RemotePattern } from "next/dist/shared/lib/image-config";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * next/image settings that let uploaded photos (programs, gallery, trainers) load from this
 * project's public storage and nowhere else. Next 16 refuses local IPs, so they are allowed
 * only when Supabase itself runs on this machine, which is never the case in production.
 */
export function supabaseImages(supabaseUrl: string | undefined): {
  remotePatterns: RemotePattern[];
  dangerouslyAllowLocalIP: boolean;
} {
  let url: URL;
  try {
    url = new URL(supabaseUrl ?? "");
  } catch {
    return { remotePatterns: [], dangerouslyAllowLocalIP: false };
  }
  return {
    remotePatterns: [
      {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/storage/v1/object/public/**",
      },
    ],
    dangerouslyAllowLocalIP: LOOPBACK.has(url.hostname),
  };
}

/** Gallery videos show their YouTube thumbnail. */
const YOUTUBE_THUMBS: RemotePattern = { protocol: "https", hostname: "i.ytimg.com", port: "", pathname: "/vi/**" };

/** next.config image settings: the Supabase storage folder plus YouTube thumbnails. */
export function imageConfig(supabaseUrl: string | undefined): { remotePatterns: RemotePattern[]; dangerouslyAllowLocalIP: boolean } {
  const supabase = supabaseImages(supabaseUrl);
  return { ...supabase, remotePatterns: [...supabase.remotePatterns, YOUTUBE_THUMBS] };
}
