import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MemberIdLine } from "./member-id-line";

it("shows the member ID and blood group", () => {
  render(<MemberIdLine code="NFG-0001" bloodGroup="B+" />);
  expect(screen.getByText("NFG-0001", { exact: false })).toHaveTextContent("Member ID NFG-0001");
  expect(screen.getByText("Blood group", { exact: false })).toHaveTextContent("Blood group B+");
});

it("says Not set when the front desk has not added a blood group", () => {
  render(<MemberIdLine code="NFG-0002" bloodGroup={null} />);
  expect(screen.getByText("Blood group", { exact: false })).toHaveTextContent("Blood group Not set");
});
