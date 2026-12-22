import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "XOF") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

/** Extrait les N premiers mots — catalogues et vues liste. La fiche détail garde le texte entier. */
export function excerptWords(text: string | null | undefined, maxWords = 20): string {
  if (!text) return "";
  const normalized = text
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return "";
  const words = normalized.split(" ").filter(Boolean);
  const sliced = words.slice(0, maxWords).join(" ");
  const truncated = words.length > maxWords ? `${sliced}…` : sliced;
  const maxChars = 140;
  if (truncated.length <= maxChars) return truncated;
  return `${truncated.slice(0, maxChars - 1).trim()}…`;
}
