import { describe, expect, it } from "vitest";
import { isTokenAccessAllowed } from "./access-policy";

const future = new Date("2030-01-01");
const past = new Date("2020-01-01");
const now = new Date("2026-01-01");

describe("event token authorization policy", () => {
  const access = {
    tokenType: "ORGANIZER" as const,
    expiresAt: future,
    revokedAt: null,
    event: { expiresAt: future, status: "ACTIVE" },
  };

  it("allows the matching organizer token type", () => {
    expect(isTokenAccessAllowed(access, "ORGANIZER", now)).toBe(true);
  });

  it("does not grant organizer access to participant tokens", () => {
    expect(isTokenAccessAllowed({ ...access, tokenType: "PARTICIPANT_REGISTRATION" }, "ORGANIZER", now)).toBe(false);
  });

  it("does not grant participant access to organizer tokens", () => {
    expect(isTokenAccessAllowed(access, "PARTICIPANT_REGISTRATION", now)).toBe(false);
  });

  it("blocks access when either token or event is expired", () => {
    expect(isTokenAccessAllowed({ ...access, expiresAt: past }, "ORGANIZER", now)).toBe(false);
    expect(isTokenAccessAllowed({ ...access, event: { ...access.event, expiresAt: past } }, "ORGANIZER", now)).toBe(false);
  });
});
