# Production Setup - Subdomain Shops

This guide enables storefronts like `tina.michevox.com` using your existing middleware rewrite logic.

## 1) Domaine `michevox.com`

Le domaine doit d'abord être acheté ou rattaché chez un registrar/DNS provider
(Cloudflare, OVH, Namecheap, Gandi, etc.). Depuis ce panneau DNS, pointez le
domaine vers l'adresse IP publique du serveur qui héberge l'application.

Valeurs attendues :

- Domaine racine : `michevox.com`
- Domaine `www` : `www.michevox.com`
- Sous-domaines boutiques : `*.michevox.com`

## 2) DNS Configuration

In your DNS provider:

- Add root record:
  - Type: `A`
  - Host: `@`
  - Value: `<YOUR_SERVER_IP>`
- Add wildcard record:
  - Type: `A`
  - Host: `*`
  - Value: `<YOUR_SERVER_IP>`
- Optional:
  - Type: `A`
  - Host: `www`
  - Value: `<YOUR_SERVER_IP>`

After propagation, these should resolve:

- `michevox.com`
- `www.michevox.com`
- `tina.michevox.com` (and any other slug)

Verification:

```bash
nslookup michevox.com
nslookup www.michevox.com
nslookup tina.michevox.com
```

## 3) Environment Variables

Set these on production:

```env
NODE_ENV=production
SHOP_ROOT_DOMAIN=michevox.com
JWT_SECRET=<strong-secret>
DATABASE_URL=<production-db-url>
SCHEDULE_CRON_SECRET=<strong-secret>
WHATSAPP_ACCESS_TOKEN=<meta-token>
WHATSAPP_PHONE_NUMBER_ID=<meta-phone-number-id>
WHATSAPP_API_VERSION=v20.0
```

Important:

- `SHOP_ROOT_DOMAIN` must match the parent domain you use in DNS.
- Keep all secrets private and rotate exposed tokens.

## 4) Nginx Reverse Proxy

Use `deploy/nginx/michevox.conf` as your baseline config.

It already includes:

- wildcard `server_name *.michevox.com`
- HTTPS redirect
- proxy to Next.js (`127.0.0.1:3000`)
- websocket headers for dev/runtime compatibility

Install on server:

```bash
sudo cp deploy/nginx/michevox.conf /etc/nginx/sites-available/michevox.conf
sudo ln -s /etc/nginx/sites-available/michevox.conf /etc/nginx/sites-enabled/michevox.conf
sudo nginx -t
sudo systemctl reload nginx
```

## 5) SSL Certificates (Wildcard)

You need SSL that covers `*.michevox.com`.

Recommended options:

- DNS challenge with Let's Encrypt wildcard cert
- Cloudflare Origin Certificate (if behind Cloudflare)
- Commercial wildcard certificate

For Let's Encrypt wildcard, use DNS challenge with your DNS provider plugin.

Example manual DNS challenge:

```bash
sudo certbot certonly \
  --manual \
  --preferred-challenges dns \
  -d michevox.com \
  -d "*.michevox.com"
```

Certbot will ask you to create a TXT record like:

```text
_acme-challenge.michevox.com TXT <value-from-certbot>
```

After validation, the Nginx config expects:

```text
/etc/letsencrypt/live/michevox.com/fullchain.pem
/etc/letsencrypt/live/michevox.com/privkey.pem
```

Then reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 6) Cloudinary Upload Preset

Michevox expects an unsigned Cloudinary upload preset named:

```env
CLOUDINARY_UPLOAD_PRESET="michevox_unsigned"
```

You can create it from the Cloudinary dashboard:

1. Open Cloudinary Console → Settings → Upload.
2. Add upload preset.
3. Set the preset name to `michevox_unsigned`.
4. Set signing mode to `Unsigned`.
5. Save.

Or use the project script after setting `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLOUDINARY_UPLOAD_PRESET` in
`.env`:

```bash
npm run cloudinary:preset
```

The app stores uploads under `michevox/products` and `michevox/messages`.

## 7) App Deployment (Node + Next.js)

On the server:

```bash
npm install
npx prisma migrate deploy
npm run build
npm run start
```

Run with a process manager (`pm2`, `systemd`, Docker, etc.).

## 8) Verification Checklist

Test these URLs:

- `https://michevox.com` -> landing page
- `https://michevox.com/dashboard` -> login redirect if unauthenticated
- `https://tina.michevox.com` -> rewrites to shop slug `tina`
- `https://unknownslug.michevox.com` -> should show not found storefront

Also test uploads after Cloudinary setup:

- Upload a product image from the dashboard.
- Upload an image/document from the message composer.
- Confirm files appear in Cloudinary under `michevox/`.

## 9) Local Subdomain Testing

You can test with:

- `tina.localhost` (already supported in middleware)
- hosts file mapping for local aliases if needed

Example:

- `127.0.0.1 tina.localhost`

Then open `http://tina.localhost:3000`.

## 10) Next Step - Payments with LengoPay

Planned implementation (next phase):

- LengoPay checkout/session API integration
- payment webhook endpoint (status sync)
- order state transitions:
  - `pending` -> `paid` / `failed`
- payment references stored on `ShopOrder`

This keeps the storefront ready for paid and free products.
