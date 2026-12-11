import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { images } from "@/content/images";
import { PageHeader } from "./page-header";
import { Hero } from "./sections/hero";

describe("load motion wiring", () => {
  it("the hero photo carries the settle animation", () => {
    render(<Hero subtext="x" />);
    expect(screen.getByAltText(images.hero.alt)).toHaveClass("hero-settle");
  });

  it("an inner page title rises out of its mask and keeps its text", () => {
    render(<PageHeader title="About us" intro="Intro text" image={images.hero} />);
    const h1 = screen.getByRole("heading", { level: 1, name: "About us" });
    const inner = h1.querySelector(".rise-line > span");
    expect(inner).toHaveTextContent("About us");
    expect(screen.getByText("Intro text")).toHaveClass("fade-in-late");
  });
});
