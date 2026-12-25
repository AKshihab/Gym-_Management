import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { loginEmail, type LoginEmailData } from "./login-email";

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  auth?: { user: string; pass: string };
  from: string;
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
};

/** SMTP settings from the environment, or null when email isn't set up (SMTP_HOST and MAIL_FROM are required). */
export function smtpConfig(env: Record<string, string | undefined>): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  const from = env.MAIL_FROM?.trim();
  if (!host || !from) return null;
  const port = Number(env.SMTP_PORT) || 587;
  // Short timeouts: the admin waits on this after the member is saved (nodemailer's defaults are minutes).
  const config: SmtpConfig = { host, port, secure: port === 465, from, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 };
  if (env.SMTP_USER && env.SMTP_PASS) config.auth = { user: env.SMTP_USER, pass: env.SMTP_PASS };
  return config;
}

export type SendResult = { sent: true } | { sent: false; reason: "not-configured" | "failed" };

/** Emails a member their new portal login. Never throws: the login already exists either way. */
export async function sendLoginEmail(d: LoginEmailData, transport?: Transporter): Promise<SendResult> {
  const config = smtpConfig(process.env);
  if (!config) return { sent: false, reason: "not-configured" };
  const { from, ...smtp } = config;
  const message = loginEmail(d);
  try {
    await (transport ?? nodemailer.createTransport(smtp)).sendMail({ from, to: d.email, ...message });
    return { sent: true };
  } catch (error) {
    // Only the reason: the message itself holds the password.
    console.error("Login email not sent:", error instanceof Error ? error.message : "unknown error");
    return { sent: false, reason: "failed" };
  }
}
