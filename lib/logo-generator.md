# Instructions pour générer le logo PNG

Le logo Michevox est disponible en format SVG dans :
- `public/logo.svg` (logo complet avec texte)
- `public/logo-icon.svg` (icône seule)

## Conversion SVG vers PNG

Pour générer les fichiers PNG à partir des SVG, vous pouvez utiliser :

### Option 1 : En ligne
- [CloudConvert](https://cloudconvert.com/svg-to-png)
- [Convertio](https://convertio.co/svg-png/)

### Option 2 : Outils en ligne de commande
```bash
# Avec Inkscape
inkscape public/logo.svg --export-filename=public/logo.png --export-width=400

# Avec ImageMagick
convert -background none -density 300 public/logo.svg public/logo.png
```

### Option 3 : Node.js
```bash
npm install -g svg2png-cli
svg2png public/logo.svg --output public/logo.png --width 400
```

## Tailles recommandées

- **Logo complet :** 400x120px (pour header)
- **Icône :** 100x100px (pour favicon)
- **Icône carrée :** 512x512px (pour app stores)

## Couleurs

- **Primaire :** #25D366 (vert WhatsApp)
- **Fond :** Transparent
- **Texte :** #1f2937 (gris foncé)

