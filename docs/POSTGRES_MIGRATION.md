# Migration PostgreSQL Michevox

Michevox utilise SQLite en développement, mais la production doit utiliser PostgreSQL
pour supporter les écritures concurrentes liées aux commandes, wallets, webhooks et
escrow.

## Objectifs

- Remplacer `provider = "sqlite"` par `provider = "postgresql"` dans `prisma/schema.prisma`.
- Définir `DATABASE_URL` vers une base PostgreSQL managée ou serveur.
- Générer une migration Prisma propre.
- Vérifier les flux critiques : création boutique, commande, paiement, wallet, webhook.

## Étapes Recommandées

1. Sauvegarder la base actuelle.
2. Créer une base PostgreSQL dédiée.
3. Mettre à jour `DATABASE_URL` :

```env
DATABASE_URL="postgresql://user:password@host:5432/michevox"
```

4. Modifier le datasource Prisma :

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

5. Créer la migration :

```bash
npx prisma migrate dev --name init_postgres
```

6. En production :

```bash
npx prisma migrate deploy
npx prisma generate
```

## Point À Planifier

Les montants financiers sont actuellement en `Float`. Pour une production fintech,
prévoir une migration vers `Decimal` ou vers des entiers en plus petite unité
monétaire, afin d’éviter les erreurs d’arrondi.
