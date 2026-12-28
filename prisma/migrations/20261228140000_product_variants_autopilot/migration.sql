-- AlterTable
ALTER TABLE "Shop" ADD COLUMN "businessCategory" TEXT;
ALTER TABLE "Shop" ADD COLUMN "aiAutopilot" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ShopProduct" ADD COLUMN "promoAnnouncedAt" TIMESTAMP(3);
ALTER TABLE "ShopProduct" ADD COLUMN "hasVariants" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ShopOrderItem" ADD COLUMN "variantId" TEXT;
ALTER TABLE "ShopOrderItem" ADD COLUMN "sizeSnapshot" TEXT;
ALTER TABLE "ShopOrderItem" ADD COLUMN "colorSnapshot" TEXT;
ALTER TABLE "ShopOrderItem" ADD COLUMN "skuSnapshot" TEXT;

-- CreateTable
CREATE TABLE "ShopProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "size" TEXT NOT NULL DEFAULT '',
    "color" TEXT NOT NULL DEFAULT '',
    "sku" TEXT,
    "stock" INTEGER,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopProductVariant_productId_size_color_key" ON "ShopProductVariant"("productId", "size", "color");
CREATE INDEX "ShopProductVariant_productId_isActive_idx" ON "ShopProductVariant"("productId", "isActive");
CREATE INDEX "ShopOrderItem_variantId_idx" ON "ShopOrderItem"("variantId");

-- AddForeignKey
ALTER TABLE "ShopProductVariant" ADD CONSTRAINT "ShopProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "ShopProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShopOrderItem" ADD CONSTRAINT "ShopOrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ShopProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
