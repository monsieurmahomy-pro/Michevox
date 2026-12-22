# Politique de vente et livraison — Michevox

Version publique : `/legal/marketplace`

## Résumé technique

| Étape | Comportement |
|--------|----------------|
| Paiement LengoPay | `holdEscrowFromPayment` → `lockedBalance` vendeur + plateforme |
| Client confirme | `confirmCustomerDelivery` → statut `delivery_confirmed`, fonds **restent bloqués** |
| Admin valide | `POST /api/admin/escrow-orders/[id]/release` → `availableBalance` |
| Délai dépassé sans confirmation | Cron `POST /api/cron/escrow-auto-release` → libération `auto_timeout` |

## Délais

- **Conakry** : 3 jours (`deliveryZone = conakry`)
- **Intérieur** : 7 jours (`deliveryZone = interior`)

Date limite stockée dans `ShopOrder.escrowAutoReleaseAt`, calculée à partir de `paidAt`.

## Cron

```bash
curl -X POST https://votre-domaine.com/api/cron/escrow-auto-release \
  -H "Authorization: Bearer VOTRE_SCHEDULE_CRON_SECRET"
```

Recommandé : exécution toutes les heures.

## Variables

Voir `docs/WALLET_ESCROW.md` et `.env.example` (`SCHEDULE_CRON_SECRET`).
