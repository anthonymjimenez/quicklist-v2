import { describe, expect, it } from "vitest";
import { describeError, UserFacingError } from "./errors";
import { formatAvailability, formatPrice } from "./format";

describe("display helpers", () => {
  it("formats missing and present prices", () => {
    expect(formatPrice(1299)).toBe("$1299.00");
    expect(formatPrice(0)).toBe("$0.00");
    expect(formatPrice(undefined)).toBe("Price unavailable");
    expect(formatPrice(null)).toBe("Price unavailable");
  });

  it("doesn't claim an unknown item is out of stock", () => {
    expect(formatAvailability(true)).toBe("in stock");
    expect(formatAvailability(false)).toBe("out of stock");
    expect(formatAvailability(undefined)).toBe("of unknown availability");
  });

  it("prefers the server's message and copes with no response", () => {
    expect(describeError({ response: { data: { error: "Blocked" } } })).toBe("Blocked");
    expect(describeError({ response: { status: 500 } })).toMatch(/went wrong/);
    expect(describeError(new Error("Network Error"))).toMatch(/Couldn't reach/);
    expect(describeError(new UserFacingError("List not found."))).toBe("List not found.");
  });
});
