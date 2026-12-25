import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";
import ContactForm from "@/components/legal/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contactez l’équipe Michevox pour un accompagnement, un litige boutique ou une question sur la plateforme.",
};

export default function ContactPage() {
  return (
    <LegalShell>
      <div className="mx-auto max-w-xl px-4 py-12">
        <p className="text-sm text-muted-foreground mb-6">
          <Link href="/">← Accueil</Link>
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Contact</h1>
        <p className="mt-2 text-muted-foreground">
          Une question sur Michevox, un litige boutique ou un besoin d&apos;accompagnement ?
          Écrivez-nous. Nous lisons chaque message.
        </p>
        <ContactForm />
      </div>
    </LegalShell>
  );
}
