import { describe, expect, it } from "vitest";
import { loginEmail } from "./login-email";

const d = { fullName: "Rahim <b>&</b>", memberCode: "NFG-0042", email: "rahim@mail.com", password: "Secret#123", loginUrl: "http://localhost:3000/portal/login" };

describe("loginEmail", () => {
  it("puts the login details in the text", () => {
    const m = loginEmail(d);
    expect(m.subject).toBe("Your Natural Fitness member login");
    for (const s of ["NFG-0042", "rahim@mail.com", "Secret#123", "http://localhost:3000/portal/login", "Please change your password from Profile after you sign in."]) {
      expect(m.text).toContain(s);
    }
  });

  it("escapes the name in the html", () => {
    const { html } = loginEmail(d);
    expect(html).toContain("Rahim &lt;b&gt;&amp;&lt;/b&gt;");
    expect(html).not.toContain("<b>&</b>");
    expect(html).toContain('<a href="http://localhost:3000/portal/login">');
  });
});
