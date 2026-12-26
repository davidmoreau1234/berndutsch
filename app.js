// ================= DATEN =================
const benutzer = [
    { id: 1, username: "superdoudou",  passwort: "vivelesdentsdumidi" },
    { id: 2, username: "superpierrot", passwort: "vivelespyrenees" }
];

let lexikon = [
    { id: 1, bd: "Aabe",   de: "Abend",     fr: "Soir",   type: "name",   teil: "der" },
    { id: 2, bd: "gaa",    de: "gehen",     fr: "aller",  type: "verbe",  teil: "ggange" },
    { id: 3, bd: "foug",   de: "gehorchen", fr: "obéir",  type: "verbe",  teil: "gfouget" },
    { id: 4, bd: "füecht", de: "feucht",    fr: "humide", type: "anders", teil: "-" },
    { id: 5, bd: "Ggnìk",  de: "Genick",    fr: "nuque",  type: "name",   teil: "ds" }
];

// Ergebnisse: ergebnisse[idWort][idUser] -> { totalBeFr, rechtBeFr, totalFrBe, rechtFrBe }
let ergebnisse = {};
function initErgebnisse() {
    lexikon.forEach(w => {
        if (!ergebnisse[w.id]) ergebnisse[w.id] = {};
        benutzer.forEach(u => {
            if (!ergebnisse[w.id][u.id])
                ergebnisse[w.id][u.id] = { totalBeFr: 0, rechtBeFr: 0, totalFrBe: 0, rechtFrBe: 0 };
        });
    });
}

function ladeDaten() {
    const g = localStorage.getItem("ergebnisse");
    if (g) ergebnisse = JSON.parse(g);
    const l = localStorage.getItem("lexikon");
    if (l) lexikon = JSON.parse(l);
    initErgebnisse();
}
function speichereDaten() {
    localStorage.setItem("ergebnisse", JSON.stringify(ergebnisse));
    localStorage.setItem("lexikon", JSON.stringify(lexikon));
}


// ================= NAVIGATION =================
let idu = localStorage.getItem("userId");

function menü() {
    const nav = document.getElementById("hauptmenü");
    const offen = nav.style.display !== "none" && nav.style.display !== "";
    nav.style.display = offen ? "none" : "flex";
    document.getElementById("burgi").style.display = offen ? "block" : "none";
    document.getElementById("burgi-zu").style.display = offen ? "none" : "block";
}

function zeigeSeite(name) {
    location.hash = name;
}

window.addEventListener("hashchange", ladeSeite);

function ladeSeite() {
    const name = location.hash.replace("#", "") || (idu ? "menu" : "login");
    if (!idu && name !== "login") { location.hash = "login"; return; }
    document.querySelectorAll(".seite").forEach(s => s.classList.remove("aktiv"));
    const seite = document.getElementById("seite-" + name);
    if (!seite) { location.hash = idu ? "menu" : "login"; return; }
    seite.classList.add("aktiv");
    menüZu();
    const ingeloggt = idu && name !== "login";
    document.getElementById("hauptmenü").style.display = "none";
    document.getElementById("burgi").style.display = ingeloggt ? "block" : "none";
    document.getElementById("burgi-zu").style.display = "none";
    document.getElementById("abmälde").style.display = ingeloggt ? "block" : "none";
    document.getElementById("benutzer-name").textContent = ingeloggt ?
        benutzer.find(u => u.id == idu).username : "";
    if (name === "worterbuech") zeigeListe();
    if (name === "hinzufuegen") zeigeFelder();
    if (name === "spiel") resetSpiel();
    if (name === "login" && idu) { location.hash = "menu"; }
}

function menüZu() {
    document.getElementById("hauptmenü").style.display = "none";
    document.getElementById("burgi").style.display = "block";
    document.getElementById("burgi-zu").style.display = "none";
}

function abmälde() {
    localStorage.removeItem("userId");
    idu = null;
    location.hash = "login";
    location.reload();
}

// ================= LOGIN =================
function login() {
    const n = document.getElementById("username").value.trim();
    const p = document.getElementById("passwort").value;
    const u = benutzer.find(x => x.username === n && x.passwort === p);
    if (u) {
        localStorage.setItem("userId", u.id);   // localStorage au lieu de sessionStorage
        idu = u.id;
        zeigeSeite("menu");
    } else {
        document.getElementById("fehler").textContent = "Falschi Agobe.";
    }
}

// ================= WÖRTERBUECH =================
let sortFeld = "bd", sortRichtigig = 1;

function mitArtikel(w) {
    return w.type === "name" && w.teil && w.teil !== "-" ? w.teil + " " + w.bd : w.bd;
}

function pct(e, r) {   // r = "BeFr" ou "FrBe"
    const total = r === "BeFr" ? e.totalBeFr : e.totalFrBe;
    const recht = r === "BeFr" ? e.rechtBeFr : e.rechtFrBe;
    return total === 0 ? null : Math.round(100 * recht / total);
}

