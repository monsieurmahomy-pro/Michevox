import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_COOKIE_NAME = "michevox_token";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }
  return secret;
}

export function signAuthToken(payload: { userId: string; email: string; role: string }) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d", algorithm: "HS256" });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] }) as {
    userId: string;
    email: string;
    role: string;
    iat: number;
    exp: number;
  };
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(JWT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(JWT_COOKIE_NAME);
}

export const AUTH_COOKIE_NAME = JWT_COOKIE_NAME;
