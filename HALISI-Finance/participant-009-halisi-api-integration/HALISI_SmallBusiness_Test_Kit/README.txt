HALISI Finance API : script de test Python

Prérequis : Python 3, Internet et clé d’abonnement API.
Aucune bibliothèque supplémentaire n’est nécessaire.

1. Décompressez le fichier ZIP et ouvrez un terminal dans le dossier.
2. Préparez trois photos JPEG de personnes consentantes :
   person1.jpg : photo d’inscription
   person1_new.jpg : autre photo de la même personne
   person2.jpg : photo d’une autre personne
3. Exécutez :
   python smoke_test.py --enroll-image person1.jpg --same-person-image person1_new.jpg --different-person-image person2.jpg
4. Saisissez votre clé d’abonnement lorsqu’elle est demandée.

Les quatre tests et leurs résultats attendus :
1. Inscription biométrique : HTTP 200, enrolled.
2. Même personne : HTTP 200, match true.
3. Autre personne : HTTP 200, match false.
4. Risque de crédit : HTTP 200, low, taux indicatif de 16 %.

Résultat attendu : 4/4 tests réussis. Les scores biométriques dépendent des photos.
Pour tester uniquement le crédit : python smoke_test.py --credit-only

URL : https://api.halisi.ai/v1
Ne partagez jamais votre clé, vos images ou vos références biométriques dans Slack.
En cas d’erreur, communiquez le statut HTTP, le code d’erreur et le request_id.
Ce script est un exemple de test rapide, pas une validation exhaustive.