function farbe(p) {   // vert de gauche à droite selon le %
    if (p === null) return "transparent";
    return `linear-gradient(to right, rgba(46,164,79,0.45) ${p}%, transparent ${p}%)`;
}

function sortiere(feld) {
    if (sortFeld === feld) sortRichtigig *= -1;
    else { sortFeld = feld; sortRichtigig = 1; }
    zeigeListe();
}

function zeigeListe() {
    const q = document.getElementById("suche").value.toLowerCase();
    const filter = document.getElementById("filter-type").value;

    let liste = lexikon
        .filter(w => !filter || w.type === filter)
        .filter(w => !q ||
            w.bd.toLowerCase().includes(q) ||
            w.de.toLowerCase().includes(q) ||
            w.fr.toLowerCase().includes(q));

    liste.sort((a, b) => {
        let va, vb;
        if (sortFeld === "bd") { va = a.bd.toLowerCase(); vb = b.bd.toLowerCase(); }
        if (sortFeld === "de") { va = a.de.toLowerCase(); vb = b.de.toLowerCase(); }
        if (sortFeld === "fr") { va = a.fr.toLowerCase(); vb = b.fr.toLowerCase(); }
        return va < vb ? -sortRichtigig : va > vb ? sortRichtigig : 0;
    });

    const rows = liste.map(w => {
        const e = ergebnisse[w.id][idu];
        const pBeFr = pct(e, "BeFr"), pFrBe = pct(e, "FrBe");
        const bdTxt = w.type === "verbe"
            ? `<b>${mitArtikel(w)}</b><br><small>${w.teil}</small>`
            : `<b>${mitArtikel(w)}</b>`;
        return `<tr onclick="bearbeite(${w.id})">
            <td style="background:${farbe(pBeFr)}">${bdTxt}</td>
            <td>${w.de}</td>
            <td style="background:${farbe(pFrBe)}">${w.fr}</td>
        </tr>`;
    });
    document.getElementById("liste").innerHTML = rows.join("");
}

// ================= MODALE (bearbeite) =================
let bearbeiteId = null;

function bearbeite(id) {
    const w = lexikon.find(x => x.id == id);   // == et pas ===, au cas où id serait une chaîne
    if (!w) { console.log("Mot introuvable:", id, lexikon); return; }
    bearbeiteId = id;
    document.getElementById("m-type").value = w.type;
    zeigeFelder("m-");
    if (w.type === "name")   document.getElementById("m-artikel").value = w.teil;
    if (w.type === "verbe")  document.getElementById("m-partizip").value = w.teil;
    document.getElementById("m-bd").value = w.bd;
    document.getElementById("m-de").value = w.de;
    document.getElementById("m-fr").value = w.fr;
    document.getElementById("m-meldung").textContent = "";
    document.getElementById("modale").style.display = "block";
}

function spichereModale() {
    const w = lexikon.find(x => x.id == bearbeiteId);   // == également
    if (!w) {
        console.log("spichereModale: mot introuvable, bearbeiteId =", bearbeiteId);
        return;
    }
    const t = document.getElementById("m-type").value;
    const v = i => document.getElementById(i).value.trim();

    w.type = t;
    w.bd = v("m-bd");
    w.de = v("m-de");
    w.fr = v("m-fr");
    if (t === "name")  w.teil = v("m-artikel");
    if (t === "verbe") w.teil = v("m-partizip");
    if (t === "anders") w.teil = "-";

    const meldung = document.getElementById("m-meldung");
    if (!w.bd || !w.de || !w.fr) {
        meldung.style.color = "#d1242f";
        meldung.textContent = "Alli Fälder uffülle!";
        return;
    }
    speichereDaten();
    schliesseModale();
    zeigeListe();
}

function schliesseModale() {
    document.getElementById("modale").style.display = "none";
}


// ================= HINZUFÜGEN =================
function feld(prefix, id, platz) {
    return `<input type="text" id="${prefix}${id}" placeholder="${platz}">`;
}

function feldArtikel(prefix) {
    return `<select id="${prefix}artikel">
        <option value="dr">dr</option>
        <option value="t">t</option>
        <option value="ds">ds</option>
    </select>`;
}

// prefix = "" pour la page ajouter, "m-" pour la modale
function zeigeFelder(prefix = "") {
    const t = document.getElementById(prefix + "type").value;
    let f = "";
    if (t === "name")   f = feldArtikel(prefix) + feld(prefix, "bd", "Bärndütsch") + feld(prefix, "de", "Deutsch") + feld(prefix, "fr", "Französisch");
    if (t === "verbe")  f = feld(prefix, "bd", "Bärndütsch (Infinitiv)") + feld(prefix, "partizip", "Partizip (bd)") + feld(prefix, "de", "Deutsch (Infinitiv)") + feld(prefix, "fr", "Französisch");
    if (t === "anders") f = feld(prefix, "bd", "Bärndütsch") + feld(prefix, "de", "Deutsch") + feld(prefix, "fr", "Französisch");
    document.getElementById(prefix + "felder").innerHTML = f;
}

