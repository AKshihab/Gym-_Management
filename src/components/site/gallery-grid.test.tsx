import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { GalleryGrid } from "./gallery-grid";

it("labels a video tile as something to play", () => {
  render(
    <GalleryGrid
      photos={[
        { id: "1", image_url: "/a.jpg", caption: "Squat day", category: "training", youtube_id: "dQw4w9WgXcQ" },
        { id: "2", image_url: "/b.jpg", caption: "Racks", category: "equipment", youtube_id: null },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: "Play video: Squat day" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Open photo: Racks" })).toBeInTheDocument();
});
