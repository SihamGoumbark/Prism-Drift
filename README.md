# PRISM DRIFT — Arcade Experience

Un jeu d'arcade rapide et réactif développé en **JavaScript pur (HTML5 Canvas)** et **Tailwind CSS**, conçu avec une esthétique néon moderne et une architecture sans dépendances externes.
 **[Jouer à la démo en ligne](https://sihamgoumbark.github.io/Prism-Drift/)**
## Fonctionnalités Clés
* **Moteur de jeu 60 FPS** propulsé par `requestAnimationFrame` avec gestion fluide des collisions, tremblements d'écran et physique de particules.
* **Système de Power-ups & Risque/Récompense** : Boucliers absorbant les impacts, multiplicateurs de score temporaires (`2X`), et bonus de **frôlement** (*Near Miss* +3 pts).
* **Difficulté progressive** : Augmentation dynamique des niveaux et de la vitesse des obstacles à mesure que le score grimpe.
* **Audio synthétisé en temps réel** via la **Web Audio API** (aucun fichier audio externe requis) avec contrôle mute intégré.
* **Contrôles multi-supports** : Clavier (`←` `→`), souris, et support tactile responsive, incluant un mode pause (`Espace` / `P`).
* **Persistance des données** : Sauvegarde automatique du meilleur score via `localStorage`.

## Technologies Utilisées
* **HTML5 Canvas API** (Rendu graphique 2D, particules, traînée lumineuse)
* **JavaScript ES6+** (Logique de jeu, détection de collisions, gestion d'états)
* **Web Audio API** (Génération d'effets sonores procéduraux)
* **Tailwind CSS** (Interface Glassmorphism et responsive design)

## Lancer le projet en local
1. Cloner le dépôt :
   ```bash
   git clone [https://github.com/SihamGoumbark/prism-drift.git](https://github.com/SihamGoumbark/prism-drift.git)