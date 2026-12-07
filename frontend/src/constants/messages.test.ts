import { describe, expect, it } from "vitest";
import { messages } from "./messages";

const BANNED = [
  ["Cancer", "detected"],
  ["Diagnosis:", "Glioma"],
  ["Patient is", "healthy"],
  ["prob", "ability"],
].map((parts) => parts.join(" ").toLowerCase());

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "function")
    out.push(String((value as (...a: never[]) => unknown)(...([1, "x"] as never[]))));
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}

describe("messages", () => {
  it("never uses forbidden clinical wording", () => {
    const all = collectStrings(messages).join("\n").toLowerCase();
    for (const phrase of BANNED) expect(all).not.toContain(phrase);
  });

  it("keeps the required fixed texts", () => {
    expect(messages.app.disclaimer).toBe(
      "Decision support tool only. Not a substitute for professional medical judgment.",
    );
    expect(messages.login.invalid).toBe("Email or password is incorrect.");
    expect(messages.status.no_tumor_suspected).toBe("No tumor suspected by AI");
  });
});
