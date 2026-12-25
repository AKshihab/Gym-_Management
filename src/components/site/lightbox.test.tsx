import { render, screen } from "@testing-library/react";
import { beforeAll, expect, it } from "vitest";
import { youtubeEmbed } from "@/lib/youtube";
import { Lightbox } from "./lightbox";

const ID = "dQw4w9WgXcQ";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

it("plays a gallery video in the viewer instead of showing its thumbnail", () => {
  render(<Lightbox photos={[{ src: "/t.jpg", alt: "Squat day", youtubeId: ID }]} index={0} onIndex={() => {}} onClose={() => {}} />);
  expect(screen.getByTitle("Squat day")).toHaveAttribute("src", youtubeEmbed(ID));
  expect(screen.queryByAltText("Squat day")).toBeNull();
});

it("still shows a photo as a photo", () => {
  render(<Lightbox photos={[{ src: "/p.jpg", alt: "Bench press" }]} index={0} onIndex={() => {}} onClose={() => {}} />);
  expect(screen.getByAltText("Bench press")).toBeInTheDocument();
  expect(screen.queryByTitle("Bench press")).toBeNull();
});
