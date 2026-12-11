import { describe, expect, it } from "vitest";
import { fixtureSettings } from "../../tests/fixtures/settings";
import { buildGymJsonLd, toE164BD } from "./seo";

const real = { ...fixtureSettings, contact_is_sample: false, phone: "01711223344" };

describe("buildGymJsonLd", () => {
  it("describes the gym", () => {
    const ld = buildGymJsonLd(real, "https://gym.example");
    expect(ld["@type"]).toBe("ExerciseGym");
    expect(ld.name).toBe("Natural Fitness Gym");
  });
  it("leaves sample contact details out", () => {
    const ld = buildGymJsonLd({ ...real, contact_is_sample: true }, "https://gym.example");
    expect(ld).not.toHaveProperty("telephone");
    expect(ld).not.toHaveProperty("email");
    expect(ld).not.toHaveProperty("address");
  });
  it("uses the international phone format", () => {
    expect(buildGymJsonLd(real, "https://gym.example").telephone).toBe("+8801711223344");
  });
  it("lists only the social links that are set", () => {
    expect(buildGymJsonLd(real, "https://gym.example").sameAs).toEqual(["https://facebook.com/example"]);
  });
});

describe("toE164BD", () => {
  it("adds the Bangladesh country code", () => {
    expect(toE164BD("01711223344")).toBe("+8801711223344");
  });
});
