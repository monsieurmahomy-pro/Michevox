"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Store,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  ExternalLink,
  Package,
  ShoppingCart,
  Image as ImageIcon,
  Upload,
  X,
  ChevronDown,
  Tag,
  Star,
  Globe,
  Loader2,
  Check,
  XCircle,
  Pause,
  Ban,
  FolderTree,
  Palette,
  Sparkles,
  Copy,
  TicketPercent,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatCurrency } from "@/lib/utils";
import ShopSelectorBar from "@/components/shop/ShopSelectorBar";
import ShopCategoriesPanel from "@/components/shop/ShopCategoriesPanel";
import ShopAppearancePanel from "@/components/shop/ShopAppearancePanel";
import ShopCertificationCard from "@/components/shop/ShopCertificationCard";
import AiProductCreator from "@/components/shop/AiProductCreator";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { shopHostLabel, shopHref } from "@/lib/shop-url";
import ShopCouponsPanel from "@/components/shop/ShopCouponsPanel";
import ShopAbandonedCartsPanel from "@/components/shop/ShopAbandonedCartsPanel";
import ProductVariantEditor, { type VariantDraft } from "@/components/shop/ProductVariantEditor";
import {
  SHOP_BUSINESS_CATEGORIES,
  SHOP_BUSINESS_CATEGORY_LABELS,
  sizePresetsForCategory,
} from "@/lib/shop-verticals";
import { cartesianVariants } from "@/lib/product-variants";

type Shop = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  whatsappPhone: string | null;
  whatsappPhoneNumberId: string | null;
  whatsappTokenConfigured?: boolean;
  isPublished: boolean;
  isCertified?: boolean;
  certifiedAt?: string | Date | null;
  certificationExpiresAt?: string | Date | null;
  currency: string;
  themeColor: string;
  businessCategory?: string | null;
  aiAutopilot?: boolean;
};

type ProductImage = { id: string; imageUrl: string; position: number };
type Product = {
  id: string;
  title: string;
  categoryId: string | null;
  price: number | null;
  promoPrice: number | null;
  description: string | null;
  featuredImageUrl: string | null;
  status: string;
  allowNegotiation: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  stock: number | null;
  sku: string | null;
  promoEndsAt?: string | Date | null;
  images: ProductImage[];
  hasVariants?: boolean;
  variants?: { id?: string; size: string; color: string; sku: string | null; stock: number | null }[];
};

type OrderItem = {
  id: string;
  titleSnapshot: string;
  sizeSnapshot?: string | null;
  colorSnapshot?: string | null;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
};

type Order = {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  items: OrderItem[];
};

type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  position: number;
  children?: Category[];
};

type ShopTag = {
  id: string;
  name: string;
  slug: string;
  color: string;
  _count?: { products: number };
};

type Tab = "shops" | "appearance" | "products" | "categories" | "tags" | "orders" | "growth";

const defaultShopForm = {
  id: "",
  name: "",
  slug: "",
  description: "",
  logoUrl: "",
  bannerUrl: "",
  whatsappPhone: "",
  whatsappPhoneNumberId: "",
  whatsappAccessToken: "",
  isPublished: false,
  currency: "XOF",
  themeColor: "#25D366",
  businessCategory: "" as string,
  aiAutopilot: false,
};

const defaultProductForm = {
  title: "",
  categoryId: "" as string,
  price: "",
  promoPrice: "",
  description: "",
  featuredImageUrl: "",
  status: "sale",
  allowNegotiation: false,
  isPublished: true,
  isFeatured: false,
  stock: "",
  sku: "",
  galleryImages: [] as string[],
  tagIds: [] as string[],
  promoEndsAt: "",
  sizesText: "",
  colorsText: "",
  variants: [] as VariantDraft[],
};

const defaultCategoryForm = { name: "", parentId: "" };
const defaultTagForm = { name: "", color: "#6366f1" };

const orderStatusLabels: Record<string, { label: string; variant: "success" | "warning" | "info" | "destructive" | "secondary" }> = {
  pending: { label: "En attente", variant: "warning" },
  on_hold: { label: "En suspens", variant: "secondary" },
  approved: { label: "Approuvée", variant: "success" },
  rejected: { label: "Rejetée", variant: "destructive" },
  confirmed: { label: "Confirmée", variant: "info" },
  shipped: { label: "Expédiée", variant: "info" },
  delivery_confirmed: { label: "Réception confirmée", variant: "success" },
  delivered: { label: "Fonds débloqués", variant: "success" },
  cancelled: { label: "Annulée", variant: "destructive" },
};

const paymentStatusLabels: Record<string, { label: string; variant: "success" | "warning" | "destructive" | "secondary" }> = {
  unpaid: { label: "Non payé", variant: "secondary" },
  pending: { label: "En cours", variant: "warning" },
  paid: { label: "Payé", variant: "success" },
  failed: { label: "Échoué", variant: "destructive" },
};

