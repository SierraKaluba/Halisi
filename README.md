# Halisi Finance

Application mobile de démonstration pour présenter un projet d’entreprise et préparer une demande de financement. L’interface est en français et l’application utilise Expo/React Native. Le prototype propose une inscription biométrique, un questionnaire d’évaluation indicative et le suivi local des demandes.

> **Prototype uniquement :** les données affichées sont fictives ou indicatives. Une évaluation ne constitue ni une offre, ni une approbation ou un refus de prêt.

## Contenu du dépôt

| Dossier/fichier | Rôle |
| --- | --- |
| `HALISI-Finance/frontend/` | Application Expo pour Android, iOS et web. Le mode mock est activé par défaut. |
| `HALISI-Finance/proxy/` | Proxy Express facultatif qui garde la clé HALISI côté serveur. |
| `HALISI-Finance/backend/` | Emplacement prévu pour le backend du produit. Il ne contient actuellement que `requirements.txt` : aucune API FastAPI applicative n’est encore implémentée. |
| `HALISI-Finance/halisi.ts` | Exemple de requêtes et de réponses de l’API HALISI. |
| `HALISI-Finance/Halisi_Finance_API_Guide_FR_Lubumbashi.pdf` | Guide de référence de l’API fournisseur. |
| `HALISI-Finance/Architecture.png` | Schéma d’architecture fourni. |

## Prérequis

- Git pour cloner le dépôt.
- Node.js LTS et npm pour le frontend et le proxy. Vérifiez avec `node --version` et `npm --version`.
- Expo Go sur un téléphone pour essayer rapidement l’application, ou Android Studio/émulateur Android. Xcode est nécessaire pour créer une application iOS localement sur macOS.
- Python 3.11 ou ultérieur uniquement si vous travaillez sur le futur backend Python.
- Une clé API HALISI uniquement pour tester les appels réels. Elle ne doit jamais être partagée ni ajoutée à Git.

## Installation du frontend

Depuis un terminal, à la racine du dépôt cloné :

```bash
cd HALISI-Finance/frontend
npm ci
npm start
```

Scannez le QR code avec Expo Go, ou appuyez sur `a` pour lancer un émulateur Android. Les commandes `npm run android`, `npm run ios` et `npm run web` sont également disponibles (iOS local requiert macOS et Xcode).

Le mode mock est activé par défaut : aucune clé API n’est nécessaire et les projets/demandes restent stockés sur l’appareil. Pour les fonctions caméra, utilisez un téléphone ou un émulateur compatible. Le parcours web n’offre pas les mêmes capacités biométriques.

## Essayer les appels API réels

L’application peut appeler directement le fournisseur pour un essai local, mais une clé intégrée dans une application mobile peut être extraite. Pour cette raison, utilisez de préférence le proxy décrit ci-dessous et ne distribuez jamais un binaire configuré avec une clé `EXPO_PUBLIC_`.

### Démarrer le proxy sécurisé

Dans un second terminal :

```bash
cd HALISI-Finance/proxy
npm ci
```

Copiez `.env.example` en `.env` dans ce dossier et renseignez `HALISI_API_KEY` avec votre clé personnelle. Le fichier `.env` est ignoré par Git. Démarrez ensuite le proxy :

```bash
npm start
```

Il écoute par défaut sur le port `8787`. Sur le téléphone, `localhost` désigne le téléphone lui-même : utilisez l’adresse IP locale de l’ordinateur sur le même réseau Wi-Fi, par exemple `http://192.168.1.20:8787`. Un émulateur peut nécessiter son adresse spéciale pour accéder à la machine hôte.

