# Michevox

**Faites travailler WhatsApp pour vous.**

Michevox est une application SaaS web moderne permettant de gérer, automatiser et exploiter WhatsApp directement depuis une interface graphique intuitive.

## Modèle économique

- **Accès plateforme** : gratuit (boutiques illimitées, CRM, WhatsApp, campagnes, etc.)
- **Revenu Michevox** : commission de **5 %** sur chaque vente en ligne (`PLATFORM_COMMISSION_RATE=0.05`)
- **Paiements** : fonds en escrow jusqu’à confirmation de livraison, puis crédit wallet vendeur (net) et plateforme (commission)

Scripts utiles : `npm run db:migrate-free-access` (anciens plans → free), `npm run test:wallet` (calcul commission).

## 🚀 Technologies

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: React Icons

## 📦 Installation

```bash
npm install
```

## 🏃 Développement

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000) dans votre navigateur.

## Administration plateforme

Espace réservé à l'équipe Michevox (rôle `admin`) :

- URL : [http://localhost:3000/kp-admin](http://localhost:3000/kp-admin)
- Modules : boutiques, commandes, escrow, transactions, retraits
- Les anciennes URLs `/dashboard/admin/*` redirigent automatiquement vers `/kp-admin`

Créer un compte admin (dev) :

```bash
npm run admin:create
# ou avec email / mot de passe personnalisés :
npm run admin:create -- votre@email.com VotreMotDePasse "Votre Nom"
```

Promouvoir un compte existant :

```bash
npm run set-admin -- votre@email.com
```

## Parcours client (marketplace)

- Inscription / connexion **sur la vitrine** de chaque boutique (`https://slug.michevox.com`)
- Compte obligatoire avant commande — sync automatique CRM (`source: shop`, stage: `new`)
- Espace membre : `https://slug.michevox.com/compte` (commandes, messages, remboursements)
- Les anciennes URLs `/shop/[slug]` redirigent automatiquement vers le sous-domaine
- Admin : `/kp-admin/customers`, `/kp-admin/refunds`, escrow par boutique dans `/kp-admin/shops`

## 🏗️ Structure du projet

```
Michevox/
├── app/              # Pages Next.js (App Router)
├── components/       # Composants React réutilisables
├── public/          # Assets statiques (logos, images)
├── styles/          # Styles globaux
└── lib/             # Utilitaires et helpers
```

## 📋 Roadmap

Voir `ROADMAP.md` pour le plan de développement détaillé.

## 🌐 Mise en production sous-domaines

La plateforme supporte les boutiques par sous-domaine (`slug.michevox.com`).

- Guide complet : `PRODUCTION_SUBDOMAIN_SETUP.md`
- Exemple Nginx : `deploy/nginx/michevox.conf`

En local, le mode `slug.localhost` est supporté par le middleware.

## 🎨 Design

- **Couleur principale**: #25D366 (vert WhatsApp)
- **Style**: Moderne, minimaliste, responsive
