# Notes projet — Bärndütsch Lärne

App d'apprentissage de vocabulaire fr-de-bernois, pour 2 utilisateurs (superdoudou, superpierrot).

## État actuel (FONCTIONNEL, migration Supabase TERMINÉE)

### Architecture : 3 fichiers
- `index.html` : structure, sections-pages (login, wörterbuech, spiel, hinzufuegen) + modale d'édition
  - Charge Supabase JS (CDN) puis `app.js?v=N`
- `app.js` : connexion base + logique
- `stil.css` : style, adapté mobile, polices réduites

### Backend : Supabase (partagé entre les 2 utilisateurs)
- Projet : https://supabase.com/dashboard/project/wyjkpbkrmaskjpopghvv
- URL API : https://wyjkpbkrmaskjpopghvv.supabase.co
- Clé publique (publishable) dans app.js — c'est normal qu'elle soit visible
- Tables :
  - `benutzer` (id int8 auto PK, username, passwort) — 1=superdoudou, 2=superpierrot
  - `lexikon` (id int8 auto PK, bd, de, fr, type, teil, hilfswverb, lastidu, datum)
    - teil = déterminant (dr/t/ds) pour les noms, participe pour les verbes, "-" sinon
    - hilfswverb = "haa" ou "sii" (verbes seulement)
    - lastidu = id benutzer du dernier modificateur, datum = date modif
  - `ergebnisse` (idw, idu — PK composée, totalbefr, rechtbefr, totalfrbe, rechtfrbe)
- Policies RLS "tout_le_monde" : for all to anon using (true) with check (true) sur les 3 tables

### Fonctionnalités
- **Login** : vérifié dans la table benutzer (async), connexion PERSISTANTE (localStorage "userId")
- **Navigation par hash URLs** (#worterbuech, #spiel, #hinzufuegen) + menu burger (☰/✕)
- **Wörterbuech** :
  - 3 colonnes : bd(>fr), de, fr(>bd)
  - Cellules bd et fr colorées en vert (gradient) selon % de réussite
  - Recherche + filtre par type, tri par clic sur en-têtes
  - Verbes : participe + auxiliaire (haa/sii) affichés sous l'infinitif
  - Clic sur une ligne → modale d'édition (pré-remplie, y compris hilfswverb)
- **Spiel** :
  - Direction Be→Fr / Fr→Be
  - 4 cases chiffrées (nii/schlächt/mìtu/guet), max affiché, cases vidées à chaque retour
  - Question : Be→Fr = inf bd · partizip (haa/sii) ou artikel+bd ; Fr→Be = fr / de
  - Réponse : l'autre côté complet (partizip + auxiliaire pour les verbes)
  - Fin : Punkti + 2 boutons empilés : "Niu Runde (glychi Richtigig)" / "Niu Runde (umgchert)"
    → rejouent les MÊMES mots (spielGespichert) remélangés, même sens ou inversé
  - Stats écrites immédiatement via upsert (idw, parseInt(idu), onConflict "idw,idu")
- **Hinzufuegen** : nom (dropdown dr/t/ds), verbe (inf + partizip + dropdown haa/sii/?), anders
  - id généré par la base ; lastidu enregistré à chaque ajout/modif

### Pièges rencontrés (pour mémoire)
- Cache navigateur : incrémenter `?v=N` à chaque modif d'app.js (actuellement ~v16)
- idu du localStorage est une CHAÎNE → toujours parseInt(idu) dans les requêtes
- ladeDaten : ne charger ergebnisses que si idu existe (sinon NaN)
- Une seule définition par fonction (pas de doublons collés) — sinon SyntaxError
- await uniquement dans les fonctions async
- PK composée ergebnisses : à créer en SQL, l'interface graphique ajoute des FK parasites

### Dev local
`python -m http.server 8000` → http://localhost:8000 (Ctrl+Shift+R pour forcer)

## Idées pour plus tard (pas fait)
- Afficher qui a modifié un mot en dernier (lastidu → username) dans le lexique/modale
- Conjugaison complète dans la réponse du jeu ("er isch ggange" / "er hät gfouget")
- Durcir les policies RLS (actuellement tout est ouvert à la clé publique)
- Supprimer des mots (bouton dans la modale) — pas encore implémenté

## Déploiement
```powershell
cd C:\Users\User\kDrive3\kdrivedavidmoreau\deutsch\berndutsch
git add .
git commit -m "..."
git push