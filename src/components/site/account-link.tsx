"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

/**
 * "Member login" for visitors, "My account" for anyone signed in.
 *
 * Checked in the browser so the public pages stay prerendered. getSession only
 * reads the cookie, which is enough for a label: /portal checks the login on the
 * server, and sends staff on to /admin.
 */
export function AccountLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let live = true;
    let unsubscribe = () => {};
    try {
      const { auth } = createBrowserClient();
      auth
        .getSession()
        .then(({ data }) => live && setSignedIn(Boolean(data.session)))
        .catch(() => {});
      const { data } = auth.onAuthStateChange((_event, session) => live && setSignedIn(Boolean(session)));
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      // No Supabase settings in this browser build: keep the sign-in link.
    }
    return () => {
      live = false;
      unsubscribe();
    };
  }, []);

  return signedIn ? (
    <Link href="/portal" onClick={onClick} className={className}>
      My account
    </Link>
  ) : (
    <Link href="/portal/login" onClick={onClick} className={className}>
      Member login
    </Link>
  );
}
