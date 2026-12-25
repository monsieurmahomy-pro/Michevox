import type { ThemeConfig } from "@/lib/storefront/theme";

export type StorefrontProduct = {
  id: string;
  title: string;
  price: number | null;
  promoPrice: number | null;
  promoEndsAt?: string | null;
  description: string | null;
  featuredImageUrl: string | null;
  status: string;
  allowNegotiation: boolean;
  isFeatured?: boolean;
  stock?: number | null;
  categoryId?: string | null;
  categoryName?: string | null;
  images?: { id: string; imageUrl: string }[];
  tags?: { id: string; name: string; color: string }[];
};

export type StorefrontCategory = {
  id: string;
  name: string;
  parentId: string | null;
  children?: { id: string; name: string }[];
};

export type StorefrontShop = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  whatsappPhone: string | null;
  currency?: string;
  themeColor?: string;
  themeFont?: string;
  headerLayout?: string;
  footerText?: string | null;
  storefrontTemplateId?: string;
  themeConfig?: ThemeConfig;
  isCertified?: boolean;
  products: StorefrontProduct[];
  categories?: StorefrontCategory[];
};

export type CartItem = {
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number | null;
};
