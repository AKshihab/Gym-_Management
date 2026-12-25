import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO, newMember, signedIn } from "./helpers";

let admin: SupabaseClient;
let target: { id: string; member_code: string };
const tag = String(Date.now()).slice(-6);

const find = async (term: string) => {
  const { data, error } = await admin.from("member_overview").select("id").ilike("search_key", `%${term}%`);
  expect(error).toBeNull();
  return (data ?? []).map((r) => r.id);
};

beforeAll(async () => {
  admin = await signedIn(DEMO.admin.email, DEMO.admin.password);
  target = await newMember({ full_name: `Zq_ Searchtest${tag}`, email: `Zq.Mail${tag}@Example.com`, phone: `0199${tag}0` });
});

describe("member_overview.search_key", () => {
  it("matches a name typed without its space and underscore", async () => {
    expect(await find(`zqsearchtest${tag}`)).toContain(target.id);
  });

  it("matches part of the email, phone and member ID", async () => {
    expect(await find(`zqmail${tag}`)).toContain(target.id);
    expect(await find(`199${tag}`)).toContain(target.id);
    expect(await find(target.member_code.replace("-", "").toLowerCase())).toContain(target.id);
  });

  it("can be combined with an exact member ID in one or() filter", async () => {
    const { data, error } = await admin.from("member_overview").select("id").or(`search_key.ilike.%nomatchzz%,member_code.eq.${target.member_code}`);
    expect(error).toBeNull();
    expect((data ?? []).map((r) => r.id)).toEqual([target.id]);
  });

  it("does not match across two fields", async () => {
    // end of the name followed by the start of the email
    expect(await find(`${tag}zqmail`)).not.toContain(target.id);
  });

  it("a member cannot use it to see other members", async () => {
    const member = await signedIn(DEMO.member.email, DEMO.member.password);
    const { data } = await member.from("member_overview").select("id").ilike("search_key", `%zqsearchtest${tag}%`);
    expect(data).toEqual([]);
  });

  it("a member can still change their own phone", async () => {
    const member = await signedIn(DEMO.member.email, DEMO.member.password);
    const { error } = await member.from("members").update({ phone: "01822222222" }).eq("member_code", "NFG-0001");
    expect(error).toBeNull();
  });
});
