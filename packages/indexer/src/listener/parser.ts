import { BN, BorshCoder, EventParser, Idl, web3 } from "@coral-xyz/anchor";
import { NJORD_IDL } from "@njord/sdk";
import { PublicKey } from "@solana/web3.js";
import { NjordEvent, NjordEventType } from "./types";

// The generated IDL uses Rust field names. Preserve PascalCase event names for dispatch.
function normalizeFields(fields: Record<string, unknown>, accounts: string[]) {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    const name = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    // Anchor decodes into its own bundled web3.js PublicKey, not the top-level v3 one.
    if (value instanceof web3.PublicKey) {
      accounts.push(value.toBase58());
      data[name] = value.toBase58();
    } else if (BN.isBN(value)) {
      data[name] = (value as BN).toNumber();
    } else if (name === "customerHash" && Array.isArray(value)) {
      data[name] = Buffer.from(value).toString("hex");
    } else if (value && typeof value === "object") {
      // Anchor represents unit enum variants as e.g. { FraudConfirmed: {} }.
      const [variant] = Object.keys(value);
      data[name] = variant?.replace(/^./, (first) => first.toLowerCase());
    } else {
      data[name] = value;
    }
  }
  return data;
}

export class NjordEventParser {
  private readonly eventParser: EventParser;

  constructor(programId: PublicKey) {
    this.eventParser = new EventParser(
      new web3.PublicKey(programId.toBytes()),
      new BorshCoder(NJORD_IDL as Idl)
    );
  }

  parseFromLogs(
    logs: string[],
    slot: number,
    signature: string,
    blockTime: number | null
  ): NjordEvent[] {
    const events: NjordEvent[] = [];
    const timestamp = blockTime === null ? new Date() : new Date(blockTime * 1000);

    for (const event of this.eventParser.parseLogs(logs)) {
      const type = event.name as NjordEventType;
      if (!Object.values(NjordEventType).includes(type)) continue;

      const accounts: string[] = [];
      const data = normalizeFields(event.data, accounts);
      events.push({ type, slot, signature, timestamp, accounts, data });
    }
    return events;
  }
}
