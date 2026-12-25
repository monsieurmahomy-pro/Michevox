export function redactShopSecrets<T extends { whatsappAccessToken?: string | null }>(
  shop: T
): Omit<T, "whatsappAccessToken"> & { whatsappTokenConfigured: boolean } {
  const { whatsappAccessToken, ...rest } = shop;
  return {
    ...(rest as Omit<T, "whatsappAccessToken">),
    whatsappTokenConfigured: Boolean(whatsappAccessToken?.trim()),
  };
}
