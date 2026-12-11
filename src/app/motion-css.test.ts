import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");
const GATE = "@media (prefers-reduced-motion: no-preference)";

describe("motion CSS stays progressive", () => {
  it("every scroll-driven rule sits inside the reduced-motion and support gates", () => {
    const gate = css.indexOf(GATE);
    const supports = css.indexOf("@supports (animation-timeline: view())");
    expect(gate).toBeGreaterThan(-1);
    expect(supports).toBeGreaterThan(gate);
    const uses = [...css.matchAll(/animation-timeline:\s*view\(\)/g)].map((m) => m.index!);
    expect(uses.length).toBeGreaterThanOrEqual(2);
    for (const i of uses) expect(i).toBeGreaterThan(supports);
  });

  it("outside the gate, reveal classes never hide, move or clip", () => {
    const before = css.slice(0, css.indexOf(GATE));
    const rules = [...before.matchAll(/\.reveal-[a-z]+[^{]*\{([^}]*)\}/g)].map((m) => m[1]);
    for (const body of rules) expect(body).not.toMatch(/transform|translate|clip-path|opacity|animation/);
  });

  it("dialog transitions sit inside the reduced-motion gate", () => {
    const gate = css.indexOf(GATE);
    const uses = [...css.matchAll(/\.dialog-(slide|fade)/g)].map((m) => m.index!);
    expect(uses.length).toBeGreaterThanOrEqual(2);
    for (const i of uses) expect(i).toBeGreaterThan(gate);
  });

  it("dialog exit transitions only run where the browser supports overlay", () => {
    // Without `overlay`, a closing dialog leaves the top layer at once and renders in-flow mid-transition.
    const supports = css.indexOf("@supports (overlay: auto)");
    expect(supports).toBeGreaterThan(-1);
    const discrete = [...css.matchAll(/allow-discrete/g)].map((m) => m.index!);
    expect(discrete.length).toBeGreaterThan(0);
    for (const i of discrete) expect(i).toBeGreaterThan(supports);
    for (const base of [/\.dialog-slide\s*\{/, /\.dialog-fade\s*\{/]) {
      const at = css.search(base);
      expect(at).toBeGreaterThan(supports);
    }
  });
});
