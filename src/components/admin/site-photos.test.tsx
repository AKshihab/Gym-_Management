import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SITE_SLOTS } from "@/content/site-slots";
import { HeroVideoPanel, SitePhotoCard } from "./site-photos";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const slot = SITE_SLOTS.find((s) => s.key === "trainers_band")!;
const ok = async () => ({ ok: true as const, message: "" });

describe("SitePhotoCard", () => {
  it("offers 'Use original photo' only for a replaced spot", () => {
    const { rerender } = render(<SitePhotoCard slot={slot} current={{ src: "/a.jpg", alt: "a", replaced: false }} save={ok} reset={ok} />);
    expect(screen.queryByRole("button", { name: "Use original photo" })).toBeNull();
    rerender(<SitePhotoCard slot={slot} current={{ src: "https://x/b.jpg", alt: "b", replaced: true }} save={ok} reset={ok} />);
    expect(screen.getByRole("button", { name: "Use original photo" })).toBeInTheDocument();
  });

  it("previews the picked photo before upload", async () => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    render(<SitePhotoCard slot={slot} current={{ src: "/a.jpg", alt: "a", replaced: false }} save={ok} reset={ok} />);
    fireEvent.change(screen.getByLabelText("New photo"), { target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] } });
    expect(await screen.findByRole("img")).toHaveAttribute("src", "blob:preview");
  });
});

describe("HeroVideoPanel", () => {
  it("refuses a .mov without calling the server", async () => {
    const start = vi.fn();
    render(<HeroVideoPanel videoUrl={null} start={start} save={ok} remove={ok} />);
    fireEvent.change(screen.getByLabelText("Video file"), { target: { files: [new File(["x"], "v.mov", { type: "video/quicktime" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload video" }));
    expect(await screen.findByText("Upload an MP4 or WebM video.")).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
  });

  it("uploads the file sitting in the input even when no change event was seen", async () => {
    const start = vi.fn(async () => ({ ok: false as const, error: "stop here" }));
    render(<HeroVideoPanel videoUrl={null} start={start} save={ok} remove={ok} />);
    const input = screen.getByLabelText("Video file");
    Object.defineProperty(input, "files", { value: [new File(["x"], "v.mp4", { type: "video/mp4" })] });
    fireEvent.click(screen.getByRole("button", { name: "Upload video" }));
    expect(await screen.findByText("stop here")).toBeInTheDocument();
    expect(start).toHaveBeenCalledWith({ type: "video/mp4", size: 1 });
  });
});
