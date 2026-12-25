import Link from "next/link";
import BrandLogo from "@/components/brand/BrandLogo";

const footerLinks = {
  Produit: [
    { label: "Accueil", href: "/" },
    { label: "Marketplace", href: "/marketplace" },
    { label: "Boutiques", href: "/boutiques" },
    { label: "Fonctionnalités", href: "/#features" },
    { label: "Tarifs", href: "/#pricing" },
  ],
  Support: [
    { label: "Comment ça marche", href: "/#how-it-works" },
    { label: "Contact", href: "/contact" },
    { label: "Vente & livraison", href: "/legal/marketplace" },
    { label: "Cookies", href: "/legal/cookies" },
  ],
  Légal: [
    { label: "Confidentialité", href: "/legal/confidentialite" },
    { label: "Conditions", href: "/legal/cgu" },
    { label: "Mentions légales", href: "/legal/mentions" },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <BrandLogo className="mb-4" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              La plateforme intelligente de commerce et de communication pour l'Afrique.
            </p>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="font-semibold text-sm mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Michevox. Tous droits réservés.
          </p>
          <p className="text-xs text-muted-foreground">
            Conçu avec passion pour l'Afrique
          </p>
        </div>
      </div>
    </footer>
  );
}
