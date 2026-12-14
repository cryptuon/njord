import { useCallback } from "react";
import { PublicKey } from "@solana/web3.js";
import { useNjordContext } from "../context";
import { notImplemented } from "../utils/notImplemented";
import { useNjordStore, CampaignData } from "../store";

export interface CreateCampaignParams {
  name: string;
  mint: string | PublicKey;
  commissionType: "percentage" | "fixed" | "tiered";
  commissionValue: number;
  maxCommission?: number;
  budget: number;
  holdPeriod: number;
  minAffiliateTier?: string;
  startTime?: Date;
  endTime?: Date;
}

export interface UseCampaignsResult {
  campaigns: CampaignData[];
  loading: boolean;
  error: string | null;
  fetchCampaigns: () => Promise<void>;
  fetchCampaign: (pubkey: string) => Promise<CampaignData | null>;
  createCampaign: (params: CreateCampaignParams) => Promise<string>;
  pauseCampaign: (pubkey: string) => Promise<void>;
  resumeCampaign: (pubkey: string) => Promise<void>;
  fundCampaign: (pubkey: string, amount: number) => Promise<void>;
}

export function useCampaigns(): UseCampaignsResult {
  const { client, indexerUrl } = useNjordContext();
  const {
    campaigns,
    campaignsLoading,
    campaignsError,
    setCampaigns,
    setCampaignsLoading,
    setCampaignsError,
    addCampaign,
  } = useNjordStore();

  const fetchCampaigns = useCallback(async () => {
    if (!indexerUrl) {
      setCampaignsError("Indexer URL not configured");
      return;
    }

    setCampaignsLoading(true);

    try {
      const response = await fetch(`${indexerUrl}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query GetCampaigns {
              campaigns(isActive: true, limit: 100) {
                nodes {
                  pubkey
                  company
                  name
                  mint
                  commissionType
                  commissionValue
                  budget
                  spent
                  isActive
                  isPaused
                  holdPeriod
                  minAffiliateTier
                }
              }
            }
          `,
        }),
      });

      const { data, errors } = await response.json();
      if (errors) {
        throw new Error(errors[0].message);
      }

      const campaignList = data.campaigns.nodes.map((c: any) => ({
        ...c,
        commissionValue: Number(c.commissionValue),
        budget: Number(c.budget),
        spent: Number(c.spent),
      }));

      setCampaigns(campaignList);
    } catch (err) {
      setCampaignsError(err instanceof Error ? err.message : "Failed to fetch campaigns");
    }
  }, [indexerUrl, setCampaigns, setCampaignsLoading, setCampaignsError]);

  const fetchCampaign = useCallback(
    async (pubkey: string): Promise<CampaignData | null> => {
      if (!indexerUrl) return null;

      try {
        const response = await fetch(`${indexerUrl}/graphql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query GetCampaign($pubkey: String!) {
                campaign(pubkey: $pubkey) {
                  pubkey
                  company
                  name
                  mint
                  commissionType
                  commissionValue
                  budget
                  spent
                  isActive
                  isPaused
                  holdPeriod
                  minAffiliateTier
                }
              }
            `,
            variables: { pubkey },
          }),
        });

        const { data, errors } = await response.json();
        if (errors) throw new Error(errors[0].message);
        if (!data.campaign) return null;

        const campaign: CampaignData = {
          ...data.campaign,
          commissionValue: Number(data.campaign.commissionValue),
          budget: Number(data.campaign.budget),
          spent: Number(data.campaign.spent),
        };

        addCampaign(campaign);
        return campaign;
      } catch (err) {
        console.error("Failed to fetch campaign:", err);
        return null;
      }
    },
    [indexerUrl, addCampaign]
  );

  // Write operations need transaction builders in @njord/sdk, which do not
  // exist yet (https://github.com/cryptuon/njord/issues/1). They keep their
  // signatures so the hook API stays stable, but throw NotImplementedError.
  const createCampaign = useCallback(
    async (_params: CreateCampaignParams): Promise<string> => {
      if (!client) throw new Error("Client not initialized");
      return notImplemented("createCampaign");
    },
    [client]
  );

  const pauseCampaign = useCallback(
    async (_pubkey: string): Promise<void> => {
      if (!client) throw new Error("Client not initialized");
      notImplemented("pauseCampaign");
    },
    [client]
  );

  const resumeCampaign = useCallback(
    async (_pubkey: string): Promise<void> => {
      if (!client) throw new Error("Client not initialized");
      notImplemented("resumeCampaign");
    },
    [client]
  );

  const fundCampaign = useCallback(
    async (_pubkey: string, _amount: number): Promise<void> => {
      if (!client) throw new Error("Client not initialized");
      notImplemented("fundCampaign");
    },
    [client]
  );

  return {
    campaigns: Array.from(campaigns.values()),
    loading: campaignsLoading,
    error: campaignsError,
    fetchCampaigns,
    fetchCampaign,
    createCampaign,
    pauseCampaign,
    resumeCampaign,
    fundCampaign,
  };
}
