import { describe, expect, it } from "vitest";
import { contactSettingsSchema, passwordChangeSchema, profileSchema, testimonialSchema } from "./schemas";

describe("contactSettingsSchema", () => {
  const base = { phone: "01711-223344", email: "", address: "Road 1, Dhaka", map_query: "", opening_hours: "6 AM to 10 PM", facebook_url: "", instagram_url: "", youtube_url: "", whatsapp_number: "" };

  it("accepts the basics and turns blanks into null", () => {
    const r = contactSettingsSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ phone: "01711-223344", facebook_url: null, whatsapp_number: null, email: "" });
  });

  it("wants web links to be https addresses", () => {
    const r = contactSettingsSchema.safeParse({ ...base, facebook_url: "javascript:alert(1)" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Use a full web address that starts with https://");
  });

  it("normalises the WhatsApp number", () => {
    expect(contactSettingsSchema.parse({ ...base, whatsapp_number: "+880 1711 223344" }).whatsapp_number).toBe("01711223344");
  });
});

describe("passwordChangeSchema", () => {
  it("needs eight characters", () => {
    const r = passwordChangeSchema.safeParse({ current_password: "x", new_password: "short", confirm_password: "short" });
    expect(r.error?.issues.find((i) => i.path[0] === "new_password")?.message).toBe("Use at least 8 characters.");
  });

  it("needs the two new passwords to match", () => {
    const r = passwordChangeSchema.safeParse({ current_password: "x", new_password: "long-enough-1", confirm_password: "long-enough-2" });
    expect(r.error?.issues.find((i) => i.path[0] === "confirm_password")?.message).toBe("The new passwords don't match.");
  });
});

describe("profileSchema and testimonialSchema", () => {
  it("normalises the phone and allows it blank", () => {
    expect(profileSchema.parse({ full_name: " Rafi ", phone: "8801711223344" })).toEqual({ full_name: "Rafi", phone: "01711223344" });
    expect(profileSchema.parse({ full_name: "Rafi", phone: "" }).phone).toBeNull();
  });

  it("needs a real quote", () => {
    expect(testimonialSchema.safeParse({ author_name: "A", quote: "ok", sort_order: "0" }).success).toBe(false);
    expect(testimonialSchema.parse({ author_name: "A", quote: "Great coaches.", sort_order: "2", is_published: "on" })).toMatchObject({ sort_order: 2, is_published: true, author_detail: null });
  });
});
