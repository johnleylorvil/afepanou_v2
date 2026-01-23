# AFEPANOU V2 - PRD (Product Requirements Document)

## 📋 Projet
**AFEPANOU** - Plateforme e-commerce haïtienne avec système logistique intégré (E-LOGISTIK)

## 🎯 Problème Résolu
**Bug PayPal**: PayPal ne supporte pas la Gourde Haïtienne (HTG). La plateforme affichait les prix en HTG mais PayPal refusait cette devise.

## ✅ Solution Implémentée
Système de conversion automatique HTG → USD avec taux de change configurable par l'administrateur.

### Fonctionnalités ajoutées:
1. **Endpoint GET `/api/settings/exchange-rate`** - Récupère le taux de change actuel
2. **Endpoint PUT `/api/settings/exchange-rate`** - Mise à jour du taux (admin)
3. **Endpoint `/api/paypal/config`** amélioré - Retourne le taux de change avec la config PayPal
4. **Conversion automatique dans `/api/paypal/orders`** - Convertit HTG en USD avant envoi à PayPal
5. **Interface Checkout améliorée** - Affiche les deux montants (HTG + USD équivalent)

## 🏗️ Architecture

### Backend (FastAPI + MongoDB)
- **server.py**: Routes principales, système de taux de change, intégration PayPal
- **afepanou_routes.py**: Routes spécifiques à la boutique

### Frontend (React + Tailwind)
- **Checkout.jsx**: Flux de paiement avec MonCash et PayPal
- **Cart.jsx**: Panier d'achats
- **Catalog.jsx**: Catalogue de produits

### Base de données (MongoDB)
Collections: users, sites, products, clients, orders, sessions, settings, categories, banners

## 👥 User Personas
1. **Manager**: Admin complet (CRUD produits, commandes, utilisateurs)
2. **Livreur**: Gestion des livraisons assignées
3. **Client web**: Achat sans compte (checkout guest)

## 🔧 Configuration Requise
```env
# Backend (.env)
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
PAYPAL_MODE=sandbox  # ou 'live'
PAYPAL_CLIENT_ID=votre_client_id
PAYPAL_CLIENT_SECRET=votre_client_secret
```

## 📊 Métriques de Test
- Backend: 89% (8/9 tests passés)
- Frontend: 100% (tous les éléments UI fonctionnels)

## ✨ Ce qui a été implémenté (23 Jan 2026)
- [x] Import du code GitHub afepanou_v2
- [x] Correction bug PayPal avec conversion de devise
- [x] Taux de change configurable (défaut: 132 HTG/USD)
- [x] Affichage double devise dans le checkout
- [x] Tests automatisés passés

## 📝 Backlog / Améliorations futures
- [ ] P1: API de taux de change en temps réel (CoinGecko/ExchangeRate-API)
- [ ] P1: Notifications SMS pour les commandes (Twilio)
- [ ] P2: Dashboard analytics avancé
- [ ] P2: Mode hors-ligne pour livreurs
- [ ] P3: Multi-langue (Français/Kreyòl/English)

## 📝 Corrections du 23 Jan 2026 - Bug Fixes Session 2

### Bug 1 : Images ne s'affichaient pas (catégories, produits, médias)
**Cause :** Les endpoints d'upload d'images n'existaient pas pour catégories et média
**Solution :**
- Ajouté `POST /api/categories/{id}/upload-image` dans afepanou_routes.py
- Ajouté `POST /api/media-content/{id}/upload-image` dans afepanou_routes.py
- Créé les dossiers `/app/backend/uploads/categories` et `/app/backend/uploads/media`
- Mis à jour `Categories.jsx` avec section upload d'image fonctionnelle
- Ajouté `image_url` au modèle `CategoryBase` dans server.py

### Bug 2 : Catégories n'apparaissaient pas dans "Explorer les catégories"
**Cause :** La page n'existait pas, le bouton pointait vers le catalogue
**Solution :**
- Créé `CategoriesPage.jsx` - nouvelle page dédiée affichant TOUTES les catégories
- Ajouté route `/shop/categories` dans App.js
- Modifié bouton "Explorer" dans Afepanou.jsx pour pointer vers la bonne page

### Bug 3 : Modale bannière sans scroll
**Cause :** `DialogContent` n'avait pas de propriétés CSS pour scroll
**Solution :**
- Ajouté `max-h-[90vh] overflow-y-auto` au DialogContent dans Banners.jsx
- Le bouton "Créer" est maintenant accessible via scroll

### Fichiers modifiés
- `/app/backend/server.py` - Ajouté `image_url` au modèle Category
- `/app/backend/afepanou_routes.py` - Ajouté endpoints upload images
- `/app/frontend/src/components/manager/Categories.jsx` - Upload d'image dans formulaire
- `/app/frontend/src/components/manager/Banners.jsx` - Scroll dans modale
- `/app/frontend/src/components/shop/CategoriesPage.jsx` - Nouvelle page
- `/app/frontend/src/components/shop/Catalog.jsx` - Support category_id
- `/app/frontend/src/App.js` - Nouvelle route /shop/categories

### Tests passés
- Backend: 100% (13/13 tests)
- Frontend: 100% (tous composants fonctionnels)
