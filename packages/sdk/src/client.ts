import { Connection, PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { AnchorProvider, Wallet, web3 } from "@coral-xyz/anchor";
import { sha256 } from "@noble/hashes/sha2.js";
import { Campaign, AffiliateProfile, Bridge, ProtocolConfig, SEEDS } from "./types";

/**
 * SHA-256 of a customer identifier, used as the on-chain `customer_hash`.
 *
 * The previous implementation XOR-folded the raw bytes into 32 bytes, which
 * left identifiers of 32 bytes or less (most emails and order ids) readable
 * on-chain. A plain hash of a low-entropy identifier can still be brute-forced,
 * so callers should prefer an opaque id over an email address.
 */
export function hashCustomerId(identifier: string): Uint8Array {
  return sha256(new TextEncoder().encode(identifier));
}

/** Stable attribution PDA seed for retries of the same provider payment. */
export function deriveAttributionNonce(provider: string, eventId: string): Uint8Array {
  return sha256(new TextEncoder().encode(`${provider}:${eventId}`)).slice(0, 16);
}

// Program ID - deployed to devnet
export const NJORD_PROGRAM_ID = new PublicKey("Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv");

export interface NjordClientConfig {
  connection: Connection;
  wallet?: Wallet;
  programId?: PublicKey;
}

export class NjordClient {
  public connection: Connection;
  public programId: PublicKey;
  public wallet?: Wallet;
  private _provider?: AnchorProvider;

  constructor(config: NjordClientConfig) {
    this.connection = config.connection;
    this.programId = config.programId ?? NJORD_PROGRAM_ID;
    this.wallet = config.wallet;

    if (this.wallet) {
      this._provider = new AnchorProvider(
        new web3.Connection(this.connection.rpcEndpoint, this.connection.commitment),
        this.wallet,
        AnchorProvider.defaultOptions()
      );
    }
  }

  /**
   * Get the Anchor provider instance (only available if wallet was provided)
   */
  get provider(): AnchorProvider | undefined {
    return this._provider;
  }

  // ============== PDA Derivation ==============

  // Anchor still exposes synchronous PDA derivation. Convert keys at the web3.js v3 boundary.
  private findPda(seeds: Uint8Array[]): [PublicKey, number] {
    const [address, bump] = web3.PublicKey.findProgramAddressSync(
      seeds,
      new web3.PublicKey(this.programId.toBytes())
    );
    return [new PublicKey(address.toBytes()), bump];
  }

  getProtocolConfigPDA(): [PublicKey, number] {
    return this.findPda([SEEDS.PROTOCOL_CONFIG]);
  }

  getCampaignPDA(campaignId: BN): [PublicKey, number] {
    return this.findPda([SEEDS.CAMPAIGN, campaignId.toArrayLike(Buffer, "le", 8)]);
  }

  getEscrowPDA(campaign: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.ESCROW, campaign.toBytes()]);
  }

  getAffiliateProfilePDA(wallet: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.AFFILIATE_PROFILE, wallet.toBytes()]);
  }

  getAffiliateStakePDA(profile: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.AFFILIATE_STAKE, profile.toBytes()]);
  }

  getAffiliateRegistrationPDA(campaign: PublicKey, profile: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.AFFILIATE_REGISTRATION, campaign.toBytes(), profile.toBytes()]);
  }

  getAttributionPDA(campaign: PublicKey, nonce: Uint8Array): [PublicKey, number] {
    return this.findPda([SEEDS.ATTRIBUTION, campaign.toBytes(), nonce]);
  }

  getCustomerAttributionPDA(campaign: PublicKey, customerHash: Uint8Array): [PublicKey, number] {
    return this.findPda([SEEDS.CUSTOMER_ATTRIBUTION, campaign.toBytes(), customerHash]);
  }

  getBridgePDA(operator: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.BRIDGE, operator.toBytes()]);
  }

  getBridgeStakePDA(bridge: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.BRIDGE_STAKE, bridge.toBytes()]);
  }

  getChallengePDA(attribution: PublicKey): [PublicKey, number] {
    return this.findPda([SEEDS.CHALLENGE, attribution.toBytes()]);
  }

  // ============== Account Fetching ==============

  async getProtocolConfig(): Promise<ProtocolConfig | null> {
    const [pda] = this.getProtocolConfigPDA();
    try {
      const accountInfo = await this.connection.getAccountInfo(pda);
      if (!accountInfo) return null;
      // Deserialize account data - would use Anchor IDL in production
      return null; // Placeholder
    } catch {
      return null;
    }
  }

  async getCampaign(campaignId: BN): Promise<Campaign | null> {
    const [pda] = this.getCampaignPDA(campaignId);
    try {
      const accountInfo = await this.connection.getAccountInfo(pda);
      if (!accountInfo) return null;
      return null; // Placeholder - deserialize with IDL
    } catch {
      return null;
    }
  }

  async getAffiliateProfile(wallet: PublicKey): Promise<AffiliateProfile | null> {
    const [pda] = this.getAffiliateProfilePDA(wallet);
    try {
      const accountInfo = await this.connection.getAccountInfo(pda);
      if (!accountInfo) return null;
      return null; // Placeholder
    } catch {
      return null;
    }
  }

  async getBridge(operator: PublicKey): Promise<Bridge | null> {
    const [pda] = this.getBridgePDA(operator);
    try {
      const accountInfo = await this.connection.getAccountInfo(pda);
      if (!accountInfo) return null;
      return null; // Placeholder
    } catch {
      return null;
    }
  }

  // ============== Utility Functions ==============

  generateNonce(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(16));
  }

  hashCustomer(identifier: string): Uint8Array {
    return hashCustomerId(identifier);
  }

  calculateCommission(value: BN, rateBps: number): BN {
    return value.mul(new BN(rateBps)).div(new BN(10000));
  }

  // ============== Static Helpers ==============

  static fromConnection(connection: Connection): NjordClient {
    return new NjordClient({ connection });
  }

  static fromUrl(rpcUrl: string): NjordClient {
    return new NjordClient({
      connection: new Connection(rpcUrl, "confirmed"),
    });
  }
}

export default NjordClient;
