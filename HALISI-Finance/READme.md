# Halisi Finance

Application mobile de démonstration destinée aux étudiants pour présenter un projet et préparer une demande de financement. L’interface est en français et l’application utilise Expo/React Native.

> **Prototype uniquement :** les données affichées sont fictives ou indicatives. Une évaluation ne constitue ni une offre, ni une approbation ou un refus de prêt.

## Contenu du dépôt

| Dossier/fichier | Rôle |
| --- | --- |
| `frontend/` | Application Expo pour Android, iOS et web; mode mock actif sans fichier `.env`. |
| `proxy/` | Proxy Express pour les appels HALISI réels; la clé reste côté serveur. |
| `backend/` | API FastAPI de démonstration, modèles SQLAlchemy, migrations Alembic et tests. |
| `halisi.ts` | Exemple de requêtes et de réponses de l’API HALISI. |
| `Halisi_Finance_API_Guide_FR_Lubumbashi.pdf` | Guide de référence de l’API fournisseur. |

## Démarrer l’application

```bash
cd HALISI-Finance/frontend
npm ci
npm start
```

Scannez le QR code avec Expo Go ou appuyez sur `a` pour lancer un émulateur Android. Les commandes `npm run android`, `npm run ios` et `npm run web` sont aussi disponibles; iOS local nécessite macOS et Xcode.

Sans `frontend/.env`, l’application utilise les scénarios mock et conserve projets et demandes sur l’appareil. Le parcours web permet de présenter l’interface sans caméra; les selfies réels nécessitent un téléphone ou un émulateur compatible.

## Appels HALISI réels

Les appels réels passent par le proxy Express. Il faut une clé API de test active fournie par HALISI; sans cette clé, l’application ne peut pas joindre le vrai service. Ne mettez jamais cette clé dans le frontend ni dans une variable `EXPO_PUBLIC_*` : ces valeurs sont intégrées à l’application.

### 1. Configurer et lancer le proxy

Depuis la racine du dépôt, installez les dépendances et créez le fichier local de configuration :

```bash
cd HALISI-Finance/proxy
npm ci
cp .env.example .env
```

Ouvrez `proxy/.env` et remplacez la valeur de démonstration par la clé obtenue auprès de HALISI :

```dotenv
HALISI_API_KEY=votre_cle_API_HALISI
PORT=8787
```

Le proxy utilise `https://api.halisi.ai/v1` par défaut. Si HALISI vous a fourni une autre URL, ajoutez-la à `proxy/.env` :

```dotenv
HALISI_API_BASE_URL=https://adresse-fournie-par-halisi
```

Démarrez le proxy et laissez ce terminal ouvert :

```bash
npm start
```

### 2. Activer les vrais appels dans l’application

Dans `frontend/.env` (copiez `frontend/.env.example` si le fichier n’existe pas), mettez :

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://localhost:8787
EXPO_PUBLIC_USE_MOCK=false
EXPO_PUBLIC_USE_BACKEND=false
```

`EXPO_PUBLIC_USE_BACKEND` concerne uniquement la sauvegarde des profils, projets et demandes dans FastAPI; il n’est pas nécessaire pour activer les API HALISI. Redémarrez Expo après toute modification de `.env` :

```bash
cd HALISI-Finance/frontend
npm ci
npm start
```

Sur un téléphone physique, remplacez `localhost` dans `EXPO_PUBLIC_API_BASE_URL` par l’adresse IP locale de l’ordinateur (par exemple `http://192.168.1.25:8787`) et vérifiez que les deux appareils sont sur le même réseau. Pour un déploiement accessible sur Internet, hébergez le proxy derrière HTTPS et utilisez l’URL HTTPS; ne publiez pas le proxy en HTTP.

L’application envoie les requêtes `POST /biometric-enrollment`, `POST /biometric-verification` et `POST /credit-risk-assessment` au proxy, qui ajoute la clé HALISI côté serveur. Les selfies sont préparés en JPEG carré de 640 px et envoyés en Base64; l’application ne conserve pas les images. Les réponses réelles dépendent d’une clé et d’un accès HALISI valides.

## Backend FastAPI

Le backend gère les profils, projets et demandes avec persistance SQLite et migrations Alembic. Suivez [backend/README.md](backend/README.md) pour l’installation, le lancement et les routes. La documentation interactive est disponible sur `/docs`.

Pour connecter le frontend, définissez `EXPO_PUBLIC_USE_BACKEND=true` et `EXPO_PUBLIC_BACKEND_URL` dans `frontend/.env`. Les données sont alors stockées dans FastAPI; le mode local reste disponible avec `false`.

**Limite importante :** les profils backend ne sont pas protégés par authentification ou autorisation. Utilisez ce backend uniquement pour une démonstration locale, sans données réelles, et ne l’exposez pas publiquement.

## Fonctionnalités livrées

- Accueil, création de profil et consentement biométrique explicite.
- Inscription et vérification faciales via le fournisseur ou les mocks.
- Création de projets et sauvegarde locale ou via le backend.
- Questionnaire de dix questions, résultat indicatif et soumission de demande.
- Suivi des demandes et scénarios de démonstration couvrant les principaux cas.
- États de chargement, erreurs avec reprise, validation des entrées et interfaces accessibles au clavier et aux technologies d’assistance.

## Comprendre le code

Le parcours est piloté par `frontend/App.tsx`. La variable `screen` indique l’écran courant; les fonctions comme `saveNewProject`, `requestAssessment` et `submitOffer` traitent les actions de l’utilisateur, puis mettent à jour l’écran et affichent une erreur ou un état de chargement si nécessaire.

Les services séparent l’interface des appels et du stockage :

- `frontend/src/services/halisi/` prépare les trois appels au fournisseur. Le client n’ajoute aucune clé secrète; il envoie les requêtes au proxy.
- `proxy/server.js` vérifie la configuration, applique la liste CORS et transmet uniquement les routes HALISI prévues en ajoutant la clé côté serveur.
- `frontend/src/services/backend.ts` convertit les réponses FastAPI vers les modèles employés par l’application.
- `frontend/src/storage/local.ts` stocke projets et demandes sur l’appareil; `frontend/src/storage/secure.ts` garde les identifiants biométriques dans SecureStore.
- `backend/app/` contient les routes, modèles, schémas de validation et accès à la base; `backend/migrations/` décrit l’évolution du schéma SQLite.

Pour présenter l’application sans services externes, gardez `EXPO_PUBLIC_USE_MOCK=true` et `EXPO_PUBLIC_USE_BACKEND=false`. Les valeurs de `frontend/.env.example` montrent la configuration des appels réels via proxy; le backend FastAPI s’active séparément avec `EXPO_PUBLIC_USE_BACKEND=true`.

## Vérification

Depuis `HALISI-Finance/frontend`, lancez `npx tsc --noEmit` pour vérifier le typage. Le projet ne dispose pas encore de configuration ESLint. Les tests backend se lancent avec `pytest` depuis `HALISI-Finance/backend`.

Les fichiers `.env` sont locaux et ne doivent pas être commités. N’utilisez que des images de test avec consentement. Le prototype ne remplace pas un backend de production, une politique de confidentialité ou une décision de crédit conforme.
