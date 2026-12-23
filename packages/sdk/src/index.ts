// Njord Protocol SDK
// Decentralized Affiliate Marketing on Solana

export { default as NJORD_IDL } from "./idl/njord.json";
export { NjordClient, NJORD_PROGRAM_ID, deriveAttributionNonce, hashCustomerId } from "./client";
export type { NjordClientConfig } from "./client";

export * from "./types";

// Re-export commonly used types from dependencies
export { PublicKey, Connection, Keypair } from "@solana/web3.js";
export { default as BN } from "bn.js";
