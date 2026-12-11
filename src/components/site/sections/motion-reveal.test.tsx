import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FACILITIES } from "@/content/site";
import { AboutSplit } from "./about-split";
import { FacilitiesMosaic } from "./facilities-mosaic";
import { SectionTitle } from "./section";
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
    const { container } = render(<AboutSplit body="b" philosophy="p" />);
    const wipes = container.querySelectorAll(".reveal-wipe");
    expect(wipes).toHaveLength(1);
    expect(wipes[0].querySelector("img")).not.toBeNull();
  });

  it("the why-us photo wipes open", () => {
    const { container } = render(<WhyUs />);
    expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(1);
  });

  it("every facilities tile wipes open", () => {
    const { container } = render(<FacilitiesMosaic />);
    expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(FACILITIES.length);
  });
});
