# Scénarios d'utilisation (version alignée sur l'application actuelle)

Périmètre : les fonctionnalités de base, avec des interfaces réactives (validation en direct, mises à jour en temps réel sans recharger la page).

| Fonctionnalité | Scénario | État dans l'application | Modèle de tâches |
|---|---|---|---|
| Page d'accueil | I | Implémentée | [rechercherFilm.svg](rechercherFilm.svg) |
| Connexion / authentification | I | Implémentée | [gestionConnexion.svg](gestionConnexion.svg) |
| Création de profil | II | Implémentée (sans photo ni import de watchlist) | [gestionConnexion.svg](gestionConnexion.svg), [configurerProfil.svg](configurerProfil.svg) |
| Notifications | III, IV, VI | Implémentées, en temps réel | [notifications.svg](notifications.svg) |
| Message / interaction entre utilisateurs | III, IV | Implémentée (suivi, messagerie, réactions) | [InterractionUtilisateurs.svg](InterractionUtilisateurs.svg) |
| Publication de post / commentaire | V | Base de données prête, **interface à faire** | [InterractionUtilisateurs.svg](InterractionUtilisateurs.svg) |
| Watchlist collaborative et séance | VI | Implémentée | [listeCollaborative.svg](listeCollaborative.svg) |
| Watchlist personnelle | VII | Implémentée (sans statut « En cours / Vu ») | [watchlistPersonnelle.svg](watchlistPersonnelle.svg) |

Les libellés entre guillemets sont ceux affichés dans l'application (version française).

Chaque scénario est suivi de son modèle de tâches. Notation : une tâche composée se décompose via une relation : **PUIS** (sous-tâches dans l'ordre), **ET** (dans n'importe quel ordre), **OU** (l'une ou l'autre). Les SVG s'ouvrent et se modifient dans draw.io.

---

## I. Page d'accueil, connexion et déconnexion

- **Persona concerné :** Marc
- **Étapes de validation :**
  1. **Découverte en visiteur :** Marc arrive sur BetterWatchlist sans être connecté. La page d'accueil « Films » affiche une grille d'affiches (emplacements gris pendant le chargement). Dans la barre de menu, il voit les boutons « Connexion » et « Inscription ».
  2. **Filtrage de l'accueil :** Marc choisit « Années 1990 » dans « Décennie », « Science-Fiction » dans « Genre », puis « Trier par note ». La grille se met à jour à chaque choix, sans bouton de validation. S'il combine des filtres sans résultat, le message « Aucun film ne correspond à ces filtres. » apparaît avec un bouton « Réinitialiser les filtres ».
  3. **Recherche d'un film :** Marc clique sur la loupe du menu : le champ « Rechercher un film... » s'agrandit. Il tape un titre, valide, puis ouvre la fiche du film (synopsis, note sur 5, durée, genres, plateformes « En streaming » de son pays).
  4. **Accès protégé :** Marc clique sur « Ajouter à ma watchlist ». Comme il n'est pas connecté, il est redirigé vers la page « Content de te revoir ».
  5. **Connexion :** Il saisit son e-mail et son mot de passe, puis clique sur « Connexion » (le bouton passe à « Connexion... » avec un indicateur de chargement). Avec un mauvais mot de passe, le message « E-mail ou mot de passe incorrect. Vérifie-les et réessaie. » s'affiche sans vider le formulaire. Avec les bons identifiants, il revient sur l'accueil, et l'icône de son compte remplace les boutons « Connexion » / « Inscription ».
  6. **Déconnexion :** Marc ouvre le menu « Mon compte » (« Connecté en tant que marc ») et clique sur « Se déconnecter ». Les pages réservées (« Ma watchlist », « Contacts », « Messages », etc.) le renvoient à nouveau vers la connexion.

**Modèles de tâches :** page d'accueil et recherche de film, connexion / déconnexion.

