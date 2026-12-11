import { describe, expect, it } from "vitest";
import { photoSizeError, validateImageUpload } from "./uploads";

const file = (bytes: number[] | Uint8Array<ArrayBuffer>, name = "photo.png", type = "image/png") =>
  new File([bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)], name, { type });

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];

describe("validateImageUpload", () => {
  it("recognises a PNG by its bytes", async () => {
    expect(await validateImageUpload(file(PNG))).toEqual({ ok: true, ext: "png", contentType: "image/png" });
  });

  it("recognises JPEG and WebP", async () => {
    expect(await validateImageUpload(file([0xff, 0xd8, 0xff, 0xe0, 0, 0], "a.jpg", "image/jpeg"))).toMatchObject({ ok: true, ext: "jpg" });
    const webp = [...new TextEncoder().encode("RIFF"), 1, 2, 3, 4, ...new TextEncoder().encode("WEBP")];
    expect(await validateImageUpload(file(webp, "a.webp", "image/webp"))).toMatchObject({ ok: true, ext: "webp" });
  });

  it("rejects a text file that claims to be a JPEG", async () => {
    const text = new TextEncoder().encode("hello, this is not an image");
    expect(await validateImageUpload(file(text, "photo.jpg", "image/jpeg"))).toEqual({ ok: false, error: "Upload a JPG, PNG or WebP image." });
  });

  it("rejects files over 5 MB", async () => {
    const big = new Uint8Array(6 * 1024 * 1024);
    big.set(PNG);
    expect(await validateImageUpload(file(big))).toEqual({ ok: false, error: "Photos must be 5 MB or smaller." });
  });

  it("asks for a file when none was chosen", async () => {
    expect(await validateImageUpload(file([], "", "application/octet-stream"))).toEqual({ ok: false, error: "Choose a photo to upload." });
  });
});

describe("photoSizeError", () => {
  it("passes a 3 MB photo and no file at all", () => {
    expect(photoSizeError(new File([new Uint8Array(3 * 1024 * 1024)], "a.jpg"))).toBeNull();
    expect(photoSizeError(undefined)).toBeNull();
  });
  it("names the limit for a file over 5 MB", () => {
    expect(photoSizeError(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.jpg"))).toBe("Photos must be 5 MB or smaller.");
  });
});
