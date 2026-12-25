import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { images } from "@/content/images";
import { FACILITIES, WHY_US } from "@/content/site";
import { AboutSplit } from "./about-split";
import { FacilityCards } from "./facility-cards";
import { FacilitiesMosaic } from "./facilities-mosaic";
import { SectionTitle } from "./section";
import { WhyCards } from "./why-cards";
import { WhyUs } from "./why-us";

describe("scroll reveal wiring", () => {
  it("a section title is a mask whose first child span carries the text", () => {
    render(
      <SectionTitle id="t" className="sr-only">
        Programs
      </SectionTitle>,
    );
    const h2 = screen.getByRole("heading", { level: 2, name: "Programs" });
    expect(h2).toHaveClass("reveal-rise", "sr-only");
    expect(h2).toHaveAttribute("id", "t");
    const first = h2.firstElementChild!;
    expect(first.tagName).toBe("SPAN");
    expect(first).toHaveTextContent("Programs");
  });

  it("the about photo wipes open", () => {
    const { container } = render(<AboutSplit body="b" philosophy="p" photo={images.about[0]} />);
    const wipes = container.querySelectorAll(".reveal-wipe");
    expect(wipes).toHaveLength(1);
    expect(wipes[0].querySelector("img")).not.toBeNull();
  });

  it("the why-us photo wipes open", () => {
    const { container } = render(<WhyUs photo={images.whyUs} />);
    expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(1);
  });

  it("every facilities tile wipes open", () => {
    const { container } = render(<FacilitiesMosaic photos={images.facilities} />);
    expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(FACILITIES.length);
  });

  it("home shows three numbered facility cards and a way to the rest", () => {
    const { container } = render(<FacilityCards photos={images.facilities} />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Strength Training", "Cardio Zone", "Free Weights"]);
    expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "See every area" })).toHaveAttribute("href", "/facilities");
  });

  it("shows the photo the page hands to the facility cards", () => {
    const photos = { ...images.facilities, cardio: { ...images.facilities.cardio, src: "/x.jpg", alt: "Our new cardio row" } };
    render(<FacilityCards photos={photos} />);
    expect(screen.getByAltText("Our new cardio row")).toBeInTheDocument();
  });

  it("why-us fills its grid with every reason", () => {
    render(<WhyCards />);
    expect(screen.getByRole("heading", { level: 2, name: "Consistency is your superpower." })).toHaveAttribute("id", "why-title");
    for (const r of WHY_US) expect(screen.getByText(r.title)).toBeInTheDocument();
  });
});
