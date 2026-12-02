# 🌙 Guide de l'équipe — Nuit de l'Info 2026

Jeudi 3 déc. 16h39 → vendredi 4 déc. 8h01 · max 5 défis · livrable = site web hébergé en ligne.

## Lancer le projet
```bash
cd nuit-info-2026
npm install        # une seule fois
npm run dev        # http://localhost:3000  — jumeau : http://localhost:3000/jumeau
```

---

## 🔌 Défi Ctrl+Alt+Lab (myDiL Lille) — ce qu'on sait

> Imaginer l'objet connecté (capteur, balise, boîtier…) **vraiment utile pour le sujet national**,
> puis l'intégrer au site sous forme de **jumeau numérique** : des données simulées qui
> ressemblent à de vraies mesures. Pas de matériel. Version simple ≈ 1 h, on peut aller plus loin.

⚠️ Les « éléments attendus » et les critères s'affichent seulement jeudi à 16h39 → les relire avant de finaliser.

### Ce qui est déjà prêt
| Fichier | Rôle |
|---|---|
| `lib/twin/config.ts` | **LE fichier à modifier** : nom de l'objet, capteurs, seuils |
| `lib/twin/simulator.ts` | moteur : cycle + dérive + bruit, pannes, batterie, signal radio |
| `app/api/twin/route.ts` | API comme un vrai objet : `/api/twin`, `?history=60`, `&format=csv` |
| `components/twin/*` | tableau de bord temps réel, graphiques SVG, dessin de l'objet, journal |
| `app/jumeau/page.tsx` | la page + l'explication pour le jury |

### Plan jeudi soir (≈ 1 h)
1. **16h40–17h00** — Lire le sujet. Se demander : *« Quel objet physique manque à ce service ? »*
2. **17h00–17h20** — Choisir 3 ou 4 capteurs et chercher des **valeurs réelles** (normes, ordres de grandeur). Les seuils crédibles font la différence.
3. **17h20–17h40** — Modifier `config.ts` + le texte de l'écran dans `DeviceIllustration.tsx` (OK / AÉRER / ALERTE).
4. **Plus tard dans la nuit** — Relier le jumeau au reste du site : afficher une alerte ou une recommandation dans les pages principales à partir de `/api/twin`.

### Comment choisir l'objet (exemples d'entraînement)
| Si le sujet parle de… | Objet possible | Capteurs |
|---|---|---|
| école / numérique responsable | boîtier de salle | CO₂, bruit, conso électrique des PC |
| santé / sport | bracelet | rythme cardiaque, pas, température corporelle |
| environnement / eau | bouée de rivière | pH, turbidité, niveau d'eau, température |
| agriculture / alimentation | sonde de sol | humidité du sol, luminosité, température |
| mobilité / ville | borne de rue | passage de vélos, bruit, particules PM2.5 |
| énergie / sobriété | prise connectée | puissance (W), énergie cumulée (kWh), veille |
| solidarité / personnes âgées | capteur de chute | accéléromètre, présence, bouton d'appel |

**Exercice** : pour 3 lignes du tableau, écrire la config (base, min, max, seuils) en 10 min chacune.

### Ce qui impressionnera le jury (à dire au pitch)
- **Utilité** : l'objet répond à un vrai problème du sujet, pas un gadget.
- **Réalisme** : cycles jour/nuit, bruit de mesure, dérive, batterie, signal radio, seuils issus de normes.
- **Temps réel** : les courbes bougent, la LED change de couleur, le journal note les changements d'état.
- **Robustesse** : le « laboratoire de pannes » montre qu'on a pensé aux pannes (capteur bloqué, perte de signal…).
- **Ouvert** : API JSON + export CSV, comme une vraie passerelle IoT.
- **Sobre** : graphiques SVG faits maison, aucune bibliothèque lourde.

### Pour aller plus loin (si on a du temps)
- [ ] Plusieurs objets (une carte avec 3 balises).
- [ ] Recommandation automatique (« Aérez 10 min », « Arrosez la parcelle 2 »).
- [ ] Prédiction simple : tendance des 5 dernières minutes → « seuil atteint dans ~8 min ».
- [ ] Fiche technique de l'objet imaginaire (coût, autonomie, protocole LoRaWAN, boîtier).

---

## 🏆 Le sujet national — méthode

1. **16h39–17h30 : comprendre**. Tout le monde lit le sujet. On liste : utilisateurs, problème, 3 fonctionnalités essentielles. On choisit les défis (max 5) **avant l'heure limite**.
2. **17h30–18h : socle**. Une personne déploie ce projet sur Vercel **tout de suite** (le site doit être en ligne en permanence).
3. **18h–00h : fonctionnalités principales**. Petites tâches de 1 h maximum, une personne par tâche.
4. **00h : point d'équipe**. Ce qui marche, ce qu'on abandonne.
5. **00h–5h : défis + finitions**.
6. **5h–7h : gel des fonctionnalités**. On corrige, on rédige, on prépare la présentation.
7. **7h–8h01 : rendu de chaque défi** sur le site de la Nuit.

### Rôles
- **Chef·fe d'équipe** : découpe les tâches, tranche, surveille l'heure et les livrables.
- **Front** : pages, design, accessibilité.
- **Back** : API, données, déploiement.
- **Jumeau numérique** : adapte et intègre Ctrl+Alt+Lab.
- **Défis & com** : lit les consignes de chaque défi, prépare les rendus et le pitch.

### Règles d'or
- Un point de 5 min toutes les 2 h.
- `git pull` avant de travailler, petits commits souvent.
- On déploie souvent : jamais de première mise en ligne à 7h du matin.
- Dormir 20 min à tour de rôle vaut mieux que coder épuisé.
