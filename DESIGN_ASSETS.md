# 🎨 Assets de design - Michevox

## Logo

### Formats disponibles

1. **Logo complet (avec texte)**
   - Fichier : `public/logo.svg`
   - Dimensions : 200x60px
   - Usage : Header, navigation, documents

2. **Icône seule**
   - Fichier : `public/logo-icon.svg`
   - Dimensions : 100x100px
   - Usage : Favicon, app icon, favicon

### Spécifications du logo

- **Couleur principale :** #25D366 (vert WhatsApp)
- **Couleur secondaire :** #128C7E (vert foncé pour dégradé)
- **Style :** Moderne, minimaliste, inspiré de WhatsApp mais unique
- **Éléments :** Icône téléphone + bulle de chat + texte "Michevox"

### Génération PNG

Pour générer les fichiers PNG à partir des SVG, consultez `lib/logo-generator.md`

---

## Maquettes UI

### Écrans disponibles dans le code

Tous les écrans sont implémentés et fonctionnels. Pour créer des maquettes Figma/Canva :

#### 1. Landing Page
- **Route :** `/`
- **Composants :** Hero, Features, HowItWorks, Testimonials, Pricing, Footer
- **Couleurs :** #25D366 (primary), blanc, gris clair

#### 2. Connexion / Inscription
- **Routes :** `/login`, `/register`
- **Style :** Centré, formulaire épuré, fond dégradé
- **Couleurs :** Primary light (#DCF8C6), blanc, primary (#25D366)

#### 3. Dashboard
- **Route :** `/dashboard`
- **Composants :** Sidebar, Header, Stats cards, Quick actions, Recent messages
- **Layout :** Menu latéral fixe, contenu principal à droite

#### 4. Gestion des contacts
- **Route :** `/dashboard/contacts`
- **Composants :** Tableau de contacts, recherche, actions
- **Style :** Table responsive, tags colorés

#### 5. Messages
- **Route :** `/dashboard/messages`
- **Composants :** Liste conversations, zone de chat, composer
- **Style :** Split view, bulles de messages

#### 6. Statistiques
- **Route :** `/dashboard/stats`
- **Composants :** Stats cards, graphiques, tableaux
- **Style :** Dashboard analytique avec visualisations

---

## Guide pour créer des maquettes Figma

### 1. Configuration du projet Figma

1. Créer un nouveau fichier Figma
2. Définir les frames :
   - Desktop : 1920x1080px ou 1440x900px
   - Tablet : 768x1024px
   - Mobile : 375x812px (iPhone) ou 360x640px (Android)

### 2. Palette de couleurs

Créer un style de couleur dans Figma :

```
Primaire:
- #25D366 (vert WhatsApp)
- #128C7E (vert foncé)
- #DCF8C6 (vert clair)

Neutres:
- #1f2937 (texte principal)
- #6B7280 (texte secondaire)
- #F3F4F6 (fond)
- #FFFFFF (blanc)
```

### 3. Typographie

Styles de texte recommandés :

```
H1: 48px, Bold, #1f2937
H2: 36px, Bold, #1f2937
H3: 24px, Semibold, #1f2937
Body: 16px, Regular, #6B7280
Small: 14px, Regular, #6B7280
```

### 4. Composants réutilisables

Créer des composants pour :
- Boutons (primary, secondary, outline)
- Cartes (stats, messages, contacts)
- Inputs (text, textarea, select)
- Navigation (sidebar, header)

### 5. Export des maquettes

Pour chaque écran :
1. Sélectionner le frame
2. Export en PNG (2x pour haute résolution)
3. Nommer : `michevox-[nom-ecran]-[desktop|tablet|mobile].png`

---

## Guide pour créer des maquettes Canva

### 1. Configuration

1. Créer un nouveau design
2. Dimensions personnalisées :
   - Desktop : 1920x1080px
   - Tablet : 768x1024px
   - Mobile : 375x812px

### 2. Couleurs

Ajouter les couleurs personnalisées :
- #25D366 (vert principal)
- #128C7E (vert foncé)
- #DCF8C6 (vert clair)
- #1f2937 (texte)

### 3. Éléments de design

Utiliser :
- Formes géométriques pour les cartes
- Icônes de la bibliothèque Canva (rechercher "phone", "message", "chat")
- Polices : Montserrat, Inter, ou Arial

### 4. Export

Exporter en PNG haute résolution (300 DPI) pour chaque écran.

---

## Structure recommandée des fichiers

```
design-assets/
├── logo/
│   ├── logo.svg
│   ├── logo.png (400x120)
│   ├── logo-icon.svg
│   ├── logo-icon.png (100x100)
│   └── favicon.ico
├── screenshots/
│   ├── landing-page-desktop.png
│   ├── landing-page-mobile.png
│   ├── login-desktop.png
│   ├── dashboard-desktop.png
│   ├── contacts-desktop.png
│   ├── messages-desktop.png
│   └── stats-desktop.png
└── mockups/
    ├── figma/
    │   └── michevox-design.fig
    └── canva/
        └── michevox-design.canva
```

---

## Captures d'écran depuis le code

Pour générer des captures depuis l'application :

1. **Lancer l'application :**
   ```bash
   npm run dev
   ```

2. **Ouvrir dans le navigateur :** http://localhost:3000

3. **Capturer les écrans :**
   - Utiliser un outil de screenshot (Lightshot, Snagit, etc.)
   - Ou utiliser Playwright pour des captures automatisées :
   ```bash
   npm install -D @playwright/test
   npx playwright codegen localhost:3000
   ```

4. **Pages à capturer :**
   - `/` - Landing page
   - `/login` - Connexion
   - `/register` - Inscription
   - `/dashboard` - Dashboard
   - `/dashboard/contacts` - Contacts
   - `/dashboard/messages` - Messages
   - `/dashboard/stats` - Statistiques

---

## Ressources supplémentaires

### Icônes
- **React Icons :** Déjà intégré (Feather Icons)
- **Autres options :** Heroicons, Lucide Icons

### Images placeholder
- **Unsplash :** Pour images de fond
- **Pexels :** Pour photos d'équipe
- **Placeholder.com :** Pour placeholders

### Polices
- **Google Fonts :** Inter, Montserrat, Poppins
- **System fonts :** Arial, Segoe UI (déjà utilisé)

---

## Checklist de design

- [x] Logo SVG créé
- [x] Logo avec texte créé
- [x] Palette de couleurs définie
- [x] Landing page complète
- [x] Écran de connexion
- [x] Écran d'inscription
- [x] Dashboard principal
- [x] Gestion des contacts
- [x] Interface de messages
- [x] Page statistiques
- [ ] Maquettes Figma (à créer)
- [ ] Maquettes Canva (à créer)
- [ ] Captures d'écran haute résolution (à générer)

---

**Dernière mise à jour :** Décembre 2024

