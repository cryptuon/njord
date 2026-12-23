import { NJORD_PROGRAM_ID, NJORD_IDL } from "@njord/sdk";
import { PublicKey } from "@solana/web3.js";
import { describe, expect, it } from "vitest";
import { NjordEventParser } from "../listener/parser";

const recordedLog =
  "Program data: kimm0QTqfDMBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBKurq6urq6urq6urq6urq6urq6urq6urq6urq6urq6urQEtMAAAAAAAgoQcAAAAAAAcA0klrAAAAALBxCwAAAAAAAgAAAAAAAAA=";

describe("NjordEventParser", () => {
  it("ships the event layouts used by the indexer", () => {
    expect(NJORD_IDL.events.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "CampaignCreated",
        "CampaignFunded",
        "AffiliateRegistered",
        "BridgeRegistered",
        "AttributionRecorded",
        "AttributionSettled",
        "ChallengeCreated",
        "ChallengeResolved",
      ])
    );
  });

  it("decodes an AttributionRecorded log from Rust emit!", () => {
    const parser = new NjordEventParser(NJORD_PROGRAM_ID);
    const logs = [
      `Program ${NJORD_PROGRAM_ID} invoke [1]`,
      recordedLog,
      `Program ${NJORD_PROGRAM_ID} success`,
    ];
    const accounts = [1, 2, 3, 4].map((byte) => new PublicKey(Buffer.alloc(32, byte)).toBase58());
    expect(parser.parseFromLogs(logs, 42, "signature", 1700000000)).toEqual([
      {
        type: "AttributionRecorded",
        slot: 42,
        signature: "signature",
        timestamp: new Date(1700000000000),
        accounts,
        data: {
          attribution: accounts[0],
          campaign: accounts[1],
          affiliate: accounts[2],
          bridge: accounts[3],
          customerHash: "ab".repeat(32),
          actionValue: 5000000,
          commission: 500000,
          fraudScore: 7,
          releaseTime: 1800000000,
          spent: 750000,
          totalAttributions: 2,
        },
      },
    ]);
  });

  it("ignores free text and events from other programs", () => {
    const parser = new NjordEventParser(NJORD_PROGRAM_ID);
    const logs = [
      `Program ${NJORD_PROGRAM_ID} invoke [1]`,
      "Program log: Event: AttributionRecorded {}",
      `Program ${PublicKey.default} invoke [2]`,
      recordedLog,
      `Program ${PublicKey.default} success`,
      `Program ${NJORD_PROGRAM_ID} success`,
    ];
    expect(parser.parseFromLogs(logs, 1, "signature", null)).toEqual([]);
  });
});
