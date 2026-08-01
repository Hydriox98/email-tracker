# Suivi d'ouverture de mails (pixel invisible)

Petit serveur qui te permet de savoir quand un mail que tu as envoyé est ouvert,
grâce à un pixel invisible 1x1 intégré au mail.

## ⚠️ Point important — RGPD

Tu es en Belgique, donc sous RGPD / directive ePrivacy. Un pixel de tracking
sans information du destinataire est en zone grise légale :
- **B2B / suivi commercial classique** : largement toléré en pratique (beaucoup
  d'outils comme HubSpot, Mailchimp, Streak le font par défaut).
- **B2C / mails personnels** : plus risqué, il est recommandé d'informer les
  destinataires (mention dans la signature type "ce mail peut faire l'objet
  d'un suivi de lecture") si tu veux être irréprochable.

Ce n'est pas illégal en soi, mais ce n'est pas non plus totalement neutre —
à toi de voir selon le contexte d'usage.

## Installation

```bash
npm install
npm start
```

Le serveur démarre sur `http://localhost:3000` (modifiable via la variable
d'environnement `PORT`).

## Utilisation

1. Ouvre `http://localhost:3000` dans ton navigateur → tableau de bord.
2. Donne un nom au mail (ex: "Relance client Dupont") et clique sur
   "Créer un pixel de suivi".
3. Copie le code `<img>` généré et colle-le **dans le corps HTML de ton mail**
   (juste avant la balise de fermeture, par exemple).
4. Envoie ton mail normalement (Gmail, Outlook, etc. — le code HTML doit être
   conservé, donc évite les clients qui strippent le HTML des signatures).
5. Reviens sur le tableau de bord : il se rafraîchit automatiquement toutes
   les 5 secondes et t'indique si/quand le mail a été ouvert.

## Limites à connaître

- **Bloqueurs d'images** : si le destinataire a la prévisualisation d'images
  désactivée (assez courant sur Outlook et Gmail par défaut selon config),
  le pixel ne se déclenche pas → tu ne sauras pas qu'il a ouvert le mail
  même s'il l'a fait. Ce n'est donc pas fiable à 100%, aucun outil de
  tracking par pixel ne l'est.
- **Un seul appareil peut suffire** : si la personne a un aperçu automatique
  (volet de lecture Outlook par exemple), ça peut compter comme une
  "ouverture" même sans lecture réelle.
- **IP visible** : le fichier `data/tracks.json` stocke l'IP et le user-agent
  du destinataire à chaque ouverture — pense à sécuriser l'accès au serveur
  si tu le déploies en ligne (pas d'authentification prévue pour l'instant).

## Déploiement en ligne (pour que ça marche avec de vrais mails)

En local, ça ne fonctionnera que pour tester avec toi-même (le pixel doit être
accessible depuis Internet pour que le destinataire puisse le charger). Options
simples et gratuites/pas chères pour héberger ce serveur Node.js :
- Render.com (plan gratuit)
- Railway.app
- Fly.io

Il suffit de pousser ce dossier sur un repo Git et de le connecter à l'un
de ces services (ils détectent automatiquement `npm start`).

## Structure du projet

```
email-tracker/
├── server.js           # serveur Express (API + pixel)
├── public/
│   └── dashboard.html  # tableau de bord
├── data/
│   └── tracks.json     # stockage des suivis et ouvertures
└── package.json
```
