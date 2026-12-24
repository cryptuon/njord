import { Connection, Keypair } from "@solana/web3.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NjordBridge } from "../bridge";
import type { AttributionEvent, AttributionResult, PaymentEvent } from "../types";

const payment: PaymentEvent = {
  id: "pay_1",
  amount: 1000,
  currency: "USD",
  status: "completed",
  metadata: { campaignId: "campaign", affiliateId: "affiliate", customerId: "customer" },
  createdAt: new Date(),
};

// web3.js 3 generates keypairs asynchronously (WebCrypto).
async function createBridge() {
  return new NjordBridge({
    solanaRpc: "http://localhost:8899",
    bridgeKeypair: await Keypair.generate(),
    paymentProvider: "stripe",
    paymentProviderConfig: {},
  });
}

describe("payment webhook retries", () => {
  afterEach(() => vi.restoreAllMocks());

  it("reuses the provider and payment nonce only for matching deliveries", async () => {
    const bridge = await createBridge();
    const process = vi.spyOn(bridge, "processAttribution").mockResolvedValue({ success: true });

    await bridge.handlePaymentWebhook(payment);
    await bridge.handlePaymentWebhook({ ...payment });
    await bridge.handlePaymentWebhook({ ...payment, id: "pay_2" });
    await bridge.handlePaymentWebhook(payment, "razorpay");

    const [first, retry, otherPayment, otherProvider] = process.mock.calls.map(([event]) =>
      Buffer.from(event.nonce).toString("hex")
    );
    expect(retry).toBe(first);
    expect(first).toBe("3de920258f7c700fb69eb0160bd5cc15"); // SHA-256("stripe:pay_1")[:16]
    expect(otherPayment).not.toBe(first);
    expect(otherProvider).not.toBe(first);
  });

  it("acknowledges an existing account without counting another attribution", async () => {
    vi.spyOn(Connection.prototype, "getVersion").mockResolvedValue({ "solana-core": "test" });
    vi.spyOn(Connection.prototype, "getAccountInfo").mockResolvedValue(null);
    const bridge = await createBridge();
    await bridge.start();
    const errors = vi.fn();
    bridge.on("error", errors);
    vi.spyOn(
      bridge as unknown as {
        submitAttribution(event: AttributionEvent): Promise<AttributionResult>;
      },
      "submitAttribution"
    )
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error("Allocate: account Address { ... } already in use"))
      .mockResolvedValueOnce({ success: false, error: "Account already in use" })
      .mockRejectedValueOnce(new Error("RPC unavailable"));

    await bridge.handlePaymentWebhook(payment);
    const duplicate = { success: true, alreadyRecorded: true };
    expect(await bridge.handlePaymentWebhook(payment)).toEqual(duplicate);
    expect(await bridge.handlePaymentWebhook(payment)).toEqual(duplicate);
    expect(bridge.getStats().totalAttributions).toBe(1);
    expect(errors).not.toHaveBeenCalled();
    expect(await bridge.handlePaymentWebhook(payment)).toEqual({
      success: false,
      error: "RPC unavailable",
    });
  });
});