type PlatformAccess = {
  accessLabel: string;
  maxShops: number;
  used: number;
  canCreate: boolean;
  commissionPercent: number;
};

export default function ShopManager({
  initialShops = [],
  initialProducts = [],
  initialOrders = [],
  initialCategories = [],
  initialTags = [],
  initialPlatformAccess = null,
  activeShopId,
}: {
  initialShops?: Shop[];
  initialProducts?: Product[];
  initialOrders?: Order[];
  initialCategories?: Category[];
  initialTags?: ShopTag[];
  initialPlatformAccess?: PlatformAccess | null;
  activeShopId?: string | null;
} = {}) {
  const [shops, setShops] = useState<Shop[]>(initialShops);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [tags, setTags] = useState<ShopTag[]>(initialTags);
  const [platformAccess, setPlatformAccess] = useState<PlatformAccess | null>(
    initialPlatformAccess
  );
  const [loadingShop, setLoadingShop] = useState(false);
  const [selectedShopId, setSelectedShopId] = useState<string>(
    activeShopId || initialShops[0]?.id || ""
  );
  const [tab, setTab] = useState<Tab>("shops");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Shop form
  const [isShopModalOpen, setIsShopModalOpen] = useState(false);
  const [shopForm, setShopForm] = useState(defaultShopForm);
  const [savingShop, setSavingShop] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [copiedShopUrl, setCopiedShopUrl] = useState(false);

  // Product form
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState(defaultProductForm);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingFeatured, setUploadingFeatured] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState(defaultCategoryForm);
  const [tagForm, setTagForm] = useState(defaultTagForm);

  const selectedShop = shops.find((s) => s.id === selectedShopId) ?? null;

  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories]
  );

  const flatCategories = useMemo(() => {
    const rows: { id: string; label: string }[] = [];
    for (const root of rootCategories) {
      rows.push({ id: root.id, label: root.name });
      for (const child of root.children ?? []) {
        rows.push({ id: child.id, label: `↳ ${child.name}` });
      }
    }
    return rows;
  }, [rootCategories]);

  const skipNextFetchRef = useRef(Boolean(initialShops.length));
  const lastFetchedShopRef = useRef<string | null>(
    activeShopId ?? initialShops[0]?.id ?? null
  );

  const loadShopContext = async (shopId?: string) => {
    setLoadingShop(true);
    try {
      const qs = shopId ? `?shopId=${encodeURIComponent(shopId)}` : "";
      const res = await fetch(`/api/shop/context${qs}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setError("Session expirée — reconnectez-vous.");
        return;
      }
      setShops(data.shops ?? []);
      if (data.activeShopId) {
        setSelectedShopId(data.activeShopId);
        lastFetchedShopRef.current = data.activeShopId;
      }
      setProducts(data.products ?? []);
      setOrders(data.orders ?? []);
      setCategories(data.categories ?? []);
      setTags(data.tags ?? []);
      setPlatformAccess(data.platformAccess ?? data.quota ?? null);
    } finally {
      setLoadingShop(false);
    }
  };

  useEffect(() => {
    if (initialShops.length === 0) {
      void loadShopContext(undefined);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("certification_paid") === "1") {
      setSuccess("Paiement reçu. La certification de votre boutique est en cours d’activation.");
      const shopId = params.get("shopId");
      void loadShopContext(shopId ?? selectedShopId);
    }
    if (params.get("certification_failed") === "1") {
      setError("Paiement de certification annulé ou échoué. Vous pouvez réessayer.");
    }
  }, []);

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    const targetId = selectedShopId || undefined;
    if (targetId && targetId === lastFetchedShopRef.current) return;
    void loadShopContext(targetId);
  }, [selectedShopId]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const shopProducts = products;
    if (!q) return shopProducts;
    return shopProducts.filter((p) =>
      [p.title, p.description ?? "", p.status, p.sku ?? ""].join(" ").toLowerCase().includes(q)
    );
  }, [products, search]);

  async function uploadFiles(files: File[]) {
    const payload = new FormData();
    files.forEach((f) => payload.append("files", f));
    const res = await fetch("/api/uploads/images", { method: "POST", body: payload });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Upload impossible");
    return (data.urls ?? []) as string[];
  }

  // === SHOP CRUD ===
  function openNewShop() {
    setShopForm(defaultShopForm);
    setIsShopModalOpen(true);
    setError("");
  }

  function openEditShop(shop: Shop) {
    setShopForm({
      id: shop.id,
      name: shop.name,
      slug: shop.slug,
      description: shop.description ?? "",
      logoUrl: shop.logoUrl ?? "",
      bannerUrl: shop.bannerUrl ?? "",
      whatsappPhone: shop.whatsappPhone ?? "",
      whatsappPhoneNumberId: shop.whatsappPhoneNumberId ?? "",
      whatsappAccessToken: "",
      isPublished: shop.isPublished,
      currency: shop.currency,
      themeColor: shop.themeColor,
      businessCategory: shop.businessCategory ?? "",
      aiAutopilot: Boolean(shop.aiAutopilot),
    });
    setIsShopModalOpen(true);
    setError("");
  }

  async function submitShop(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSavingShop(true);
    try {
      const res = await fetch("/api/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...shopForm,
          slug: shopForm.slug.toLowerCase().trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      if (shopForm.id) {
        setShops((prev) => prev.map((s) => (s.id === data.shop.id ? data.shop : s)));
      } else {
        setShops((prev) => [data.shop, ...prev]);
        setSelectedShopId(data.shop.id);
      }
      setIsShopModalOpen(false);
      setSuccess("Boutique sauvegardée");
      void loadShopContext(data.shop.id);
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSavingShop(false);
    }
  }

  async function handleFileUpload(
    files: File[],
    setLoading: (v: boolean) => void,
    onSuccess: (urls: string[]) => void
  ) {
    setError("");
    setLoading(true);
    try {
      const urls = await uploadFiles(files);
      onSuccess(urls);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload échoué");
    } finally {
      setLoading(false);
    }
  }

  // === PRODUCT CRUD ===
  function openNewProduct() {
    setEditingProductId(null);
    setProductForm(defaultProductForm);
    setIsProductModalOpen(true);
    setError("");
  }

  function openEditProduct(product: Product) {
    setEditingProductId(product.id);
    setProductForm({
      title: product.title,
      categoryId: product.categoryId ?? "",
      price: product.price?.toString() ?? "",
      promoPrice: product.promoPrice?.toString() ?? "",
      description: product.description ?? "",
      featuredImageUrl: product.featuredImageUrl ?? "",
      status: product.status,
      allowNegotiation: product.allowNegotiation,
      isPublished: product.isPublished,
      isFeatured: product.isFeatured,
      stock: product.stock?.toString() ?? "",
      sku: product.sku ?? "",
      galleryImages: product.images.map((img) => img.imageUrl),
      tagIds: (product as Product & { tagIds?: string[] }).tagIds ?? [],
      promoEndsAt: product.promoEndsAt
        ? new Date(product.promoEndsAt).toISOString().slice(0, 16)
        : "",
      sizesText: Array.from(new Set((product.variants ?? []).map((v) => v.size).filter(Boolean))).join(", "),
      colorsText: Array.from(new Set((product.variants ?? []).map((v) => v.color).filter(Boolean))).join(", "),
      variants: (product.variants ?? []).map((v) => ({
        size: v.size,
        color: v.color,
        stock: v.stock != null ? String(v.stock) : "",
        sku: v.sku ?? "",
      })),
    });
    setIsProductModalOpen(true);
    setError("");
  }

  async function submitProduct(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSavingProduct(true);

    const payload = {
      title: productForm.title,
      price: productForm.price ? Number(productForm.price) : null,
      promoPrice: productForm.promoPrice ? Number(productForm.promoPrice) : null,
      description: productForm.description,
      featuredImageUrl: productForm.featuredImageUrl,
      status: productForm.status,
      allowNegotiation: productForm.allowNegotiation,
      isPublished: productForm.isPublished,
      isFeatured: productForm.isFeatured,
      stock: productForm.stock ? Number(productForm.stock) : null,
      sku: productForm.sku || null,
      categoryId: productForm.categoryId || null,
      tagIds: productForm.tagIds,
      galleryImages: productForm.galleryImages,
      promoEndsAt: productForm.promoEndsAt
        ? new Date(productForm.promoEndsAt).toISOString()
        : null,
      variants: productForm.variants.map((v) => ({
        size: v.size,
        color: v.color,
        sku: v.sku || null,
        stock: v.stock ? Number(v.stock) : null,
      })),
    };

    const isEdit = Boolean(editingProductId);
    const url = isEdit ? `/api/shop/products/${editingProductId}` : "/api/shop/products";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, shopId: selectedShopId }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }

      if (isEdit) {
        setProducts((prev) => prev.map((p) => (p.id === data.product.id ? data.product : p)));
      } else {
        setProducts((prev) => [data.product, ...prev]);
      }
      setIsProductModalOpen(false);
      setSuccess(isEdit ? "Produit mis à jour" : "Produit ajouté");
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSavingProduct(false);
    }
  }

  async function removeProduct(id: string) {
    const res = await fetch(`/api/shop/products/${id}`, { method: "DELETE" });
    if (res.ok) setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  async function updateOrderStatus(orderId: string, status: string) {
    let trackingNumber: string | undefined;
    if (status === "shipped") {
      trackingNumber = window.prompt("N° de suivi colis (optionnel)") ?? undefined;
    }
    const res = await fetch(`/api/shop/orders/${orderId}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
      }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } else {
      setError(data.error ?? "Mise à jour impossible");
    }
  }

  async function deleteOrder(orderId: string) {
    if (!confirm("Supprimer définitivement cette commande ?")) return;
    const res = await fetch(`/api/shop/orders/${orderId}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) setOrders((prev) => prev.filter((o) => o.id !== orderId));
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedShopId || !categoryForm.name.trim()) return;
    const res = await fetch("/api/shop/categories", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId: selectedShopId,
        name: categoryForm.name,
        parentId: categoryForm.parentId || null,
      }),
    });
    if (res.ok) {
      setCategoryForm(defaultCategoryForm);
      void loadShopContext(selectedShopId);
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm("Supprimer cette catégorie ?")) return;
    const res = await fetch(`/api/shop/categories/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok && selectedShopId) void loadShopContext(selectedShopId);
  }

  async function deleteTag(id: string) {
    const res = await fetch(`/api/shop/tags/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok && selectedShopId) void loadShopContext(selectedShopId);
  }

  async function addTag(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedShopId || !tagForm.name.trim()) return;
    const res = await fetch("/api/shop/tags", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId: selectedShopId,
        name: tagForm.name,
        color: tagForm.color,
      }),
    });
    if (res.ok) {
      setTagForm(defaultTagForm);
      void loadShopContext(selectedShopId);
    }
  }

  const tabs: { key: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { key: "shops", label: "Boutiques", icon: Store, count: shops.length },
    { key: "appearance", label: "Design", icon: Palette },
    { key: "products", label: "Produits", icon: Package, count: products.length },
    { key: "categories", label: "Catégories", icon: FolderTree, count: categories.length },
    { key: "tags", label: "Tags", icon: Tag, count: tags.length },
    { key: "orders", label: "Commandes", icon: ShoppingCart, count: orders.length },
    { key: "growth", label: "Ventes", icon: TicketPercent },
  ];

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-muted rounded-xl w-fit">
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
              tab === key
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
            {count !== undefined && (
              <span className={cn("text-xs px-1.5 py-0.5 rounded-full", tab === key ? "bg-primary/10 text-primary" : "bg-muted-foreground/10")}>{count}</span>
            )}
          </button>
        ))}
      </div>

      <ShopSelectorBar
        shops={shops}
        selectedShopId={selectedShopId}
        onSelect={setSelectedShopId}
        platformAccess={platformAccess}
        loading={loadingShop}
        selectedShop={selectedShop}
      />

      {/* Feedback */}
      {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm animate-slide-up">{error}</div>}
      {success && <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm animate-slide-up">{success}</div>}

      {/* === SHOPS TAB === */}
      {tab === "shops" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Gérez vos boutiques en ligne</p>
            <Button onClick={openNewShop}>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle boutique
            </Button>
          </div>

          {shops.length === 0 ? (
            <EmptyState
              icon={Store}
              title="Aucune boutique"
              description="Créez votre première boutique en ligne en quelques clics."
              action={{ label: "Créer une boutique", onClick: openNewShop }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {shops.map((shop) => (
                <Card key={shop.id} className={cn("overflow-hidden cursor-pointer transition-all", selectedShopId === shop.id && "ring-2 ring-primary")} onClick={() => setSelectedShopId(shop.id)}>
                  <div className="relative h-28 bg-gradient-to-br from-primary/20 to-primary/5">
                    {shop.bannerUrl && (
                      <img src={shop.bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                      {shop.isCertified && <CertifiedBadge compact />}
                      <Badge variant={shop.isPublished ? "success" : "secondary"}>
                        {shop.isPublished ? "En ligne" : "Brouillon"}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 -mt-8 mb-3">
                      {shop.logoUrl ? (
                        <img src={shop.logoUrl} alt="" className="h-14 w-14 rounded-xl border-2 border-background object-cover shadow-sm" />
                      ) : (
                        <div className="h-14 w-14 rounded-xl border-2 border-background bg-primary/10 flex items-center justify-center shadow-sm">
                          <Store className="h-6 w-6 text-primary" />
                        </div>
                      )}
                      <div className="pt-6">
                        <h3 className="font-semibold">{shop.name}</h3>
                        <p className="text-xs text-muted-foreground">{shopHostLabel(shop.slug)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={(e) => { e.stopPropagation(); openEditShop(shop); }}>
                        <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <a href={shopHref(shop.slug)} target="_blank" onClick={(e) => e.stopPropagation()}>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {selectedShop && (
            <ShopCertificationCard
              shop={selectedShop}
              onPaid={() => void loadShopContext(selectedShop.id)}
            />
          )}
        </div>
      )}

      {tab === "growth" && selectedShop && (
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Catalogue Facebook / Instagram</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                Importez ce fichier CSV dans Meta Commerce Manager pour vendre aussi sur Instagram et Facebook.
              </p>
              <code className="block text-xs break-all bg-muted p-2 rounded-lg">
                {typeof window !== "undefined"
                  ? `${window.location.origin}/api/public/shop/${selectedShop.slug}/catalog`
                  : `/api/public/shop/${selectedShop.slug}/catalog`}
              </code>
              <Button size="sm" variant="outline" asChild>
                <a
                  href={`/api/public/shop/${selectedShop.slug}/catalog`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Télécharger le catalogue
                </a>
              </Button>
            </CardContent>
          </Card>
          <div>
            <h3 className="font-semibold mb-3">Codes promo</h3>
            <ShopCouponsPanel shopId={selectedShop.id} />
          </div>
          <div>
            <h3 className="font-semibold mb-3">Paniers abandonnés</h3>
            <ShopAbandonedCartsPanel shopId={selectedShop.id} currency={selectedShop.currency} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Agent commercial Michevox</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>
                Activez « Boutique autonome » dans les paramètres de la boutique. L&apos;agent relance vos
                clients CRM selon votre catégorie (mode, chaussures, etc.) et envoie un WhatsApp quand un
                produit passe en promo.
              </p>
              <p>
                Les nouveaux acheteurs arrivent aussi via le Marketplace Michevox. L&apos;agent ne va pas
                chercher des numéros inconnus : il travaille vos prospects et clients déjà dans la boutique.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "appearance" && (
        <ShopAppearancePanel
          shopId={selectedShopId}
          shopSlug={selectedShop?.slug ?? ""}
          onSaved={() => {
            if (selectedShopId) void loadShopContext(selectedShopId);
          }}
        />
      )}

      {/* === PRODUCTS TAB === */}
      {tab === "products" && (
        <div className="space-y-4">
          {selectedShop && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Store className="h-4 w-4" />
              Boutique active : <span className="font-medium text-foreground">{selectedShop.name}</span>
              {shops.length > 1 && (
                <select
                  value={selectedShopId}
                  onChange={(e) => setSelectedShopId(e.target.value)}
                  className="ml-2 text-xs border rounded-md px-2 py-1 bg-background"
                >
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
            <Input
              icon={<Search className="h-4 w-4" />}
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAiModalOpen(true)}
                disabled={!selectedShopId}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Créer avec l’IA
              </Button>
              <Button onClick={openNewProduct} disabled={!selectedShopId}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau produit
              </Button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Aucun produit"
              description={selectedShopId ? "Ajoutez votre premier produit à la boutique." : "Sélectionnez d'abord une boutique."}
              action={selectedShopId ? { label: "Ajouter un produit", onClick: openNewProduct } : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <Card key={product.id} className="overflow-hidden group">
                  <div className="relative aspect-square bg-muted">
                    {product.featuredImageUrl ? (
                      <img src={product.featuredImageUrl} alt={product.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 flex gap-1">
                      {product.isFeatured && (
                        <Badge variant="warning"><Star className="h-3 w-3 mr-1" />Vedette</Badge>
                      )}
                      {!product.isPublished && <Badge variant="secondary">Masqué</Badge>}
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEditProduct(product)}>
                          <Edit3 className="h-4 w-4 mr-1" />Modifier
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => removeProduct(product.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-semibold text-sm truncate">{product.title}</h3>
                    <div className="flex items-center justify-between mt-1.5">
                      {product.status === "free" ? (
                        <Badge variant="success">Gratuit</Badge>
                      ) : (
                        <div className="flex items-center gap-2">
                          {product.promoPrice ? (
                            <>
                              <span className="font-bold text-sm text-primary">{formatCurrency(product.promoPrice)}</span>
                              <span className="text-xs text-muted-foreground line-through">{formatCurrency(product.price ?? 0)}</span>
                            </>
                          ) : (
                            <span className="font-bold text-sm">{formatCurrency(product.price ?? 0)}</span>
                          )}
                        </div>
                      )}
                      {product.stock !== null && (
                        <span className={cn("text-xs", product.stock === 0 ? "text-destructive" : "text-muted-foreground")}>
                          {product.stock === 0 ? "Rupture" : `${product.stock} en stock`}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "categories" && (
        <ShopCategoriesPanel
          categories={categories}
          categoryForm={categoryForm}
          setCategoryForm={setCategoryForm}
          onSubmit={addCategory}
          onDelete={deleteCategory}
          disabled={!selectedShopId}
        />
      )}

      {tab === "tags" && (
        <div className="space-y-4">
          <form onSubmit={addTag} className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-[160px]">
              <label className="text-xs font-medium">Nouveau tag</label>
              <Input
                value={tagForm.name}
                onChange={(e) => setTagForm({ ...tagForm, name: e.target.value })}
                placeholder="Ex. Promo, Nouveau"
                disabled={!selectedShopId}
              />
            </div>
            <div>
              <label className="text-xs font-medium">Couleur</label>
              <input
                type="color"
                value={tagForm.color}
                onChange={(e) => setTagForm({ ...tagForm, color: e.target.value })}
                className="h-10 w-14 rounded border cursor-pointer"
              />
            </div>
            <Button type="submit" disabled={!selectedShopId}>
              <Plus className="h-4 w-4 mr-1" /> Ajouter
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium text-white"
                style={{ backgroundColor: t.color }}
              >
                {t.name}
                <button type="button" onClick={() => void deleteTag(t.id)} className="opacity-80 hover:opacity-100">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* === ORDERS TAB === */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="Aucune commande"
              description="Les commandes apparaîtront ici quand vos clients passeront commande."
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Client</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase hidden md:table-cell">Articles</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Montant</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Statut</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Paiement</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">Date</th>
                        <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const os = orderStatusLabels[order.status] ?? { label: order.status, variant: "secondary" as const };
                        const ps = paymentStatusLabels[order.paymentStatus] ?? { label: order.paymentStatus, variant: "secondary" as const };
                        return (
                          <tr key={order.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-medium text-sm">{order.customerName}</p>
                              <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                            </td>
                            <td className="py-3 px-4 hidden md:table-cell">
                              <p className="text-sm text-muted-foreground">{order.items.length} article(s)</p>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-sm">{formatCurrency(order.totalAmount, order.currency)}</span>
                            </td>
                            <td className="py-3 px-4"><Badge variant={os.variant}>{os.label}</Badge></td>
                            <td className="py-3 px-4"><Badge variant={ps.variant}>{ps.label}</Badge></td>
                            <td className="py-3 px-4 text-sm text-muted-foreground hidden sm:table-cell">
                              {new Date(order.createdAt).toLocaleDateString("fr-FR")}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex justify-end gap-1 flex-wrap">
                                <Button type="button" size="icon-sm" variant="ghost" title="Expédiée" onClick={() => void updateOrderStatus(order.id, "shipped")}>
                                  <Package className="h-4 w-4 text-blue-600" />
                                </Button>
                                <Button type="button" size="icon-sm" variant="ghost" title="Approuver" onClick={() => void updateOrderStatus(order.id, "approved")}>
                                  <Check className="h-4 w-4 text-emerald-600" />
                                </Button>
                                <Button type="button" size="icon-sm" variant="ghost" title="En attente" onClick={() => void updateOrderStatus(order.id, "on_hold")}>
                                  <Pause className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon-sm" variant="ghost" title="Rejeter" onClick={() => void updateOrderStatus(order.id, "rejected")}>
                                  <XCircle className="h-4 w-4 text-destructive" />
                                </Button>
                                <Button type="button" size="icon-sm" variant="ghost" title="Annuler" onClick={() => void updateOrderStatus(order.id, "cancelled")}>
                                  <Ban className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon-sm" variant="ghost" title="Supprimer" onClick={() => void deleteOrder(order.id)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* === SHOP MODAL === */}
      <Modal
        open={isShopModalOpen}
        onClose={() => setIsShopModalOpen(false)}
        title={shopForm.id ? "Modifier la boutique" : "Nouvelle boutique"}
        size="lg"
      >
        <form onSubmit={submitShop} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nom *</label>
              <Input value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} required placeholder="Ma Boutique" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Slug *</label>
              <Input value={shopForm.slug} onChange={(e) => setShopForm({ ...shopForm, slug: e.target.value })} required placeholder="ma-boutique" />
              <p className="text-[11px] text-muted-foreground">{shopHostLabel(shopForm.slug || "slug")}</p>
              {shopForm.slug.trim().length >= 3 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-1"
                  onClick={() => {
                    void navigator.clipboard.writeText(shopHref(shopForm.slug));
                    setCopiedShopUrl(true);
                    setTimeout(() => setCopiedShopUrl(false), 2000);
                  }}
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" />
                  {copiedShopUrl ? "URL copiée" : "Copier l'URL publique"}
                </Button>
              )}
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-medium">WhatsApp vendeur (affichage boutique)</label>
              <Input value={shopForm.whatsappPhone} onChange={(e) => setShopForm({ ...shopForm, whatsappPhone: e.target.value })} placeholder="+242 06 000 0000" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">WhatsApp Phone Number ID</label>
              <Input
                value={shopForm.whatsappPhoneNumberId}
                onChange={(e) => setShopForm({ ...shopForm, whatsappPhoneNumberId: e.target.value })}
                placeholder="ID depuis Meta Business"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Token API WhatsApp (boutique)</label>
              <Input
                type="password"
                value={shopForm.whatsappAccessToken}
                onChange={(e) => setShopForm({ ...shopForm, whatsappAccessToken: e.target.value })}
                placeholder={
                  shops.find((s) => s.id === shopForm.id)?.whatsappTokenConfigured
                    ? "Laisser vide pour conserver le token actuel"
                    : "Token permanent Meta"
                }
                autoComplete="new-password"
              />
              <p className="text-[11px] text-muted-foreground">
                Ne quitte jamais le serveur. Laissez vide pour ne pas modifier un token déjà enregistré.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Devise</label>
              <select value={shopForm.currency} onChange={(e) => setShopForm({ ...shopForm, currency: e.target.value })} className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="XOF">XOF (FCFA)</option>
                <option value="XAF">XAF (FCFA)</option>
                <option value="CDF">CDF</option>
                <option value="GNF">GNF</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Logo</label>
              <p className="text-[11px] text-muted-foreground">
                Taille conseillée : <strong>512 × 512 px</strong> (carré), PNG ou JPG, 2 Mo max.
              </p>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload([file], setUploadingLogo, ([url]) => setShopForm((p) => ({ ...p, logoUrl: url })));
                }}
              />
              {uploadingLogo && <p className="text-xs text-muted-foreground">Upload en cours...</p>}
              {shopForm.logoUrl && (
                <div className="flex items-center gap-2">
                  <img src={shopForm.logoUrl} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShopForm((p) => ({ ...p, logoUrl: "" }))}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Bannière</label>
              <p className="text-[11px] text-muted-foreground">
                Taille conseillée : <strong>1600 × 500 px</strong> (ratio 16:5), JPG ou WebP, 5 Mo max.
              </p>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload([file], setUploadingBanner, ([url]) => setShopForm((p) => ({ ...p, bannerUrl: url })));
                }}
              />
              {uploadingBanner && <p className="text-xs text-muted-foreground">Upload en cours...</p>}
              {shopForm.bannerUrl && (
                <div className="relative">
                  <img src={shopForm.bannerUrl} alt="" className="w-full h-20 rounded-lg object-cover border" />
                  <Button type="button" variant="ghost" size="icon-sm" className="absolute top-1 right-1" onClick={() => setShopForm((p) => ({ ...p, bannerUrl: "" }))}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Description</label>
              <Textarea value={shopForm.description} onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })} placeholder="Décrivez votre boutique..." rows={3} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Catégorie de boutique</label>
              <select
                value={shopForm.businessCategory}
                onChange={(e) => setShopForm({ ...shopForm, businessCategory: e.target.value })}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">— Choisir —</option>
                {SHOP_BUSINESS_CATEGORIES.map((key) => (
                  <option key={key} value={key}>
                    {SHOP_BUSINESS_CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                L&apos;agent IA adapte la prospection (mode, chaussures, alimentation…).
              </p>
            </div>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 cursor-pointer">
              <input
                type="checkbox"
                checked={shopForm.aiAutopilot}
                onChange={(e) => setShopForm({ ...shopForm, aiAutopilot: e.target.checked })}
                className="rounded"
              />
              <div>
                <p className="text-sm font-medium">Boutique autonome (agent commercial)</p>
                <p className="text-xs text-muted-foreground">
                  Relance vos clients CRM et envoie les promos sur WhatsApp sans que vous soyez derrière l&apos;écran.
                </p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 cursor-pointer">
            <input type="checkbox" checked={shopForm.isPublished} onChange={(e) => setShopForm({ ...shopForm, isPublished: e.target.checked })} className="rounded" />
            <div>
              <p className="text-sm font-medium">Publier la boutique</p>
              <p className="text-xs text-muted-foreground">Rendre la boutique visible au public</p>
            </div>
          </label>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => setIsShopModalOpen(false)}>Annuler</Button>
            <Button type="submit" loading={savingShop}>{shopForm.id ? "Sauvegarder" : "Créer la boutique"}</Button>
          </div>
        </form>
      </Modal>

      {/* === PRODUCT MODAL === */}
      <Modal
        open={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        title={editingProductId ? "Modifier le produit" : "Nouveau produit"}
        size="xl"
      >
        <form onSubmit={submitProduct} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Désignation *</label>
              <Input value={productForm.title} onChange={(e) => setProductForm({ ...productForm, title: e.target.value })} required placeholder="Nom du produit" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">SKU</label>
              <Input value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} placeholder="REF-001" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Catégorie</label>
              <select
                value={productForm.categoryId}
                onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">— Aucune —</option>
                {flatCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            {tags.length > 0 && (
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium">Tags</label>
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => {
                    const checked = productForm.tagIds.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm cursor-pointer"
                        style={checked ? { borderColor: t.color, backgroundColor: `${t.color}22` } : {}}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setProductForm((p) => ({
                              ...p,
                              tagIds: checked
                                ? p.tagIds.filter((id) => id !== t.id)
                                : [...p.tagIds, t.id],
                            }))
                          }
                        />
                        {t.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Statut</label>
              <select value={productForm.status} onChange={(e) => setProductForm({ ...productForm, status: e.target.value })} className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="sale">En vente</option>
                <option value="free">Gratuit</option>
                <option value="out_of_stock">Rupture de stock</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Stock global</label>
              <Input type="number" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} placeholder="Illimité si vide — ignoré si tailles" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Prix</label>
              <Input type="number" step="0.01" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Prix promo</label>
              <Input type="number" step="0.01" value={productForm.promoPrice} onChange={(e) => setProductForm({ ...productForm, promoPrice: e.target.value })} placeholder="Optionnel" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-medium">Fin de la vente flash</label>
              <Input
                type="datetime-local"
                value={productForm.promoEndsAt}
                onChange={(e) => setProductForm({ ...productForm, promoEndsAt: e.target.value })}
              />
              <p className="text-[11px] text-muted-foreground">
                Un compte à rebours s&apos;affiche sur la vitrine tant que la promo est active.
              </p>
            </div>
          </div>

          <ProductVariantEditor
            sizesText={productForm.sizesText}
            colorsText={productForm.colorsText}
            variants={productForm.variants}
            presets={sizePresetsForCategory(selectedShop?.businessCategory)}
            onSizesText={(sizesText) => setProductForm((p) => ({ ...p, sizesText }))}
            onColorsText={(colorsText) => setProductForm((p) => ({ ...p, colorsText }))}
            onVariants={(variants) => setProductForm((p) => ({ ...p, variants }))}
          />

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Image mise en avant</label>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload([file], setUploadingFeatured, ([url]) => setProductForm((p) => ({ ...p, featuredImageUrl: url })));
              }}
            />
            {uploadingFeatured && <p className="text-xs text-muted-foreground">Upload en cours...</p>}
            {productForm.featuredImageUrl && (
              <div className="flex items-center gap-2">
                <img src={productForm.featuredImageUrl} alt="" className="h-16 w-16 rounded-lg object-cover border" />
                <Button type="button" variant="ghost" size="sm" onClick={() => setProductForm((p) => ({ ...p, featuredImageUrl: "" }))}>
                  <X className="h-4 w-4 mr-1" />Retirer
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Galerie photos</label>
            <Input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length) handleFileUpload(files, setUploadingGallery, (urls) => setProductForm((p) => ({ ...p, galleryImages: [...p.galleryImages, ...urls] })));
              }}
            />
            {uploadingGallery && <p className="text-xs text-muted-foreground">Upload en cours...</p>}
            {productForm.galleryImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {productForm.galleryImages.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url} alt="" className="h-16 w-16 rounded-lg object-cover border" />
                    <button
                      type="button"
                      onClick={() => setProductForm((p) => ({ ...p, galleryImages: p.galleryImages.filter((_, idx) => idx !== i) }))}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description</label>
            <Textarea value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} placeholder="Description du produit..." rows={3} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 cursor-pointer">
              <input type="checkbox" checked={productForm.allowNegotiation} onChange={(e) => setProductForm({ ...productForm, allowNegotiation: e.target.checked })} className="rounded" />
              <span className="text-sm">Négociation</span>
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 cursor-pointer">
              <input type="checkbox" checked={productForm.isPublished} onChange={(e) => setProductForm({ ...productForm, isPublished: e.target.checked })} className="rounded" />
              <span className="text-sm">Publié</span>
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 cursor-pointer">
              <input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })} className="rounded" />
              <span className="text-sm">
                Produit vedette
                {!selectedShop?.isCertified ? " (2 max, 12 si certifiée)" : " (12 max)"}
              </span>
            </label>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setIsProductModalOpen(false)}>Annuler</Button>
            <Button type="submit" loading={savingProduct}>
              {editingProductId ? "Sauvegarder" : "Ajouter le produit"}
            </Button>
          </div>
        </form>
      </Modal>

      <AiProductCreator
        open={isAiModalOpen}
        shopId={selectedShopId}
        onClose={() => setIsAiModalOpen(false)}
        onDraft={(payload) => {
          setEditingProductId(null);
          const sizes = payload.sizes ?? [];
          const colors = payload.colors ?? [];
          const matrix = cartesianVariants(sizes, colors);
          const { sizes: _s, colors: _c, ...rest } = payload;
          setProductForm({
            ...defaultProductForm,
            ...rest,
            sizesText: sizes.join(", "),
            colorsText: colors.join(", "),
            variants: matrix.map((row) => ({
              size: row.size,
              color: row.color,
              stock: "",
              sku: "",
            })),
          });
          setIsProductModalOpen(true);
          setError("");
        }}
      />
    </div>
  );
}
