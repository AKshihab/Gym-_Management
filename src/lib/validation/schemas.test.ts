import { describe, expect, it } from "vitest";
import {
  contactSchema,
  expenseSchema,
  fieldErrors,
  incomeSchema,
  memberSchema,
  normalizePhone,
  parseNewMemberLogin,
  paymentSchema,
  planSchema,
} from "./schemas";

const validMember = {
  full_name: "Rahim Uddin",
  phone: "01711223344",
  gender: "male",
  age: "27",
  joining_date: "2026-03-01",
  monthly_fee: "1500",
  status: "active",
};

describe("normalizePhone", () => {
  it("strips the country code, spaces and dashes", () => {
    expect(normalizePhone("+880 1711-223344")).toBe("01711223344");
    expect(normalizePhone("8801711223344")).toBe("01711223344");
  });
});

describe("memberSchema", () => {
  it("accepts a complete member and coerces numbers", () => {
    const r = memberSchema.safeParse(validMember);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.age).toBe(27);
      expect(r.data.monthly_fee).toBe(1500);
    }
  });

  it("requires a full name", () => {
    const r = memberSchema.safeParse({ ...validMember, full_name: "  " });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).full_name).toBe("Enter the member's full name.");
  });

  it("rejects a phone that is not a Bangladeshi mobile number", () => {
    const r = memberSchema.safeParse({ ...validMember, phone: "12345" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).phone).toBe("Use an 11-digit mobile number, like 01711223344.");
  });

  it("normalises a phone written with +880", () => {
    const r = memberSchema.safeParse({ ...validMember, phone: "+8801711223344" });
    expect(r.success && r.data.phone).toBe("01711223344");
  });

  it("treats empty optional fields as missing", () => {
    const r = memberSchema.safeParse({ ...validMember, age: "", emergency_contact_phone: "", address: "" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.age).toBeNull();
      expect(r.data.emergency_contact_phone).toBeNull();
      expect(r.data.address).toBeNull();
    }
  });

  it("rejects a negative monthly fee", () => {
    const r = memberSchema.safeParse({ ...validMember, monthly_fee: "-5" });
    expect(r.success).toBe(false);
  });
});

describe("planSchema", () => {
  const plan = { name: "3 Months", duration_months: "3", price: "4000", benefits: "Full gym access\n\nLocker\n" };

  it("splits benefits into lines and drops blanks", () => {
    const r = planSchema.safeParse(plan);
    expect(r.success && r.data.benefits).toEqual(["Full gym access", "Locker"]);
  });

  it("only allows 1, 3, 6 or 12 months", () => {
    expect(planSchema.safeParse({ ...plan, duration_months: "2" }).success).toBe(false);
  });

  it("rejects a negative price", () => {
    expect(planSchema.safeParse({ ...plan, price: "-1" }).success).toBe(false);
  });
});

describe("paymentSchema", () => {
  const payment = {
    charge_id: "8f8b7a52-6a8a-4c39-9a51-3f1f0c4f1a11",
    amount: "1000",
    method: "bkash",
    paid_on: "2026-03-02",
  };

  it("accepts the four payment methods", () => {
    for (const method of ["cash", "bkash", "nagad", "bank_transfer"]) {
      expect(paymentSchema.safeParse({ ...payment, method }).success).toBe(true);
    }
  });

  it("rejects other methods", () => {
    expect(paymentSchema.safeParse({ ...payment, method: "card" }).success).toBe(false);
  });

  it("rejects zero", () => {
    expect(paymentSchema.safeParse({ ...payment, amount: "0" }).success).toBe(false);
  });
});

describe("incomeSchema", () => {
  it("accepts other income categories", () => {
    expect(incomeSchema.safeParse({ amount: "300", category: "supplements", received_on: "2026-03-04" }).success).toBe(true);
  });

  it("refuses membership and joining money, which is recorded as payments", () => {
    expect(incomeSchema.safeParse({ amount: "300", category: "membership", received_on: "2026-03-04" }).success).toBe(false);
    expect(incomeSchema.safeParse({ amount: "300", category: "joining", received_on: "2026-03-04" }).success).toBe(false);
  });
});

describe("expenseSchema", () => {
  it("accepts the spec's expense categories", () => {
    for (const category of ["equipment", "electricity", "rent", "staff_salary", "maintenance", "other"]) {
      expect(expenseSchema.safeParse({ amount: "100", category, spent_on: "2026-03-04" }).success).toBe(true);
    }
  });
});

describe("contactSchema", () => {
  it("needs a phone or an email to reply to", () => {
    const r = contactSchema.safeParse({ name: "Karim", message: "Do you have a women's slot?" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).phone).toBe("Leave a phone number or an email so we can reply.");
  });

  it("accepts a message with an email only", () => {
    expect(
      contactSchema.safeParse({ name: "Karim", email: "karim@example.com", message: "Do you have a women's slot?" }).success,
    ).toBe(true);
  });
});

describe("parseNewMemberLogin", () => {
  it("returns no login when the password is empty", () => {
    expect(parseNewMemberLogin({ email: "a@b.com", password: "" })).toEqual({ ok: true, login: null });
    expect(parseNewMemberLogin({ email: null, password: null })).toEqual({ ok: true, login: null });
  });

  it("needs an email when a password is given", () => {
    expect(parseNewMemberLogin({ email: "", password: "Secret#123" })).toEqual({ ok: false, fieldErrors: { email: "Add an email to create a login." } });
  });

  it("keeps the password rule of 8 to 72 characters", () => {
    expect(parseNewMemberLogin({ email: "a@b.com", password: "short" })).toEqual({ ok: false, fieldErrors: { password: "Use at least 8 characters." } });
    expect(parseNewMemberLogin({ email: "a@b.com", password: "x".repeat(73) })).toEqual({ ok: false, fieldErrors: { password: "Keep it under 72 characters." } });
  });

  it("lower-cases the email", () => {
    expect(parseNewMemberLogin({ email: " Rahim@Mail.COM ", password: "Secret#123" })).toEqual({ ok: true, login: { email: "rahim@mail.com", password: "Secret#123" } });
  });
});

describe("memberSchema blood group", () => {
  it("keeps a chosen blood group", () => {
    const r = memberSchema.safeParse({ ...validMember, blood_group: "O+" });
    expect(r.success && r.data.blood_group).toBe("O+");
  });

  it("treats an empty or missing blood group as not known", () => {
    const empty = memberSchema.safeParse({ ...validMember, blood_group: "" });
    expect(empty.success && empty.data.blood_group).toBeNull();
    const missing = memberSchema.safeParse(validMember);
    expect(missing.success && missing.data.blood_group).toBeNull();
  });

  it("rejects anything outside the eight groups", () => {
    for (const bad of ["Z+", "ab+"]) {
      const r = memberSchema.safeParse({ ...validMember, blood_group: bad });
      expect(r.success).toBe(false);
      if (!r.success) expect(fieldErrors(r.error).blood_group).toBe("Choose a blood group.");
    }
  });
});
