import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useActionState } from "react";
import { describe, expect, it } from "vitest";
import { keepValues } from "./keep-values";

type R = { ok: boolean; error?: string };

function Probe({ action }: { action: (p: R, f: FormData) => Promise<R> }) {
  const [state, formAction] = useActionState(action, { ok: true });
  return (
    <form action={formAction} {...keepValues(formAction)}>
      <input aria-label="Summary" name="summary" />
      <input aria-label="Public" name="is_public" type="checkbox" />
      <button type="submit">Save</button>
      {state.error ? <p role="alert">{state.error}</p> : null}
    </form>
  );
}

describe("keepValues", () => {
  it("keeps what the person typed when the action returns an error", async () => {
    const seen: FormData[] = [];
    render(<Probe action={async (_p, f) => { seen.push(f); return { ok: false, error: "Write a one-line summary." }; }} />);
    fireEvent.change(screen.getByLabelText("Summary"), { target: { value: "Heavy lifts" } });
    fireEvent.click(screen.getByLabelText("Public"));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save" })); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Write a one-line summary."));
    expect(seen[0]?.get("summary")).toBe("Heavy lifts");
    expect(screen.getByLabelText("Summary")).toHaveValue("Heavy lifts");
    expect(screen.getByLabelText("Public")).toBeChecked();
  });
});
