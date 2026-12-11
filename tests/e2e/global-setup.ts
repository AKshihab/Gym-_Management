import { execSync } from "node:child_process";

type Status = { API_URL?: string; ANON_KEY?: string; SERVICE_ROLE_KEY?: string };

/** Resets the LOCAL Supabase database (never a linked project) and hands its keys to the helpers. */
export default function globalSetup() {
  let status: Status;
  try {
    const out = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    status = JSON.parse(out.slice(out.indexOf("{")));
  } catch {
    throw new Error("Local Supabase is not running. Run npx supabase start.");
  }
  if (!status.API_URL?.includes("127.0.0.1") && !status.API_URL?.includes("localhost")) {
    throw new Error(`Refusing to reset a non-local database (${status.API_URL}).`);
  }
  if (!process.env.E2E_SKIP_RESET) execSync("npx supabase db reset", { stdio: "inherit" });
  process.env.SUPABASE_TEST_URL = status.API_URL;
  process.env.SUPABASE_TEST_SERVICE_KEY = status.SERVICE_ROLE_KEY;
}
