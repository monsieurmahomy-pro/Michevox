-- AlterTable
ALTER TABLE "ShopProduct" ADD COLUMN "promoEndsAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ShopCoupon" ADD COLUMN "firstOrderOnly" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ShopProductReview" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "customerUserId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" TEXT,
    "imageUrl" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopProductReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopLoyaltyAccount" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "customerUserId" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopLoyaltyAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopAbandonedCart" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "customerUserId" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "itemsJson" TEXT NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reminderSentAt" TIMESTAMP(3),
    "recoveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopAbandonedCart_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopProductReview_productId_customerUserId_key" ON "ShopProductReview"("productId", "customerUserId");

-- CreateIndex
CREATE INDEX "ShopProductReview_shopId_productId_idx" ON "ShopProductReview"("shopId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopLoyaltyAccount_shopId_customerUserId_key" ON "ShopLoyaltyAccount"("shopId", "customerUserId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopAbandonedCart_shopId_customerUserId_key" ON "ShopAbandonedCart"("shopId", "customerUserId");

-- CreateIndex
CREATE INDEX "ShopAbandonedCart_shopId_recoveredAt_reminderSentAt_idx" ON "ShopAbandonedCart"("shopId", "recoveredAt", "reminderSentAt");

-- AddForeignKey
ALTER TABLE "ShopProductReview" ADD CONSTRAINT "ShopProductReview_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopProductReview" ADD CONSTRAINT "ShopProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "ShopProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopProductReview" ADD CONSTRAINT "ShopProductReview_customerUserId_fkey" FOREIGN KEY ("customerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopLoyaltyAccount" ADD CONSTRAINT "ShopLoyaltyAccount_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopLoyaltyAccount" ADD CONSTRAINT "ShopLoyaltyAccount_customerUserId_fkey" FOREIGN KEY ("customerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopAbandonedCart" ADD CONSTRAINT "ShopAbandonedCart_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopAbandonedCart" ADD CONSTRAINT "ShopAbandonedCart_customerUserId_fkey" FOREIGN KEY ("customerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
