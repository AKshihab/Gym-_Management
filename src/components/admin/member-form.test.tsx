import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemberForm, type MemberFormValues } from "./member-form";

const noop = async () => ({ ok: true as const });
const blank: MemberFormValues = {
  full_name: "", phone: "", email: null, gender: "", age: null, address: null, joining_date: "2026-12-25",
  monthly_fee: 0, emergency_contact_name: null, emergency_contact_phone: null, status: "active", notes: null, trainer_id: null,
};

describe("MemberForm portal password", () => {
  it("shows a portal password field on the Add member form only", () => {
    render(<MemberForm withLogin action={noop} plans={[]} trainers={[]} cancelHref="/admin/members" submitLabel="Add member" values={blank} />);
    const input = screen.getByLabelText("Portal password");
    // Visible, like the Create login dialog: without email set up the admin must read it out to the member.
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("name", "portal_password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByText("Fill it to create a portal login and email it to the member. Leave empty to skip.")).toBeInTheDocument();
  });

  it("has no password field when editing", () => {
    render(<MemberForm action={noop} trainers={[]} cancelHref="/x" submitLabel="Save" values={blank} />);
    expect(screen.queryByLabelText("Portal password")).toBeNull();
  });
});
