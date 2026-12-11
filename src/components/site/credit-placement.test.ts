// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../../..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe("developer credit placement", () => {
  it("writes the name only in src/lib/site.ts", () => {
    const files = walk(path.join(ROOT, "src"))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f))
      .filter((f) => readFileSync(f, "utf8").includes("SafeTechiT"))
      .map((f) => path.relative(ROOT, f).replaceAll("\\", "/"));
    expect(files).toEqual(["src/lib/site.ts"]);
  });
});
