import { createContext, useContext, useMemo, ReactNode } from "react";
import { useAnchorWallet, useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { NjordClient, NJORD_PROGRAM_ID, type NjordClientConfig } from "@njord/sdk";

export interface NjordContextState {
  client: NjordClient | null;
  isConnected: boolean;
  isInitialized: boolean;
  programId: string;
  indexerUrl?: string;
}

const NjordContext = createContext<NjordContextState | null>(null);

export interface NjordProviderProps {
  children: ReactNode;
  programId?: string | PublicKey;
  indexerUrl?: string;
}

export function NjordProvider({
  children,
  programId = NJORD_PROGRAM_ID,
  indexerUrl,
}: NjordProviderProps) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const anchorWallet = useAnchorWallet();
  const programIdKey = useMemo(
    () => (typeof programId === "string" ? new PublicKey(programId) : programId),
    [programId]
  );

  const client = useMemo(() => {
    if (!connection) return null;

    return new NjordClient({
      connection,
      // AnchorWallet matches Anchor's Wallet interface structurally; the cast only
      // bridges duplicate @solana/web3.js type declarations across packages.
      wallet: anchorWallet as NjordClientConfig["wallet"],
      programId: programIdKey,
    });
  }, [connection, anchorWallet, programIdKey]);

  const value: NjordContextState = useMemo(
    () => ({
      client,
      isConnected: wallet.connected,
      isInitialized: !!client,
      programId: programIdKey.toBase58(),
      indexerUrl,
    }),
    [client, wallet.connected, programIdKey, indexerUrl]
  );

  return <NjordContext.Provider value={value}>{children}</NjordContext.Provider>;
}

export function useNjordContext(): NjordContextState {
  const context = useContext(NjordContext);
  if (!context) {
    throw new Error("useNjordContext must be used within a NjordProvider");
  }
  return context;
}

export function useNjordClient(): NjordClient {
  const { client } = useNjordContext();
  if (!client) {
    throw new Error("NjordClient not initialized. Ensure wallet is connected.");
  }
  return client;
}
