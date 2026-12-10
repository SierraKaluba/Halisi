# Backend FastAPI

API REST pour les utilisateurs, les projets et les demandes de financement. La documentation interactive est disponible sur `/docs` et le schéma OpenAPI sur `/openapi.json`.

## Démarrage local

Python 3.11 ou plus récent est recommandé.

```bash
cd HALISI-Finance/backend
python -m venv .venv
source .venv/bin/activate       # Windows : .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cp .env.example .env            # Windows : Copy-Item .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

L’API écoute sur `http://127.0.0.1:8000`, la documentation sur `http://127.0.0.1:8000/docs`. SQLite écrit `halisi.db` dans le répertoire backend et conserve les données entre redémarrages. Pour PostgreSQL, définir `DATABASE_URL` dans l’environnement et installer le pilote adapté.

Pour connecter le frontend, copiez `frontend/.env.example` vers `frontend/.env`, mettez `EXPO_PUBLIC_USE_BACKEND=true` et définissez `EXPO_PUBLIC_BACKEND_URL`. Sur un téléphone physique, utilisez l'adresse IP locale de l'ordinateur. Les données utilisateur, projets et demandes sont alors écrites dans l'API FastAPI; le mode local reste disponible en remettant le réglage à `false`. Les profils API servent uniquement d'identifiant de propriétaire et ne fournissent pas d'authentification. La clé HALISI se configure séparément dans `proxy/.env`, jamais dans `frontend/.env`.

## Configuration

`DATABASE_URL` et `CORS_ORIGINS` sont lus depuis l’environnement ou le fichier `.env` ignoré par Git. `CORS_ORIGINS` accepte les origines exactes séparées par des virgules. Les identifiants de production doivent venir de l’environnement de déploiement ou d’un gestionnaire de secrets. L’application ne journalise ni corps de requête ni configuration.

## Routes

| Méthode | Route | Fonction |
| --- | --- | --- |
| GET | `/health` | Santé du service |
| POST, GET | `/api/v1/users` | Créer et lister les utilisateurs |
| GET, DELETE | `/api/v1/users/{user_id}` | Lire ou supprimer un utilisateur |
| POST, GET | `/api/v1/projects` | Créer et lister les projets (filtre `owner_id`) |
| GET, DELETE | `/api/v1/projects/{project_id}` | Lire ou supprimer un projet |
| POST, GET | `/api/v1/funding-requests` | Créer/lister les demandes (filtre `applicant_id`) |
| GET, DELETE | `/api/v1/funding-requests/{request_id}` | Lire ou supprimer une demande |
| PATCH | `/api/v1/funding-requests/{request_id}/status` | Suivre, approuver ou rejeter une demande |

Les réponses de création utilisent `201`; entrées invalides `422`, ressources manquantes `404`, propriétaire incohérent `403` et adresse déjà utilisée `409`. Entrées et sorties sont décrites dans OpenAPI. Les comptes sont des profils uniquement : l’authentification et le stockage de mots de passe ne sont pas implémentés.

## Migrations et tests

```bash
alembic upgrade head
alembic downgrade -1
pytest
```

Les migrations sont dans `migrations/versions/`. Les tests utilisent une base SQLite temporaire.