Créez `HALISI-Finance/frontend/.env` à partir de `.env.example`, puis configurez :

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8787
EXPO_PUBLIC_USE_MOCK=false
```

Remplacez l’adresse d’exemple par l’adresse joignable depuis votre appareil. Redémarrez Expo après avoir modifié `.env`. Pour revenir aux scénarios fictifs, remettez `EXPO_PUBLIC_USE_MOCK=true`. N’utilisez pas une adresse HTTP non chiffrée pour un déploiement public.

## Utiliser le backend Python

Le dossier `backend/` n’a pas encore de point d’entrée FastAPI. Il n’est donc pas possible de démarrer une API applicative Python à ce stade. Après l’ajout du serveur, un environnement virtuel pourra être créé ainsi :

```bash
cd HALISI-Finance/backend
python -m venv .venv
```

Activez-le (`.venv\\Scripts\\Activate.ps1` sous PowerShell, `source .venv/bin/activate` sous macOS/Linux), puis installez les dépendances avec `python -m pip install -r requirements.txt`. Les commandes de lancement dépendront du futur module d’application.

## Fonctionnalités présentes

- Parcours d’accueil et création de compte avec consentement biométrique explicite.
- Inscription et vérification faciales via le fournisseur ou les mocks.
- Création de projets enregistrés localement.
- Questionnaire de dix questions et résultat de risque indicatif.
- Liste locale des demandes soumises.
- Scénarios de démonstration : réussite, absence de correspondance, visage non détecté et niveaux de risque variés.

Les projets et demandes utilisent AsyncStorage. Les identifiants biométriques sont conservés dans Expo SecureStore. Les images sont préparées avant l’appel et ne sont pas persistées par l’application.

## API HALISI

Le client se trouve dans `frontend/src/services/halisi/`. Il appelle :

- `POST /biometric-enrollment` avec `{ image }` ;
- `POST /biometric-verification` avec `{ image, identifier, signature }` ;
- `POST /credit-risk-assessment` avec `currency: "USD"`, `loan_amount`, `annual_income` et les réponses `q001` à `q010`.

Les images sont converties en JPEG carré de 640 px puis envoyées en Base64. Les détails de contrat figurent dans le guide PDF et `halisi.ts`. La soumission d’une demande, les projets et leur suivi restent locaux dans le prototype.

## Contribuer

1. Créez une branche à partir de `main` : `git switch -c feat/ma-fonctionnalite`.
2. Faites une modification ciblée et décrivez les étapes pour la reproduire.
3. Pour le frontend, respectez les consignes de `HALISI-Finance/frontend/AGENTS.md` et utilisez les routes Expo Router si une migration vers la navigation par routes est entreprise.
4. Avant d’ouvrir une pull request, vérifiez le typage avec `npx tsc --noEmit` depuis `HALISI-Finance/frontend` et décrivez les vérifications effectuées. Le projet ne définit pas encore de commande lint ni de suite de tests.
5. Ouvrez une pull request vers `main` et ne joignez aucun secret, donnée biométrique réelle ou clé API.

## Issues proposées

Ces chantiers sont à suivre comme issues GitHub. Les critères ci-dessous décrivent le résultat attendu.

### 1. Implémenter l’API backend FastAPI

Le dossier `HALISI-Finance/backend/` ne contient actuellement pas d’API applicative. Créer le service FastAPI pour gérer les utilisateurs, projets et demandes de financement, définir la persistance et les migrations, valider les entrées et documenter les routes avec OpenAPI. Configurer CORS pour les clients autorisés et charger la configuration sensible depuis l’environnement.

**Critères d’acceptation :** le service démarre localement selon une procédure documentée ; ses routes valident les données et documentent les réponses ; les données persistent après redémarrage ; aucun secret n’est commité ou écrit dans les journaux ; les cas principaux de succès et d’erreur sont couverts par des tests.

### 2. Améliorer l’interface mobile

Revoir les écrans Expo sur Android et iOS, en particulier les petits écrans, le clavier et le questionnaire. Améliorer les libellés accessibles, l’ordre de navigation, le contraste et les zones tactiles. Harmoniser les états de chargement, succès, erreur, absence de données et panne réseau, et clarifier la progression ainsi que la possibilité de corriger les réponses.

**Critères d’acceptation :** les écrans principaux restent utilisables sur un petit téléphone sans contenu coupé ; les contrôles essentiels sont accessibles ; les erreurs et chargements sont visibles et permettent une reprise ; le parcours de démonstration reste fonctionnel ; le typage passe et les changements sont accompagnés d’étapes de vérification.

### 3. Finaliser l’intégration de l’API HALISI

Vérifier les contrats d’inscription biométrique, de vérification et d’évaluation par rapport au guide fournisseur. Faire passer les appels réels par le proxy ou le backend, garder la clé HALISI côté serveur, séparer les configurations mock/développement/production et traiter les erreurs réseau, délais, limites de débit et réponses inattendues.

**Critères d’acceptation :** les trois opérations fonctionnent via le proxy ; aucun secret fournisseur n’est inclus dans l’application ou les journaux ; les erreurs produisent des messages utiles sans exposer d’informations sensibles ; les scénarios mock restent disponibles ; le parcours réel est vérifié avec des données de test autorisées et documenté.

## Configuration locale et sécurité

Les fichiers `.env` sont locaux et ne doivent pas être commités. Les valeurs `EXPO_PUBLIC_*` sont publiques une fois intégrées à l’application. N’utilisez que des images de test avec consentement. Les mécanismes de persistance et les résultats de ce prototype ne remplacent pas un backend de production, une politique de confidentialité ou une décision de crédit conforme.
