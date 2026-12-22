export const CAMPAIGN_CHANNELS = ["facebook", "tiktok"] as const;

export type CampaignChannel = (typeof CAMPAIGN_CHANNELS)[number];

export const CAMPAIGN_CHANNEL_LABELS: Record<CampaignChannel, string> = {
  facebook: "Facebook",
  tiktok: "TikTok",
};

export function isSocialCampaignChannel(channel: string): channel is CampaignChannel {
  return channel === "facebook" || channel === "tiktok";
}
