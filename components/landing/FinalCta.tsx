import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FinalCta() {
  return (
    <section className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary to-emerald-800 px-6 py-12 text-center text-white shadow-xl md:px-16 md:py-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Prêt à vendre en ligne dès aujourd&apos;hui ?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-white/90 text-lg">
            Créez votre boutique Michevox gratuitement. Vous ne payez que 5&nbsp;%
            quand un client paie réellement.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              size="xl"
              className="bg-white text-emerald-800 hover:bg-white/90"
              asChild
            >
              <Link href="/register">
                Créer ma boutique — c&apos;est gratuit
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              size="xl"
              variant="outline"
              className="border-white/70 bg-transparent text-white hover:bg-white/10"
              asChild
            >
              <Link href="/boutiques">
                <Store className="mr-2 h-5 w-5" />
                Voir les boutiques
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
