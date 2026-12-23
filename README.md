# La course contre le rançongiciel

Jeu de sensibilisation à la cybersécurité par équipes, conçu pour la Cavec. Quatre équipes de cinq personnes, chacune sur une tablette, s'affrontent pendant 40 minutes pour stopper une attaque par rançongiciel.

## Les pages

| Page | Pour qui | Rôle |
|---|---|---|
| `index.html` | Tout le monde | Accueil, liens vers les autres pages |
| `equipe.html?e=1` à `?e=4` | Une tablette par équipe | Les 7 épreuves |
| `animateur.html` | Écran projeté | Salle de crise : chrono, jauge de l'attaquant, fil d'alertes, classement, surprises, attaque finale |
| `supervision.html` | L'animateur seul | Ce que fait chaque équipe en direct : épreuve et action en cours, progression, pièges subis, historique |
| `debrief.html` | Écran projeté | Pièges les plus efficaces et bons réflexes |
| `podium.html` | Écran projeté | Podium et diplômes « Bouclier de la Cavec » |

## Les 7 épreuves

1. **La boîte de réception** : messagerie de type Outlook, 14 mails dont 6 hameçonnages.
2. **Le faux RIB**.
3. **L'appel piège** (voix de synthèse), dont une fraude au président.
4. **Les autres canaux** : Teams, SMS, QR code, notification MFA.
5. **Les mots de passe**.
6. **Le bureau piégé en 3D** : 10 erreurs à trouver.
7. **L'incident** : réflexes face à un écran de rançon.

Chaque épreuve rapporte une lettre ; le code final arrête l'attaque.

## Synchronisation en direct (Firebase)

Pour que les tablettes, la salle de crise et la supervision se parlent sur GitHub Pages, il faut une base Firebase (gratuite pour cet usage). Sans elle, chaque tablette joue seule.

1. Sur https://console.firebase.google.com, créez un projet (Google Analytics inutile).
2. Menu **Build > Firestore Database** : créez une base (mode production, région `europe-west`).
3. Onglet **Règles** de Firestore, collez puis publiez :
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if request.time < timestamp.date(2027, 3, 1);
       }
     }
   }
   ```
   (accès ouvert jusqu'au 1er mars 2027 : changez la date selon la date de la séance).
4. **Paramètres du projet > Vos applications > Web (`</>`)** : enregistrez une application, puis copiez l'objet `firebaseConfig`.
5. Collez-le dans `js/config.js` à la place de `null` :
   ```js
   window.FIREBASE_CONFIG = { apiKey: "…", authDomain: "…", projectId: "…", appId: "…" };
   ```

La configuration Firebase n'est pas un secret, mais les règles ci-dessus laissent la base ouverte : ne l'utilisez que pour le jeu.

## Mise en ligne

**Settings > Pages**, source « Deploy from a branch », branche `main`, dossier `/ (root)`. Le jeu est alors sur `https://<compte>.github.io/<dépôt>/`.

## Contenu

Les affiliés, IBAN, numéros et mots de passe du jeu sont fictifs. Bibliothèque 3D : [three.js](https://threejs.org) r128 (licence MIT), dans `js/three.min.js`.