![Arbre de tâches : page d'accueil et recherche de film](rechercherFilm.svg)

![Arbres de tâches : inscription, connexion, déconnexion](gestionConnexion.svg)

## II. Inscription et configuration du profil

- **Persona concerné :** Marc
- **Étapes de validation :**
  1. **Création du compte :** Depuis le menu, Marc clique sur « Inscription » et arrive sur « Créer ton compte ». Il saisit un « Pseudo », un « E-mail » et un « Mot de passe ».
  2. **Validation du formulaire :** Il tente « mc » comme pseudo : à l'envoi, le champ passe en rouge avec « Utilise 3 à 30 caractères : lettres, chiffres, points et underscores. ». Il choisit ensuite un pseudo déjà utilisé : « Ce pseudo est déjà pris, essaie-en un autre. ». Il corrige avec « marc_cine ».
  3. **Confirmation de l'e-mail :** Après « Inscription » (« Création du compte... »), le message « Presque fini ! Va voir ta boîte … et clique sur le lien pour confirmer ton compte. » s'affiche. Marc clique sur le lien reçu et est connecté. S'il tente de se connecter avant d'avoir confirmé, il lit « Ton e-mail n'est pas encore confirmé ».
  4. **Paramétrage du profil :** Marc ouvre « Mon compte » → « Paramètres ». Il rédige sa « Bio » (le compteur « 42 / 500 » évolue pendant la frappe) et choisit son « Pays » (France). Le bouton « Enregistrer » ne devient actif qu'une fois une modification faite, et « Annuler les modifications » permet de revenir en arrière. Il enregistre : « Profil enregistré. ».
  5. **Plateformes possédées :** Dans « Mes plateformes de streaming », Marc clique sur les logos Netflix et Disney+ : une coche apparaît et le choix est enregistré immédiatement, sans bouton.
  6. **Effet sur l'application :** Sur la fiche d'un film disponible sur Netflix, le logo Netflix est mis en avant avec une coche (« tu l'as »).

> Différences avec la version précédente : pas de photo de profil, pas d'ouverture automatique du profil à la première connexion, pas d'import de watchlist depuis une plateforme.

**Modèles de tâches :** inscription (voir [gestionConnexion.svg](gestionConnexion.svg), panneau « Conception de l'inscription ») et configuration du profil.

![Arbre de tâches : configuration du profil](configurerProfil.svg)

## III. Recherche d'un membre, abonnement et notifications

- **Personas concernés :** Sarah, Lucas
- **Étapes de validation :**
  1. **Recherche d'un membre :** Sarah ouvre « Contacts » et tape « luc » dans « Rechercher un membre... ». La section « Membres trouvés » se remplit pendant la frappe. Elle peut trier par « Plus suivis » ou « Pseudo (A–Z) ». (La recherche globale du menu affiche aussi une section « Membres » avec « Voir plus ».)
  2. **Abonnement :** Sur la carte de Lucas, Sarah clique sur « Suivre ». Le bouton passe à « Suivi » et Lucas apparaît dans l'onglet « Abonnements » (le compteur de l'onglet augmente).
  3. **Notification en temps réel :** Lucas, connecté sur un autre appareil, voit sans recharger la page un badge apparaître sur la cloche du menu. En l'ouvrant, il lit « sarah a commencé à te suivre. » avec l'heure relative (« 2 min »).
  4. **Retour d'abonnement :** Lucas clique sur la notification : elle passe en lue et il arrive sur « Contacts ». Dans l'onglet « Abonnés », la carte de Sarah porte le badge « Te suit ». Il clique sur « Suivre » : Sarah et Lucas apparaissent désormais dans l'onglet « Mutuels » l'un de l'autre.
  5. **Gestion des notifications :** Lucas clique sur « Tout marquer comme lu » : le badge de la cloche disparaît.

**Modèles de tâches :** recherche et suivi d'un utilisateur, messagerie, réactions et publications (un panneau par tâche), puis notifications.

![Arbres de tâches : interactions entre utilisateurs](InterractionUtilisateurs.svg)

![Arbre de tâches : consulter ses notifications](notifications.svg)

## IV. Messagerie privée et réactions

- **Personas concernés :** Sarah, Lucas
- **Étapes de validation :**
  1. **Ouverture d'une discussion :** Dans « Contacts », onglet « Mutuels », Sarah clique sur « Message » sur la carte de Lucas. La messagerie s'ouvre sur la conversation (« Démarre une conversation avec lucas. » s'il n'y a encore aucun message).
  2. **Envoi :** Sarah écrit trois messages dans « Écrire un message... » et clique sur « Envoyer ». Chaque message apparaît aussitôt avec une coche simple (✓, « Envoyé »).
  3. **Réception en temps réel :** Côté Lucas, la cloche affiche une seule notification groupée : « sarah t'a envoyé 3 messages. ». Sur la page « Contacts », le bouton « Message » de la carte de Sarah porte un badge « 3 ».
  4. **Lecture :** Lucas clique sur la notification et arrive directement dans la conversation avec Sarah. Les messages sont marqués comme lus lorsqu'il les fait défiler ou revient sur la fenêtre. Côté Sarah, la coche devient double (✓✓, « Lu ») sans recharger.
  5. **Réaction et réponse :** Sous le dernier message de Sarah, Lucas clique sur l’icône « Ajouter une réaction » et choisit 😂 dans la barre rapide (ou un autre emoji dans le sélecteur complet). La réaction apparaît chez les deux utilisateurs ; un nouveau clic dessus la retire. Lucas répond, et la conversation remonte en tête de la liste de Sarah avec l'aperçu du dernier message.
  6. **Retrouver une conversation :** Sarah filtre ses discussions avec « Filtrer les conversations... ».

**Modèles de tâches :** panneaux « Envoyer un message » et « Réagir à un message » de [InterractionUtilisateurs.svg](InterractionUtilisateurs.svg) (ci-dessus).

## V. Publication d'un post et commentaires *(interface à implémenter)*

- **Personas concernés :** Sarah, Lucas
- **Ce qui existe déjà :** tables `posts` et `interactions` (like, commentaire, réaction) dans `schema.sql`, avec les déclencheurs qui créent les notifications `POST_LIKE` / `POST_COMMENT`, et les textes « a aimé ta publication. » / « a commenté ta publication. » dans le menu des notifications. Le bouton « Noter / Logger » de la fiche film n'a pas encore d'action.
- **Étapes de validation visées :**
  1. **Publication :** Sarah ouvre la fiche d'un film, clique sur « Noter / Logger », donne une note, rédige sa critique et la publie. La publication apparaît sur la fiche du film.
  2. **Like :** Lucas lit la critique de Sarah et clique sur « J'aime ». Le compteur augmente immédiatement ; un second clic retire le like.
  3. **Commentaire :** Lucas écrit un commentaire sous la publication et l'envoie. Il apparaît sous la critique, chez les deux utilisateurs, sans recharger.
  4. **Notification :** Sarah reçoit en temps réel « lucas a aimé ta publication. » puis « lucas a commenté ta publication. » ; un clic l'emmène sur la publication.

**Modèle de tâches :** panneau « Publier et commenter (à implémenter) » de [InterractionUtilisateurs.svg](InterractionUtilisateurs.svg).

## VI. Watchlist collaborative et organisation d'une séance

- **Personas concernés :** Lucas, Sarah, Marc, Inès
- **Étapes de validation :**
  1. **Création d'une liste partagée :** Lucas ouvre « Mon compte » → « Listes collaboratives », saisit « Soirées Coloc & Amis » dans « Nom de la liste » et clique sur « Créer une liste » (« Liste créée. »).
  2. **Ajout de membres :** Dans la liste, il tape au moins deux caractères dans « Chercher une personne », sélectionne Sarah, Marc et Inès, puis clique sur « Ajouter les membres sélectionnés ». Chacun reçoit une notification « lucas t'a invité dans une watchlist. ».
  3. **Ajout de films à plusieurs :** Depuis la fiche d'un film, Sarah choisit la liste dans « Ajouter à une liste collaborative » et clique sur « Ajouter » (« Ce film figure dans Soirées Coloc & Amis. »). Marc, lui, ajoute un film directement depuis la liste avec « Chercher un film » puis « Ajouter le film ».
  4. **Organisation d'une séance :** Lucas filtre la liste sur « À voir », choisit un film et clique sur « Organiser une séance ». Le formulaire d'événement est prérempli avec le film et les membres de la liste proposés comme invités. Il choisit le « Type d'événement » (« Soirée film »), une « Date et heure » future et un « Lieu ». Le bouton « Créer un événement » reste inactif tant qu'il n'a pas invité au moins trois personnes.
  5. **Réponse aux invitations :** Sarah, Marc et Inès reçoivent une notification d'invitation. Sur la page de l'événement, chacun clique sur « Accepter » ou « Refuser » ; le statut de l'invité passe de « En attente » à « Acceptée » / « Refusée ». Lucas est notifié de chaque réponse.
  6. **Après la séance :** Lucas coche le film comme « Vu ensemble » dans la liste.

> Points à corriger repérés en rédigeant ce scénario :
> - les notifications d'événement (`EVENT_INVITATION`, `EVENT_RESPONSE`) s'affichent avec le texte générique « a interagi avec toi. » et ne mènent nulle part au clic ;
> - un clic sur une invitation à une liste collaborative mène à « Ma watchlist » (liste personnelle) au lieu de la liste partagée ;
> - l'ancien scénario prévoyait 2 invités : l'application en impose désormais 3 minimum (d'où l'ajout d'Inès).

**Modèles de tâches :** création de la liste et organisation de la séance (les notifications reçues suivent [notifications.svg](notifications.svg)).

![Arbres de tâches : liste collaborative et organisation d'une séance](listeCollaborative.svg)

## VII. Choisir un film dans sa watchlist personnelle

- **Persona concerné :** Marc
- **Étapes de validation :**
  1. **Consultation :** Marc ouvre « Mon compte » → « Ma watchlist » et voit le nombre de films (« 18 film(s) »).
  2. **Filtrage par plateforme :** Il choisit « Netflix » dans le filtre « Service » : seuls les films disponibles sur Netflix restent affichés, et le compteur se met à jour. Il peut combiner avec « Décennie », « Genre » et un tri (« Trier par date d'ajout », « Trier par titre », etc.).
  3. **Sélection :** Il ouvre la fiche d'un film. Une fois le film vu, il clique sur « Dans ma watchlist » pour le retirer de sa liste.

> Différence avec la version précédente : pas de filtre unique « Mes plateformes » (on choisit une plateforme à la fois) et pas encore de statut « En cours » / « Vu » dans la watchlist personnelle.

**Modèle de tâches :**

![Arbre de tâches : choisir un film dans sa watchlist](watchlistPersonnelle.svg)

