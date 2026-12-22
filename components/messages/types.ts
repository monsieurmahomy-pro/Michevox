export type ConversationSummary = {
  id: string;
  name: string;
  phone: string;
  shopId: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  lastDirection: string | null;
  lastMessageType?: string | null;
  unread: number;
};

export type MessageShopOption = {
  id: string;
  name: string;
  slug: string;
  whatsappPhone: string | null;
  whatsappConfigured: boolean;
};
