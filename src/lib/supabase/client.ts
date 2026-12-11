import { createBrowserClient as createSsrBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import type { Database } from "./database.types";

export function createBrowserClient() {
  return createSsrBrowserClient<Database>(supabaseUrl(), supabaseAnonKey());
}
