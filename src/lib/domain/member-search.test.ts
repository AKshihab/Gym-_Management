import { describe, expect, it } from "vitest";
import { memberSearchTerm } from "./member-search";

describe("memberSearchTerm", () => {
  it("drops spaces, underscores and case so 'Ak_ shihab' and 'akshihab' meet", () => {
    expect(memberSearchTerm("Ak_ Shihab")).toBe("akshihab");
    expect(memberSearchTerm("akshihab")).toBe("akshihab");
  });

  it("keeps letters and digits from emails, phones and member IDs", () => {
    expect(memberSearchTerm("Shihab64@Gmail.com")).toBe("shihab64gmailcom");
    expect(memberSearchTerm("+880 1892-066")).toBe("8801892066");
    expect(memberSearchTerm("NFG-0025")).toBe("nfg0025");
  });

  it("removes LIKE wildcards so they cannot widen the search", () => {
    expect(memberSearchTerm("50%_off*")).toBe("50off");
    expect(memberSearchTerm("\\a")).toBe("a");
  });

  it("keeps Bangla letters", () => {
    expect(memberSearchTerm("রহিম উদ্দিন")).toBe("রহিমউদ্দিন");
  });

  it("returns an empty string for punctuation only", () => {
    expect(memberSearchTerm(" _-. ")).toBe("");
  });
});
