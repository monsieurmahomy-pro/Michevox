import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { uploadToCloudinary } from "@/lib/cloudinary-upload";
import { isAllowedImageBytes } from "@/lib/image-sniff";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const limited = rateLimit(`upload:${currentUser.userId}:${getRequestIp(request)}`, 30, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop d'uploads. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  try {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((item) => item instanceof File) as File[];

    if (files.length === 0) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES} fichiers par upload` },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: "Type de fichier non autorisé. Utilisez JPG, PNG, WebP ou GIF." },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: "Chaque fichier doit faire 5 Mo maximum" },
          { status: 400 }
        );
      }
      const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!isAllowedImageBytes(header, file.type)) {
        return NextResponse.json(
          { error: "Fichier image invalide ou falsifié." },
          { status: 400 }
        );
      }
    }

    const folder = "michevox/products";

    const uploaded = await Promise.all(
      files.map(async (file) => {
        const { secureUrl } = await uploadToCloudinary(file, folder);
        return secureUrl;
      })
    );

    return NextResponse.json({ urls: uploaded });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur upload";
    const status =
      message.includes("manquant") || message.includes("non configuré")
        ? 400
        : 500;
    return NextResponse.json(
      { error: status === 500 ? "Erreur upload" : message },
      { status }
    );
  }
}
