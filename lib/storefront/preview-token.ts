import { SignJWT, jwtVerify } from "jose";

const PREVIEW_TTL = "2h";

function secretKey() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error("JWT_SECRET manquant");
  return new TextEncoder().encode(secret);
}

export async function signShopPreviewToken(shopId: string, userId: string) {
  return new SignJWT({ shopId, userId, purpose: "shop-preview" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(PREVIEW_TTL)
    .sign(secretKey());
}

export async function verifyShopPreviewToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (payload.purpose !== "shop-preview") return null;
    const shopId = String(payload.shopId ?? "");
    const userId = String(payload.userId ?? "");
    if (!shopId || !userId) return null;
    return { shopId, userId };
  } catch {
    return null;
  }
}
