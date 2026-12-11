import { execSync } from "node:child_process";

type Status = { API_URL?: string; ANON_KEY?: string; SERVICE_ROLE_KEY?: string };

export default function setup() {
  let status: Status;
  try {
    const out = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    status = JSON.parse(out.slice(out.indexOf("{")));
  } catch {
    throw new Error("Local Supabase is not running. Run npx supabase start.");
  }
  if (!status.API_URL || !status.ANON_KEY || !status.SERVICE_ROLE_KEY) {
    throw new Error("Local Supabase is not running. Run npx supabase start.");
  }
  process.env.SUPABASE_TEST_URL = status.API_URL;
  process.env.SUPABASE_TEST_ANON_KEY = status.ANON_KEY;
  process.env.SUPABASE_TEST_SERVICE_KEY = status.SERVICE_ROLE_KEY;
}
