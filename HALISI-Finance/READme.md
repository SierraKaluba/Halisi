# Halisi Finance — prototype mobile

Prototype Expo en français pour présenter des projets étudiants et préparer une demande de prêt. Les données de démonstration sont fictives. Une évaluation affichée est indicative : elle n’approuve ni ne refuse un prêt.

## Démarrer

```bash
cd frontend
npm install
npx expo start
```

Le mode mock est activé par défaut : aucune clé API n’est nécessaire. Utilisez un téléphone ou un émulateur avec caméra pour tester les selfies. Le navigateur Expo Web n’offre pas le même parcours biométrique.

## Étapes du parcours

1. Création du compte avec consentement biométrique explicite et selfie.
2. Création locale d’un projet.
3. Nouveau selfie et vérification. L’assistant continue uniquement si `match === true`.
4. Montant du prêt, revenu annuel et réponses aux dix questions.
5. Affichage du niveau de risque, du taux indicatif, du motif et du conseil fourni par le service.
6. Soumission locale et affichage dans « Mes demandes ».

Les projets et demandes utilisent AsyncStorage. L’identifiant et la signature sont conservés dans Expo SecureStore. Les images ne sont pas conservées après l’appel.

## Configuration API

Copiez `frontend/.env.example` vers `frontend/.env` :

```dotenv
EXPO_PUBLIC_API_BASE_URL=https://api.halisi.ai/v1
EXPO_PUBLIC_USE_MOCK=false
```

Redémarrez Expo après un changement de variable. En production, pointez `EXPO_PUBLIC_API_BASE_URL` vers votre proxy plutôt que de placer une clé dans l’application. Le client accepte `EXPO_PUBLIC_HALISI_API_KEY` pour un essai local, mais toute variable `EXPO_PUBLIC_` est intégrée au binaire : n’utilisez pas cette option pour distribuer l’application. Les trois appels API sont centralisés dans `frontend/src/services/halisi/`. Le client réel envoie les valeurs anglaises exactes des options du questionnaire, le revenu annuel et uniquement `q001` à `q010`.

## Mock et scénarios

Depuis l’accueil, « Scénario de démonstration » fait défiler : succès avec risque faible, visage différent, visage non détecté (422), succès avec risque modéré, succès avec risque élevé. Le mock applique un court délai pour rendre visibles les états de chargement.

## Proxy serveur facultatif

```bash
cd proxy
npm install
```

Copiez `proxy/.env.example` en `proxy/.env`, renseignez `HALISI_API_KEY`, puis démarrez :

```bash
npm start
```

Le proxy écoute sur le port 8787 par défaut et transmet les trois routes HALISI en ajoutant l’en-tête `Ocp-Apim-Subscription-Key`. Dans `frontend/.env`, configurez l’URL joignable du proxy, par exemple `http://<adresse-locale>:8787`, et `EXPO_PUBLIC_USE_MOCK=false`. Gardez `.env` hors du contrôle de version.

## API de référence

Le client suit `HALISI-Finance/halisi.ts` et le guide `Halisi_Finance_API_Guide_FR_Lubumbashi.pdf` : `POST /biometric-enrollment` avec `{ image }`, `POST /biometric-verification` avec `{ image, identifier, signature }`, puis `POST /credit-risk-assessment` avec `currency: "USD"`, `loan_amount`, `annual_income` et les réponses. Les images sont converties en JPEG carré de 640 px et envoyées en Base64 sans espaces. Les secrets ne sont jamais inclus dans l’application.
