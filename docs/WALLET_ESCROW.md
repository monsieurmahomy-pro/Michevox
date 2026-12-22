# Wallet & Escrow — Michevox (Next.js / Prisma)

## Architecture

```
lib/wallet/
  constants.ts
  wallet-service.ts
  ledger-service.ts
  escrow-service.ts      # hold, confirm client, release admin/auto
  withdrawal-service.ts
lib/delivery-policy.ts   # Conakry 3j / intérieur 7j

app/api/
  payments/lengopay/webhook     → holdEscrowFromPayment
  public/orders/confirm-delivery → confirmCustomerDelivery (sans release)
  admin/escrow-orders/[id]/release → releaseEscrow (admin)
  cron/escrow-auto-release      → processAutoEscrowReleases
```

## Flux escrow (ventes boutique)

1. Client paie via LengoPay  
2. Webhook **ou** sync retour (`POST /api/payments/lengopay/sync` au `?paid=1`) → fonds en **`lockedBalance`** (vendeur net + commission plateforme)  
3. Client peut confirmer la réception (lien) → fonds **toujours bloqués**  
4. **Admin Michevox** valide → `locked` → `available`  
5. **OU** délai expiré sans confirmation client → libération automatique  

Délais : **3 jours** (Conakry), **7 jours** (intérieur). Voir `docs/POLITIQUE_VENTE_ET_LIVRAISON.md`.

## Buckets wallet

| Bucket | Usage |
|--------|--------|
| `available` | Retirable après déblocage admin ou auto |
| `locked` | Ventes payées en escrow |
| `pending` | Anciennes commandes (compatibilité release) |

## Variables d'environnement

```env
PLATFORM_COMMISSION_RATE=0.05
WALLET_MIN_WITHDRAWAL=5000
SCHEDULE_CRON_SECRET=...
LENGOPAY_WEBHOOK_SECRET=...
```

## Migration

```bash
npx prisma db push
npx prisma generate
```

## Tests

```bash
npm run test:wallet
```
