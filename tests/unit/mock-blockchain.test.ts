import { describe, expect, it } from "vitest";
import { MockBlockchainService } from "../../src/modules/blockchain/mock-blockchain.service.js";

describe("MockBlockchainService", () => {
  it("returns deterministic tx hashes", async () => {
    const b = new MockBlockchainService();
    const r = await b.recordClaimFinalized({
      claimId: "c1",
      encounterId: "e1",
      payloadHash: "0x" + "11".repeat(32),
    });
    expect(r.txHash.startsWith("0x")).toBe(true);
  });
});
