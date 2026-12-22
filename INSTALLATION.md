# 🚀 Guide d'installation - Michevox

## Prérequis

- **Node.js** : Version 18.x ou supérieure
- **npm** : Version 9.x ou supérieure (ou yarn/pnpm)
- **Git** : Pour cloner le repository

## Installation

### 1. Cloner le projet (si applicable)

```bash
git clone <repository-url>
cd Michevox
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration de l'environnement

Créez un fichier `.env.local` à la racine du projet :

```env
# Base de données (à configurer selon votre choix)
DATABASE_URL="postgresql://user:password@localhost:5432/michevox"

# JWT Secret
JWT_SECRET="votre-secret-jwt-tres-securise"

# WhatsApp Business API
WHATSAPP_API_URL="https://graph.facebook.com/v18.0"
WHATSAPP_ACCESS_TOKEN="votre-token-whatsapp"

# Modèle économique (accès gratuit, commission sur ventes)
PLATFORM_COMMISSION_RATE="0.05"
NEXT_PUBLIC_PLATFORM_COMMISSION_RATE="0.05"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="votre-secret-nextauth"

# Email (optionnel)
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_USER="your-email@example.com"
SMTP_PASSWORD="your-password"
```

### 4. Lancer l'application en développement

```bash
npm run dev
```

L'application sera accessible sur [http://localhost:3000](http://localhost:3000)

## Scripts disponibles

- `npm run dev` - Lance le serveur de développement
- `npm run build` - Compile l'application pour la production
- `npm run start` - Lance le serveur de production
- `npm run lint` - Vérifie le code avec ESLint

## Structure du projet

```
Michevox/
├── app/                    # Pages Next.js (App Router)
│   ├── page.tsx           # Landing page
│   ├── login/             # Page de connexion
│   ├── register/          # Page d'inscription
│   └── dashboard/         # Pages du dashboard
│       ├── page.tsx       # Dashboard principal
│       ├── contacts/      # Gestion des contacts
│       ├── messages/      # Messages
│       └── stats/         # Statistiques
├── components/            # Composants React
│   ├── landing/          # Composants landing page
│   ├── auth/             # Composants authentification
│   ├── dashboard/        # Composants dashboard
│   ├── contacts/         # Composants contacts
│   ├── messages/         # Composants messages
│   └── stats/            # Composants statistiques
├── public/               # Assets statiques
│   ├── logo.svg          # Logo SVG
│   └── logo-icon.svg     # Icône SVG
├── lib/                  # Utilitaires et helpers
├── styles/               # Styles globaux
└── package.json          # Dépendances
```

## Prochaines étapes

1. **Configurer la base de données** - Voir `ROADMAP.md` pour les détails
2. **Intégrer WhatsApp Business API** - Configurer les credentials
3. **Mettre en place l'authentification** - NextAuth.js ou solution personnalisée
4. **Déployer** - Vercel, Railway, ou AWS

## Support

Pour toute question, consultez :
- `README.md` - Documentation générale
- `ROADMAP.md` - Plan de développement
- `UI_DESIGN.md` - Guide de design

---

**Bon développement ! 🎉**

