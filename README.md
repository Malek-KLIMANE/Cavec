# La course contre le rançongiciel

Jeu de sensibilisation à la cybersécurité par équipes, conçu pour la Cavec. Quatre équipes de cinq personnes, chacune sur une tablette, s'affrontent pendant 40 minutes pour stopper une attaque par rançongiciel. Un écran animateur (« salle de crise ») est projeté dans la salle.

## Les 7 épreuves

1. **La boîte de réception** : messagerie de type Outlook avec 14 mails, dont 6 hameçonnages, liens et pièces jointes piégés.
2. **Le faux RIB** : demande de changement de RIB d'un affilié.
3. **L'appel piège** : appel lu en voix de synthèse, dont une fraude au président.
4. **Les autres canaux** : Teams, SMS, QR code, notification MFA.
5. **Les mots de passe**.
6. **Le bureau piégé en 3D** : 10 erreurs de sécurité à trouver dans un poste reconstitué.
7. **L'incident** : réflexes face à un écran de rançon.

Chaque épreuve rapporte une lettre ; le code final arrête l'attaque.

## Salle de crise

Compte à rebours, jauge de progression de l'attaquant, fil d'alertes en direct, surprises déclenchées par l'animateur, contre-attaques entre équipes, attaque finale commune à 5 minutes de la fin, débrief automatique, podium et diplômes.

## Utilisation

Ouvrir `index.html` (ou la page GitHub Pages) :

* `#equipe-1` à `#equipe-4` sur les tablettes des équipes ;
* `#animateur` sur l'écran projeté ;
* `#debrief` et `#podium` en fin de partie.

## Limite actuelle : synchronisation

Le classement en direct entre les tablettes et l'écran animateur utilise le stockage partagé des artifacts claude.ai. Hébergé ailleurs (GitHub Pages, fichier local), chaque tablette fonctionne en **mode autonome** (chrono propre, pas de classement commun, pas de contre-attaques). Pour la synchronisation hors claude.ai, il faudra brancher un service comme Firebase ou Supabase.

## Contenu

Les affiliés, IBAN, numéros et mots de passe du jeu sont fictifs. Bibliothèque 3D : [three.js](https://threejs.org) r128 (licence MIT), incluse dans `three.min.js`.
