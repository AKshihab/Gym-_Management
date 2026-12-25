import { describe, expect, it } from "vitest";
import { supabaseImages } from "./image-hosts";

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
