MICHEVOX – AMÉLIORATION PREMIUM DE LA PLATEFORME
Tu es un Architecte Logiciel Principal (Principal Software Architect), Expert SaaS, Expert Fintech, Expert E-commerce, Expert UX/UI et Expert en systèmes multi-tenant.
Analyse l’intégralité du projet Michevox déjà existant dans le workspace et améliore l’application sans casser les fonctionnalités actuelles.
L’objectif n’est PAS de reconstruire l’application mais de la faire évoluer vers une plateforme Commerce OS africaine de niveau professionnel.
Avant toute modification :
•	analyser l’architecture actuelle ;
•	identifier les composants existants ;
•	détecter les duplications ;
•	améliorer le code sans régression ;
•	conserver les fonctionnalités déjà développées ;
•	améliorer progressivement la qualité du produit.
________________________________________
PRIORITÉ 1 : UX/UI PREMIUM
Améliorer profondément :
•	navigation ;
•	dashboard ;
•	responsive mobile ;
•	formulaires ;
•	onboarding ;
•	menus ;
•	filtres ;
•	tableaux ;
•	expérience utilisateur.
Créer :
•	Dashboard moderne inspiré de Stripe, Shopify et Linear.
•	Sidebar intelligente.
•	Navigation plus rapide.
•	Recherche globale.
•	Command Palette (CTRL + K).
•	Dark Mode complet.
•	Skeleton Loaders.
•	Empty States modernes.
•	Notifications temps réel.
•	Micro-interactions fluides.
L’interface doit être simple même pour un commerçant débutant.
________________________________________
PRIORITÉ 2 : MULTI-BOUTIQUES PROFESSIONNEL
Améliorer le système multi-tenant existant.
Chaque utilisateur peut :
•	gérer plusieurs boutiques ;
•	changer de boutique instantanément ;
•	isoler totalement les données ;
•	gérer des équipes différentes par boutique.
Ajouter :
•	sélecteur rapide de boutique ;
•	permissions par boutique ;
•	invitations collaborateurs ;
•	audit logs.
________________________________________
PRIORITÉ 3 : SYSTÈME FINANCIER MICHEVOX WALLET
Créer un véritable moteur financier interne.
Chaque boutique possède automatiquement :
Wallet Principal Wallet Bloqué (Escrow) Wallet Disponible Wallet Historique
Créer les modèles financiers nécessaires.
Exemple :
wallets wallet_transactions wallet_holds wallet_payouts commissions escrow_transactions
Toutes les opérations doivent être traçables.
Aucune suppression physique autorisée.
Utiliser uniquement :
•	statuts ;
•	historique ;
•	journalisation.
________________________________________
FONCTIONNEMENT DES VENTES
Lorsqu’une commande est payée :
1.	calculer automatiquement :
Commission Michevox = 5 %
Montant Boutique = 95 %
2.	Le montant boutique est placé dans Wallet Bloqué.
Exemple :
Produit = 1 000 000 GNF
Commission Michevox = 50 000 GNF
Montant Boutique = 950 000 GNF
950 000 GNF => Wallet Bloqué
50 000 GNF => Compte Commission Michevox
Le commerçant ne peut pas retirer les fonds bloqués.
________________________________________
LIBÉRATION AUTOMATIQUE DES FONDS
Créer un système intelligent de séquestre.
Les fonds passent de :
Wallet Bloqué vers Wallet Disponible
dans les cas suivants :
CAS 1
Le client confirme la réception.
Libération immédiate.
CAS 2
Un administrateur Michevox confirme la livraison.
Libération immédiate.
CAS 3
Expiration du délai de livraison.
Conakry :
3 jours après livraison marquée.
Intérieur du pays :
7 jours après livraison marquée.
Déblocage automatique.
Créer des tâches planifiées (Cron Jobs).
________________________________________
GESTION DES LITIGES
Créer un système de litiges.
Statuts :
PENDING UNDER_REVIEW RESOLVED REFUNDED
Si un litige est ouvert :
•	bloquer les fonds ;
•	suspendre la libération automatique ;
•	permettre l’intervention d’un administrateur.
Créer un centre de résolution.
________________________________________
RETRAITS (PAYOUTS)
Le commerçant peut demander un retrait uniquement depuis :
Wallet Disponible.
Méthodes :
•	Orange Money ;
•	MTN Money ;
•	Wave ;
•	autres méthodes via LengoPay.
Statuts :
PENDING PROCESSING PAID FAILED REJECTED
Ajouter :
•	montant minimum de retrait ;
•	vérification KYC ;
•	historique complet.
________________________________________
DASHBOARD FINANCIER
Créer un espace Finances.
Afficher :
•	Solde disponible ;
•	Solde bloqué ;
•	Revenus totaux ;
•	Commissions ;
•	Retraits ;
•	Historique détaillé.
Ajouter :
•	graphiques ;
•	filtres ;
•	export Excel ;
•	export PDF.
________________________________________
CRM ET VENTES
Améliorer :
•	Pipeline Kanban.
•	Historique client.
•	Segmentation.
•	Tags.
•	Score automatique.
Ajouter :
•	suggestions IA ;
•	relances automatiques ;
•	rappels commerciaux.
________________________________________
WHATSAPP COMMERCE
Améliorer :
•	Inbox collaborative.
•	Attribution agents.
•	Réponses rapides.
•	Templates.
•	Messages automatisés.
Ajouter :
•	génération IA des réponses ;
•	détection d’intention ;
•	recommandations produits.
________________________________________
ANALYTICS
Créer :
•	prévisions ventes ;
•	prévisions revenus ;
•	analyse IA ;
•	scoring boutiques.
Afficher :
•	Top produits.
•	Taux conversion.
•	Taux livraison.
•	Taux litiges.
•	Revenus Michevox.
________________________________________
PERFORMANCE
Améliorer :
•	cache Redis ;
•	lazy loading ;
•	optimisation images ;
•	requêtes Prisma ;
•	websocket temps réel.
Réduire le temps de chargement.
________________________________________
SÉCURITÉ
Ajouter :
•	RBAC complet ;
•	permissions granulaires ;
•	audit logs ;
•	journal financier ;
•	protection API ;
•	chiffrement données sensibles.
Toutes les opérations financières doivent être auditables.
________________________________________
RÉSULTAT ATTENDU
Michevox doit devenir :
•	une plateforme Commerce OS africaine ;
•	un constructeur de boutiques ;
•	un CRM intelligent ;
•	une plateforme WhatsApp Commerce ;
•	une plateforme financière sécurisée ;
•	un SaaS premium de niveau international.
L’amélioration doit être réalisée en respectant l’architecture existante et en privilégiant la qualité du code, la scalabilité, la maintenabilité et l’expérience utilisateur.
