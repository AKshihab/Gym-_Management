import { afterEach, describe, expect, it, vi } from "vitest";
import nodemailer, { type Transporter } from "nodemailer";

vi.mock("server-only", () => ({}));

import { sendLoginEmail, smtpConfig } from "./send";

const d = { fullName: "Rahim", memberCode: "NFG-0042", email: "rahim@mail.com", password: "Secret#123", loginUrl: "http://localhost:3000/portal/login" };

afterEach(() => vi.unstubAllEnvs());

describe("smtpConfig", () => {
  it("is not configured without SMTP_HOST or MAIL_FROM", () => {
    expect(smtpConfig({ MAIL_FROM: "gym@x.com" })).toBeNull();
    expect(smtpConfig({ SMTP_HOST: "smtp.x.com" })).toBeNull();
  });

  it("uses TLS on port 465 and auth only when both user and pass are set", () => {
    expect(smtpConfig({ SMTP_HOST: "h", SMTP_PORT: "465", SMTP_USER: "u", SMTP_PASS: "p", MAIL_FROM: "f" })).toMatchObject({ host: "h", port: 465, secure: true, auth: { user: "u", pass: "p" }, from: "f" });
    const plain = smtpConfig({ SMTP_HOST: "h", MAIL_FROM: "f" });
    expect(plain).toMatchObject({ host: "h", port: 587, secure: false, from: "f" });
    expect(plain).not.toHaveProperty("auth");
  });

  it("gives up within seconds, not minutes, on a dead mail server", () => {
    expect(smtpConfig({ SMTP_HOST: "h", MAIL_FROM: "f" })).toMatchObject({ connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
  });
});

describe("sendLoginEmail", () => {
  it("reports not-configured when SMTP is missing", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("MAIL_FROM", "");
    expect(await sendLoginEmail(d)).toEqual({ sent: false, reason: "not-configured" });
  });

  it("sends to the member through the given transport", async () => {
    vi.stubEnv("SMTP_HOST", "h");
    vi.stubEnv("MAIL_FROM", "Natural Fitness <gym@x.com>");
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const spy = vi.spyOn(transport, "sendMail");
    expect(await sendLoginEmail(d, transport)).toEqual({ sent: true });
    expect(spy.mock.calls[0][0]).toMatchObject({ to: "rahim@mail.com", from: "Natural Fitness <gym@x.com>", subject: "Your Natural Fitness member login" });
  });

  it("reports failed when sending throws, without logging the password", async () => {
    vi.stubEnv("SMTP_HOST", "h");
    vi.stubEnv("MAIL_FROM", "f");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const transport = { sendMail: vi.fn().mockRejectedValue(new Error("down")) } as unknown as Transporter;
    expect(await sendLoginEmail(d, transport)).toEqual({ sent: false, reason: "failed" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("Secret#123");
  });
});
