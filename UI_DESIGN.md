# 🎨 Guide de design UI - Michevox

**Couleur principale :** #25D366 (vert WhatsApp)  
**Style :** Moderne, minimaliste, responsive

---

## 📱 Écrans UI créés

### 1. Écran de connexion / Inscription

**Fichiers :**
- `app/login/page.tsx`
- `app/register/page.tsx`
- `components/auth/LoginForm.tsx`
- `components/auth/RegisterForm.tsx`

**Caractéristiques :**
- Design centré et épuré
- Formulaire avec validation
- Lien vers inscription/connexion
- Fond dégradé avec couleur primaire
- Responsive mobile/desktop

**Couleurs utilisées :**
- Fond : Dégradé `from-primary-light via-white to-primary-light`
- Boutons : `#25D366` (primary)
- Texte : Gris foncé (#1f2937)

---

### 2. Dashboard principal

**Fichiers :**
- `app/dashboard/page.tsx`
- `components/dashboard/DashboardLayout.tsx`
- `components/dashboard/DashboardStats.tsx`
- `components/dashboard/QuickActions.tsx`
- `components/dashboard/RecentMessages.tsx`

**Caractéristiques :**
- Menu latéral fixe avec navigation
- Header avec recherche et profil
- Cartes de statistiques (4 métriques clés)
- Actions rapides (4 boutons principaux)
- Liste des messages récents
- Responsive avec menu hamburger mobile

**Composants :**
- **Sidebar :** Navigation principale, logo, déconnexion
- **Header :** Recherche, notifications, profil utilisateur
- **Stats cards :** Messages envoyés, contacts, conversations, taux de réponse
- **Quick actions :** Envoyer message, planifier, ajouter contact, voir conversations

---

### 3. Gestion des contacts WhatsApp

**Fichiers :**
- `app/dashboard/contacts/page.tsx`
- `components/contacts/ContactsList.tsx`

**Caractéristiques :**
- Tableau de contacts avec recherche
- Informations : Nom, téléphone, email, groupe, dernier contact
- Actions : Modifier, supprimer
- Avatars avec initiales
- Tags de groupes colorés
- Responsive avec scroll horizontal sur mobile

**Fonctionnalités :**
- Recherche de contacts
- Filtrage par groupe
- Tri des contacts
- Export (à venir)

---

### 4. Envoi et planification de messages

**Fichiers :**
- `app/dashboard/messages/page.tsx`
- `components/messages/MessagesList.tsx`
- `components/messages/MessageComposer.tsx`

**Caractéristiques :**
- Liste des conversations à gauche
- Zone de conversation à droite
- Composer avec pièces jointes et planification
- Bulles de messages (envoyés/reçus)
- Indicateurs de messages non lus
- Timestamps

**Fonctionnalités :**
- Envoi de messages texte
- Pièces jointes (à implémenter)
- Planification (à implémenter)
- Recherche de conversations
- Historique des messages

---

### 5. Écran statistiques / Reporting

**Fichiers :**
- `app/dashboard/stats/page.tsx`
- `components/stats/StatsOverview.tsx`
- `components/stats/StatsCharts.tsx`

**Caractéristiques :**
- 5 cartes de statistiques principales
- Graphiques en barres (messages sur 7 jours)
- Graphiques de taux de réponse
- Tableau de performance des campagnes
- Indicateurs de croissance (%)

**Métriques affichées :**
- Messages envoyés/reçus
- Contacts actifs
- Taux de réponse
- Temps moyen de réponse
- Performance des campagnes

---

## 🎨 Palette de couleurs

### Couleurs principales
```css
--primary: #25D366        /* Vert WhatsApp */
--primary-dark: #128C7E   /* Vert foncé */
--primary-light: #DCF8C6  /* Vert clair */
```

### Couleurs secondaires
- **Bleu :** `#3B82F6` (pour messages envoyés)
- **Vert :** `#10B981` (pour statistiques positives)
- **Violet :** `#8B5CF6` (pour conversations)
- **Orange :** `#F59E0B` (pour alertes)
- **Rose :** `#EC4899` (pour temps de réponse)

### Couleurs neutres
- **Gris foncé :** `#1f2937` (texte principal)
- **Gris moyen :** `#6B7280` (texte secondaire)
- **Gris clair :** `#F3F4F6` (fond)
- **Blanc :** `#FFFFFF` (fond cartes)

---

## 📐 Principes de design

### Typographie
- **Titres :** Font-bold, tailles 2xl à 5xl
- **Sous-titres :** Font-semibold, tailles xl à 2xl
- **Corps :** Font-normal, tailles sm à base
- **Famille :** System fonts (Arial, Segoe UI, Roboto)

### Espacement
- **Padding standard :** p-4, p-6, p-8
- **Marges :** mb-4, mb-6, mb-8
- **Gaps :** gap-4, gap-6, gap-8

### Bordures et ombres
- **Rayon :** rounded-lg, rounded-xl, rounded-2xl
- **Ombres :** shadow-sm, shadow-md, shadow-lg, shadow-xl
- **Bordures :** border, border-gray-200, border-gray-300

### Animations
- **Transitions :** transition, duration-300
- **Hover :** hover:bg-primary, hover:shadow-md
- **Animations :** Framer Motion pour entrées

---

## 📱 Responsive Design

### Breakpoints Tailwind
- **sm :** 640px (tablettes portrait)
- **md :** 768px (tablettes paysage)
- **lg :** 1024px (desktop)
- **xl :** 1280px (large desktop)

### Adaptations
- **Mobile :** Menu hamburger, colonnes empilées
- **Tablette :** 2 colonnes, menu latéral réduit
- **Desktop :** 3-4 colonnes, menu latéral complet

---

## 🖼️ Maquettes disponibles

Tous les écrans sont implémentés et fonctionnels dans le code. Pour générer des captures d'écran :

1. Lancer l'application : `npm run dev`
2. Naviguer vers les différentes pages
3. Capturer les écrans avec un outil de screenshot

### Pages disponibles :
- `/` - Landing page
- `/login` - Connexion
- `/register` - Inscription
- `/dashboard` - Dashboard principal
- `/dashboard/contacts` - Gestion des contacts
- `/dashboard/messages` - Messages
- `/dashboard/stats` - Statistiques

---

## 🎯 Prochaines étapes UI

### Améliorations à venir
1. **Mode sombre** - Toggle dark/light mode
2. **Animations avancées** - Micro-interactions
3. **Onboarding** - Guide pour nouveaux utilisateurs
4. **Notifications** - Badge et centre de notifications
5. **Personnalisation** - Thèmes et couleurs personnalisables

### Composants à créer
- Modal de confirmation
- Dropdown menus
- Tooltips
- Loading states
- Empty states
- Error states

---

**Dernière mise à jour :** Décembre 2024

