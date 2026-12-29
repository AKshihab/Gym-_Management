import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AccountLink } from "./account-link";

const getSession = vi.fn();
const createBrowserClient = vi.fn();

vi.mock("@/lib/supabase/client", () => ({ createBrowserClient: () => createBrowserClient() }));

beforeEach(() => {
  getSession.mockReset();
  createBrowserClient.mockReset();
  createBrowserClient.mockImplementation(() => ({
    auth: {
      getSession,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  }));
});

it("shows Member login when nobody is signed in", async () => {
  getSession.mockResolvedValue({ data: { session: null } });
  render(<AccountLink />);
  await waitFor(() => expect(getSession).toHaveBeenCalled());
  expect(screen.getByRole("link", { name: "Member login" })).toHaveAttribute("href", "/portal/login");
});

it("shows My account linking to the portal when signed in", async () => {
  getSession.mockResolvedValue({ data: { session: { user: { id: "u1" } } } });
  render(<AccountLink />);
  expect(await screen.findByRole("link", { name: "My account" })).toHaveAttribute("href", "/portal");
  expect(screen.queryByRole("link", { name: "Member login" })).toBeNull();
});

it("stays on Member login if the session check fails", async () => {
  createBrowserClient.mockImplementation(() => {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  });
  render(<AccountLink />);
  await waitFor(() => expect(createBrowserClient).toHaveBeenCalled());
  expect(screen.getByRole("link", { name: "Member login" })).toHaveAttribute("href", "/portal/login");
});
