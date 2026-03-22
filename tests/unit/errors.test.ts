import { describe, expect, it } from "vitest";
import { AppError } from "../../src/lib/errors.js";

describe("AppError", () => {
  it("serializes to JSON", () => {
    const e = new AppError("CLAIM_NOT_FOUND", "Claim not found", 404);
    expect(e.toJSON()).toEqual({
      error: { code: "CLAIM_NOT_FOUND", message: "Claim not found" },
    });
  });
});
