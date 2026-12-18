# JYLL Scanner

PWA statique en français. 17 lots de mouchoirs JYLL. Lecture caméra arrière Code 128 (FNSKU Amazon) et EAN-13 (GS1), recherche locale, saisie manuelle, bip, vibration et lecture vocale facultative. L'ASIN et le SKU sont également reconnus en saisie manuelle. Aucune connexion à Amazon, aucune transmission de scan, aucun compte.

## Installation GitHub Pages

1. Créez un dépôt GitHub public vide nommé `jyll-scanner` (GitHub Pages gratuit sur dépôts publics).
2. Décompressez le ZIP. Déposez **le contenu** du dossier `jyll-scanner` à la racine du dépôt, en gardant les sous-dossiers `icons` et `vendor`. Le fichier index.html doit être directement à la racine. Validez le commit sur main.
3. Dans Settings > Pages, sélectionnez Deploy from a branch, main, /(root), puis Save.
4. Attendez la publication et utilisez le lien HTTPS fourni par GitHub Pages.
5. Ouvrez le lien sur le téléphone avec Internet. Attendez que « Disponible hors ligne » apparaisse. Autorisez la caméra.
6. Android : menu Chrome > Installer l'application / Ajouter à l'écran d'accueil. iPhone : Safari > Partager > Sur l'écran d'accueil.
7. Testez une étiquette FNSKU et un EAN réels avant de préparer les cartons. Les 17 références sont consultables dans Catalogue JYLL.

Le dépôt public rend les fichiers et codes consultables par quiconque. Il ne contient pas de données client ni de secret. Si vous souhaitez garder les correspondances privées, choisissez un hébergement HTTPS privé adapté.

## Utilisation
Activez la caméra, visez le code au centre du cadre. Le nom du produit s'affiche en gros. Une lecture répétée du même SKU est ignorée tant qu'elle a lieu à moins de 1,5 seconde de la dernière détection. Retirez le code pendant au moins 1,5 seconde ou touchez Scanner à nouveau pour relire un pack identique. Une référence différente est reconnue immédiatement. L'application ne compte pas le stock et ne transmet rien à FBA.

La caméra est arrêtée quand l'application passe en arrière-plan. Réactivez-la au retour. Le son nécessite une interaction initiale ; vibration, lampe et voix dépendent du téléphone et du navigateur. Les voix hors connexion dépendent des voix installées localement.

## Modifier le catalogue
Les champs nom, collection, sku, ean, fnsku, asin sont dans produits.json. Les identifiants sont des chaînes de caractères. Chaque code doit être unique. Les collections correspondent aux familles Amazon convenues (Marbre, Kids, Design, Messages & Fun, Hiver et En Voiture Simone). Les EAN, SKU, FNSKU et ASIN viennent des listes communiquées dans la conversation.
Après modification, changez aussi le numéro du cache dans service-worker.js (ex. v1 vers v2), publiez les deux fichiers et rechargez l'application en ligne.

## Essai local sur ordinateur
Dans le dossier : `python -m http.server 8000`, puis ouvrez http://localhost:8000/ dans le navigateur. Sur un téléphone, utilisez HTTPS : une adresse HTTP du réseau local ne suffit généralement pas. Double-cliquer sur index.html n'est pas une installation fonctionnelle.

## Dépendance
ZXing JS @zxing/library 0.21.3, copie UMD locale, licence dans vendor/LICENSE.txt. Aucun CDN requis à l'exécution. Source : https://www.npmjs.com/package/@zxing/library/v/0.21.3.
