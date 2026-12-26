# Notes projet — Bärndütsch Lärne

App d'apprentissage de vocabulaire fr-de-bernois, pour 2 utilisateurs (superdoudou, superpierrot).

## État actuel (fonctionnel)

### Architecture : 3 fichiers
- `index.html` : structure, sections-pages (login, wörterbuech, spiel, hinzufuegen) + modale d'édition
- `app.js` : données + logique
- `stil.css` : style, adapté mobile

### Fonctionnalités
- **Login** : superdoudou / vivelesdentsdumidi, superpierrot / vivelespyrenees
  - Connexion PERSISTANTE : `localStorage.setItem("userId", ...)` (pas sessionStorage)
  - Déconnexion : `localStorage.removeItem("userId")`
- **Navigation par hash URLs** : `#worterbuech`, `#spiel`, `#hinzufuegen` — bouton précédent du navigateur fonctionne, URLs partageables
- **Menu burger** (☰/✕) en haut + nom d'utilisateur + bouton Abmälde
- **Wörterbuech** :
  - 3 colonnes : bd (-->fr), de, fr (-->bd)
  - Cellules bd et fr colorées en vert (gradient gauche→droite) selon % de réussite
  - Recherche + filtre par type (name/verbe/alli)
  - Tri par clic sur en-têtes (⇅)
  - Verbes : participe affiché sous l'infinitif
  - Clic sur une ligne → modale d'édition (même formulaire que l'ajout)
- **Spiel** :
  - Choix direction (Be→Fr / Fr→Be)
  - 4 cases chiffrées : nii Wort (total=0), schlächt (<1/3), mìtu, guet (>2/3) — max affiché à droite, saisie auto-limitée
  - Déroulement : mot → bouton "Zeige" → réponse → Yahoooo!/Neiiii! → mot suivant automatiquement
  - Fin : Punkti + bouton "Niu Runde"
  - Stats écrites immédiatement
- **Hinzufuegen** : nom (dropdown déterminant dr/t/ds), verbe (infinitif + participe), anders
- **Données** : localStorage (`ergebnisse`, `lexikon`) — persiste sur l'appareil, PAS partagé entre utilisateurs

### Astuce cache
`<script src="app.js?v=N">` — incrémenter N à chaque modif d'app.js pour forcer le rechargement.

### Dev local
`python -m http.server 8000` → http://localhost:8000 (Ctrl+Shift+R pour forcer le rechargement)

## Prochaine étape : migration Supabase (base de données en ligne)

### Objectif
Lexique + scores partagés en temps réel entre les 2 utilisateurs.

### Fait
- Projet Supabase créé (Data API activée, "Grant API access" + "Enable RLS" cochés)

### À faire
1. **Tables** (Table Editor) :
   - `benutzer` (id int8 PK, username text, passwort text)
   - `lexikon` (id int8 PK, bd, de, fr, type, teil — tous text sauf id)
   - `ergebnisse` (idw int8, idu int8, totalbefr, rechtbefr, totalfrbe, rechtfrbe int4 — PK composée idw+idu, pas de colonne id simple)
2. **Policies RLS** sur chaque table : "Enable all for anonymous" (SELECT, INSERT, UPDATE)
3. **Récupérer** : URL du projet + clé API publique (Project Settings → API)
4. **Code** :
   - `index.html` : ajouter `<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>` avant app.js
   - `app.js` : `const db = supabase.createClient("URL", "CLE");`
   - Remplacer la couche localStorage : `ladeDaten` lit les tables, `antworte`/`hinzuefüge` écrivent via `db.from(...)`
   - `ergebnisse` peut rester vide : lignes créées à la demande (`assureErgebnisse()` ou upsert dans antworte) — niveau() traite total=0 comme "neu"
   - Attention : appels asynchrones (await) → prévoir chargement au démarrage avant le jeu
5. **Tester en local d'abord** (marche tel quel avec python http.server), vérifier dans le Table Editor que les écritures arrivent
6. **Puis push GitHub** → en ligne

### Déploiement
```powershell
git add .
git commit -m "..."
git push