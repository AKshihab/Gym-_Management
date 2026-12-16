import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PublicPlan } from "@/lib/data/public";
import { PlansTable } from "./plans-table";

const plan = (over: Partial<PublicPlan>): PublicPlan => ({
  id: "p1",
  name: "1 Month",
  duration_months: 1,
  price: 1500,
  price_confirmed: false,
  benefits: ["Full gym access"],
  description: null,
  is_featured: false,
  ...over,
});

describe("PlansTable", () => {
  it("marks unconfirmed prices as samples", () => {
    render(<PlansTable plans={[plan({})]} />);
    expect(screen.getAllByText("৳1,500").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sample price").length).toBeGreaterThan(0);
  });
  it("does not mark confirmed prices", () => {
    render(<PlansTable plans={[plan({ price_confirmed: true })]} />);
    expect(screen.queryByText("Sample price")).toBeNull();
  });
  it("labels the featured plan", () => {
    render(<PlansTable plans={[plan({ is_featured: true })]} />);
    expect(screen.getAllByText("Recommended").length).toBeGreaterThan(0);
  });
  it("links Join Now to the contact form with the plan", () => {
    render(<PlansTable plans={[plan({ id: "abc" })]} />);
    expect(screen.getAllByRole("link", { name: /join now/i })[0]).toHaveAttribute("href", "/contact?plan=abc");
  });
  it("says what will appear when empty", () => {
    render(<PlansTable plans={[]} />);
    expect(screen.getByText("Membership plans will be listed here soon.")).toBeInTheDocument();
  });
  it("marks the featured plan with a red border, not a red card", () => {
    render(<PlansTable plans={[plan({ is_featured: true })]} />);
    const card = screen.getByRole("listitem", { name: "1 Month plan" });
    expect(card).toHaveClass("border-red");
    expect(card).not.toHaveClass("bg-red");
  });
  it("recommends nothing when no plan is featured", () => {
    render(<PlansTable plans={[plan({ id: "a" }), plan({ id: "b" }), plan({ id: "c" })]} />);
    expect(screen.queryByText("Recommended")).toBeNull();
    expect(screen.getAllByRole("link", { name: /join now/i })).toHaveLength(3);
  });
  it("centres one or two plans instead of leaving empty columns", () => {
    const { rerender } = render(<PlansTable plans={[plan({})]} />);
    const grid = () => screen.getAllByRole("list")[0];
    expect(grid()).toHaveClass("mx-auto");
    expect(grid().className).not.toMatch(/grid-cols/);
    rerender(<PlansTable plans={[plan({ id: "a" }), plan({ id: "b" })]} />);
    expect(grid()).toHaveClass("mx-auto", "sm:grid-cols-2");
    expect(grid().className).not.toMatch(/lg:grid-cols/);
  });
});
