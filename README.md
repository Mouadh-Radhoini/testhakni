# testehkni : services locaux entre particuliers et artisans

**testehkni** met en relation des **clients** et des **prestataires de services locaux** en Tunisie : plomberie, électricité, ménage, jardinage, cours…

> *Le bon professionnel, au coin de la rue.*

**🌐 Démo en ligne : [testhakni.onrender.com](https://testhakni.onrender.com)**

> Hébergement gratuit (Render) : si le site dort, la première page met environ **1 minute** à s'afficher, ensuite tout est rapide. Paiement en mode test Stripe uniquement : aucune vraie carte n'est débitée.

![Page d'accueil de testehkni](docs/screenshots/accueil.png)

| Client : mes demandes | Prestataire : demandes reçues |
|---|---|
| ![Demandes du client](docs/screenshots/demandes-client.png) | ![Demandes reçues par le prestataire](docs/screenshots/demandes-prestataire.png) |
| **Réservations et paiement** | **Administration** |
| ![Réservations](docs/screenshots/reservations.png) | ![Tableau de bord administrateur](docs/screenshots/admin.png) |
| **Interface en arabe (droite à gauche)** | **Version mobile** |
| ![Accueil en arabe](docs/screenshots/accueil-arabe.png) | <img src="docs/screenshots/mobile.png" alt="Version mobile" width="260"> |

Le client cherche un service ou publie une demande. Les prestataires de sa ville lui envoient une offre avec un prix et une date. Le client accepte une offre, paie en ligne avec Stripe, échange avec le prestataire par messagerie, confirme la fin de l'intervention et laisse un avis. Les administrateurs modèrent les contenus et traitent les signalements.

| Partie | Technologie | Dossier |
|---|---|---|
| API REST | Spring Boot 3.5, Java 21, Spring Security + JWT, WebSocket (STOMP) | [`backend/`](backend/README.md) |
| Interface web | Angular 20 (composants standalone, signals) | [`frontend/`](frontend/README.md) |
| Base de données | MongoDB 8 (replica set) | `docker-compose.yml` |
| Paiement | Stripe Checkout (mode test) | `scripts/start-backend.ps1` |
| CI | GitHub Actions | `.github/workflows/ci.yml` |

## Fonctionnalités

**Client**
- Inscription, connexion, profil et photo.
- Recherche de services par mot-clé, catégorie, ville et prix, fiche du service et profil public du prestataire (réalisations, avis vérifiés).
- Publication d'une demande, comparaison des offres reçues, acceptation d'une offre.
- Paiement Stripe, suivi de la réservation, confirmation de la fin, avis noté de 1 à 5.
- Signalement d'un service ou d'un avis.

**Prestataire**
- Profil professionnel (entreprise, expérience, compétences, zone d'intervention, réalisations).
- Gestion de ses services (création, modification, mise en pause).
- Consultation des demandes des clients de sa zone et envoi d'offres.
- Suivi des réservations, démarrage et fin des interventions.

**Pour tous**
- Messagerie en temps réel entre client et prestataire.
- Notifications (nouvelle offre, offre acceptée, paiement confirmé, message, modération…).
- Interface en **français, anglais et arabe** (mise en page de droite à gauche), thème **clair ou sombre**, version mobile.

**Administrateur**
- Tableau de bord (utilisateurs, services, réservations, paiements, signalements).
- Traitement des signalements : masquer ou réactiver un service ou un avis, suspendre un compte. Chaque action est historisée et ferme le signalement.

## Démarrage rapide (Windows / PowerShell)

Prérequis : **JDK 21**, **Node.js 22+**, **Docker Desktop** (ou un MongoDB local en replica set). Pour le paiement : un compte Stripe en mode test et la [Stripe CLI](https://docs.stripe.com/stripe-cli).

Le frontend envoie les appels `/api` et `/ws` au backend sur le port **8081** (voir `frontend/proxy.conf.js`). Lance donc le backend sur ce port.

```powershell
# 1. MongoDB
docker compose up -d --wait

# 2. Stripe CLI (fenêtre 1) : transmet les webhooks de paiement au backend
stripe login
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:8081/api/payments/stripe/webhook

# 3. Backend (fenêtre 2) : Java 21, port 8081, Stripe en mode test
.\scripts\start-backend.ps1        # demande la clé sk_test_... (gardée en mémoire seulement)

# 4. Frontend (fenêtre 3)
cd frontend
npm ci
npm start                          # http://localhost:4200
```

Swagger : http://localhost:8081/swagger-ui.html

**Sans Stripe :** tout fonctionne sauf le paiement. Lance le backend directement :
```powershell
. .\scripts\java21.ps1             # active Java 21 si Java 8 est le défaut du PC
cd backend
$env:PORT = "8081"; .\mvnw.cmd spring-boot:run
```

**Port 8081 déjà pris ?** Choisis un autre port pour les deux côtés :
```powershell
.\scripts\start-backend.ps1 -Port 8082              # fenêtre backend
$env:API_PORT = "8082"; npm start                   # fenêtre frontend
```

**Le dinar et Stripe :** le compte Stripe n'accepte pas le TND. Le script encaisse donc l'équivalent en euros (`STRIPE_CURRENCY=eur`, `STRIPE_TND_RATE=3.4` par défaut). Les prix restent affichés en DT dans l'application.

> Ne mets jamais une clé Stripe, un `JWT_SECRET` ou un mot de passe de base dans un fichier suivi par git. Ils passent par les variables d'environnement.

## Comptes de démonstration

> ⚠️ Ces comptes et mots de passe servent **uniquement en local**. Ils n'existent pas avec ces mots de passe sur le site en ligne : pour l'essayer, crée ton propre compte depuis la page d'inscription.

Au premier démarrage sur une base vide, le profil `dev` crée ces comptes (mot de passe `Password123!`) :

| Compte | Rôle |
|---|---|
| `client@testhakni.dev` | Client (a déjà une demande) |
| `plombier@testhakni.dev` | Prestataire (3 services) |
| `menage@testhakni.dev` | Prestataire (3 services) |
| `admin@testhakni.dev` | Administrateur |

Pour la soutenance, `scripts/seed-demo.ps1` ajoute un client et un prestataire prêts à montrer l'acceptation d'une offre, le paiement, les messages et les notifications en direct (mot de passe `Demo1234!`) :
```powershell
.\scripts\seed-demo.ps1                       # backend sur http://localhost:8081
```

Pour payer en mode test, utilise la carte Stripe `4242 4242 4242 4242`, une date future et n'importe quel code.

## Vidéos de démonstration

Le dossier [`demo/`](demo) enregistre automatiquement le parcours complet avec Playwright (inscription, service, demande, offre, réservation et paiement, messagerie, signalement, notifications, administration, thèmes, langues). Il faut que le backend et le frontend tournent.

```powershell
cd demo
npm ci
node run.mjs              # toutes les séquences, ou par exemple : node run.mjs 05 06
```

Les vidéos sont écrites dans `videos/`. Le dossier [`demo/film/`](demo/film) assemble ensuite le film de présentation de 2 minutes (histoire de Yasmine et Nizar, voix off en anglais et sous-titres `.srt`). Il demande Python avec `edge-tts` et `imageio-ffmpeg` :
```powershell
pip install edge-tts imageio-ffmpeg
python film/story.py      # depuis demo/, produit videos/final/testehkni-demo.mp4
```

## Tests
```powershell
cd backend;  .\mvnw.cmd -B verify                                   # replica set MongoDB requis
cd frontend; npx ng test --watch=false --browsers=ChromeHeadless   # tests Jasmine
```

## Déploiement

`docker-compose.stack.yml` lance la pile complète (MongoDB, API, Nginx avec Angular) sur le port 8088. Le [guide d'exploitation](docs/EXPLOITATION.md) décrit l'installation, la configuration de production, le premier administrateur et le retour arrière.

## Documentation

Dans [`docs/`](docs) :
- [Plan des sprints](docs/SPRINT_PLAN.md), [backlog](docs/PRODUCT_BACKLOG.md), [feuille de route](docs/ROADMAP.md) et [périmètre du MVP](docs/MVP_SCOPE.md).
- [Module de paiement Stripe](docs/STRIPE_PAYMENT_MODULE.md).
- [Rapport de livraison des sprints 3 et 4](docs/SPRINT_3_4_COMPLETION_REPORT.md).

## Conventions Git
- `main` reste stable : tout passe par une **pull request** relue par l'autre membre.
- Une branche par item du backlog : `feature/<ID>-description` (ex. `feature/AUTH-04-login`), `fix/<ID>-...` pour une correction.
- Messages de commit : `<ID> : ce qui change` (ex. `SERV-02 : CRUD des services du prestataire`).
- La CI doit être verte avant le merge.
- Ne jamais committer de secret : les variables sensibles (`JWT_SECRET`, `MONGODB_URI`, `STRIPE_SECRET_KEY`…) passent par l'environnement.
