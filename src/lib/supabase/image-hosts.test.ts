import { describe, expect, it } from "vitest";
import { imageConfig, supabaseImages } from "./image-hosts";

describe("supabaseImages", () => {
  it("allows only the public storage folder of the live project", () => {
    expect(supabaseImages("https://abcd.supabase.co")).toEqual({
      remotePatterns: [{ protocol: "https", hostname: "abcd.supabase.co", port: "", pathname: "/storage/v1/object/public/**" }],
      dangerouslyAllowLocalIP: false,
    });
  });

  it("allows the local Supabase, port included, and its loopback address", () => {
    expect(supabaseImages("http://127.0.0.1:54321")).toEqual({
      remotePatterns: [{ protocol: "http", hostname: "127.0.0.1", port: "54321", pathname: "/storage/v1/object/public/**" }],
      dangerouslyAllowLocalIP: true,
    });
    expect(supabaseImages("http://localhost:54321").dangerouslyAllowLocalIP).toBe(true);
  });

  it("allows nothing when the address is missing or broken", () => {
    expect(supabaseImages(undefined)).toEqual({ remotePatterns: [], dangerouslyAllowLocalIP: false });
    expect(supabaseImages("not a url")).toEqual({ remotePatterns: [], dangerouslyAllowLocalIP: false });
  });
});

describe("imageConfig", () => {
  it("lets next/image load YouTube thumbnails, even without a Supabase URL", () => {
    for (const url of ["https://abc.supabase.co", undefined]) {
      expect(imageConfig(url).remotePatterns).toContainEqual({ protocol: "https", hostname: "i.ytimg.com", port: "", pathname: "/vi/**" });
    }
  });

  it("keeps the Supabase storage pattern and the loopback switch", () => {
    const local = imageConfig("http://127.0.0.1:54321");
    expect(local.remotePatterns).toContainEqual(supabaseImages("http://127.0.0.1:54321").remotePatterns[0]);
    expect(local.dangerouslyAllowLocalIP).toBe(true);
  });
});
