import { getCurrentUserFromCookie } from "@/lib/current-user";

export async function requirePlatformAdmin() {
  const user = await getCurrentUserFromCookie();
  if (!user || user.role !== "admin") {
    return { user: null, error: "Accès réservé aux administrateurs Michevox" as const };
  }
  return { user, error: null };
}
