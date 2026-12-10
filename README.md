# Halisi Finance

Application mobile Expo de démonstration pour préparer une demande de financement étudiante. Le parcours comprend un profil, la création d’un projet, une vérification faciale, une évaluation indicative et le suivi des demandes.

> Prototype uniquement : les montants, résultats et données de démonstration ne constituent pas une offre ou une décision de crédit.

## Démarrage rapide

```bash
cd HALISI-Finance/frontend
npm ci
npm start
```

Le mode mock est actif si aucun fichier `frontend/.env` n’est présent. Pour l’utilisation, l’architecture et la configuration du proxy et du backend, voir [le guide complet](HALISI-Finance/READme.md).

## État et limites

Le dépôt contient l’application Expo, le proxy Express pour l’API HALISI et le backend FastAPI avec migrations. Les projets et demandes peuvent être stockés localement ou dans FastAPI. Le backend est un prototype sans authentification et ne doit pas être exposé publiquement. Les appels réels HALISI nécessitent une clé de test autorisée configurée uniquement dans `proxy/.env`; ils n’ont pas été vérifiés sans cette clé et un appareil caméra compatible.