function hinzuefüge() {
    const t = document.getElementById("type").value;
    const v = i => document.getElementById(i).value.trim();
    const neueId = Math.max(...lexikon.map(w => w.id)) + 1;
    const teil = t === "name" ? v("artikel") : t === "verbe" ? v("partizip") : "-";
    const wort = { id: neueId, bd: v("bd"), de: v("de"), fr: v("fr"), type: t, teil: teil };

    const meldung = document.getElementById("meldung");
    if (!wort.bd || !wort.de || !wort.fr) {
        meldung.style.color = "#d1242f";
        meldung.textContent = "Alli Fälder uffülle!";
        return;
    }
    lexikon.push(wort);
    initErgebnisse();
    speichereDaten();
    meldung.style.color = "#2ea44f";
    meldung.textContent = "Gspeicheret! ✅";
    zeigeFelder();
}





// ================= SPIEL =================
let richtung, aktuelle, richtige = 0, total = 0;
let spielListe = [];

function niveau(w) {
    const e = ergebnisse[w.id][idu];
    const t = richtung === "BeFr" ? e.totalBeFr : e.totalFrBe;
    const r = richtung === "BeFr" ? e.rechtBeFr : e.rechtFrBe;
    if (t === 0) return "neu";
    if (r < t / 3) return "schlecht";
    if (r > t / 3 * 2) return "gut";
    return "mittel";
}

function berechneMax() {
    richtung = document.getElementById("richtung").value;
    const counts = { neu: 0, schlecht: 0, mittel: 0, gut: 0 };
    lexikon.forEach(w => counts[niveau(w)]++);
    document.getElementById("max-neu").textContent = "max " + counts.neu;
    document.getElementById("max-schlecht").textContent = "max " + counts.schlecht;
    document.getElementById("max-mittel").textContent = "max " + counts.mittel;
    document.getElementById("max-gut").textContent = "max " + counts.gut;
}

function begrenze(idInput, idMax) {
    const input = document.getElementById(idInput);
    const max = parseInt(document.getElementById(idMax).textContent.replace("max ", ""));
    if (isNaN(parseInt(input.value)) || parseInt(input.value) < 0) input.value = 0;
    if (parseInt(input.value) > max) input.value = max;
}

// Réinitialise l'affichage du jeu à chaque arrivée sur la page
function resetSpiel() {
    document.getElementById("karte").style.display = "none";
    document.getElementById("spiel-auswahl").style.display = "block";
    spielListe = [];
    aktuelle = null;
    berechneMax();
}

function startSpiel() {
    richtung = document.getElementById("richtung").value;
    berechneMax();
    begrenze("anz-neu", "max-neu");
    begrenze("anz-schlecht", "max-schlecht");
    begrenze("anz-mittel", "max-mittel");
    begrenze("anz-gut", "max-gut");

    const wahl = {
        neu: parseInt(document.getElementById("anz-neu").value) || 0,
        schlecht: parseInt(document.getElementById("anz-schlecht").value) || 0,
        mittel: parseInt(document.getElementById("anz-mittel").value) || 0,
        gut: parseInt(document.getElementById("anz-gut").value) || 0
    };

    spielListe = [];
    for (const [niv, n] of Object.entries(wahl)) {
        const pool = lexikon.filter(w => niveau(w) === niv)
                            .sort(() => Math.random() - 0.5)
                            .slice(0, n);
        spielListe.push(...pool);
    }
    spielListe.sort(() => Math.random() - 0.5);

    if (spielListe.length === 0) return;

    richtige = 0; total = 0;
    document.getElementById("spiel-auswahl").style.display = "none";
    document.getElementById("karte").style.display = "block";
    naechstes();
}

function naechstes() {
    document.getElementById("weiter").style.display = "none";
    document.getElementById("knoepp").style.display = "none";
    document.getElementById("antwort").textContent = "";

    if (spielListe.length === 0) {
        document.getElementById("frage").textContent = "Fertig! 🎉";
        document.getElementById("antwort").innerHTML = "Punkti: " + richtige + "/" + total +
            "<br><button onclick='resetSpiel()'>Niu Runde</button>";
        document.getElementById("knoepp").style.display = "none";
        return;
    }

    aktuelle = spielListe.pop();
    document.getElementById("frage").textContent =
        richtung === "BeFr" ? mitArtikel(aktuelle) : aktuelle.fr;
    document.getElementById("zeige").style.display = "block";
}

function zeigeAntwort() {
    document.getElementById("zeige").style.display = "none";
    document.getElementById("antwort").innerHTML =
        "✅ " + mitArtikel(aktuelle) + " / " + aktuelle.de + " / " + aktuelle.fr;
    document.getElementById("knoepp").style.display = "block";
}


function antworte(ja) {
    const e = ergebnisse[aktuelle.id][idu];
    e["total" + richtung]++;
    if (ja) e["recht" + richtung]++;
    richtige += ja ? 1 : 0;
    total++;
    speichereDaten();
    naechstes();   // directement au mot suivant
}






// ================= START =================
ladeDaten();
ladeSeite();
document.getElementById("passwort").addEventListener("keydown", e => {
    if (e.key === "Enter") login();
});