// ================= DATEN =================
const db = supabase.createClient(
    "https://wyjkpbkrmaskjpopghvv.supabase.co",
    "sb_publishable_w6bgXeI2xqXhlgEIAGM-uA_fuGDUueD"
);
let idu = localStorage.getItem("userId");
let benutzer = [];   
let lexikon = [];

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


async function login() {
    const n = document.getElementById("username").value.trim();
    const p = document.getElementById("passwort").value;
    const { data } = await db.from("benutzer")
        .select("*").eq("username", n).eq("passwort", p);
    if (data && data.length === 1) {
        localStorage.setItem("userId", data[0].id);
        idu = data[0].id;
        await ladeDaten();          // recharge benutzer, lexikon ET les scores du user
        zeigeSeite("menu");
    } else {
        document.getElementById("fehler").textContent = "Falschi Agobe.";
    }
}

async function ladeDaten() {
    const { data: b } = await db.from("benutzer").select("*").order("id");
    benutzer = b;

    const { data: lex } = await db.from("lexikon").select("*").order("id");
    lexikon = lex;

    // Pas loggé -> pas de scores à charger
    if (!idu) return;

    const { data: erg, error: ergError } = await db.from("ergebnisse")
        .select("*")
        .eq("idu", parseInt(idu));
    if (ergError) console.log("Erreur ergebnisse:", ergError.message);
    ergebnisse = {};
    initErgebnisse();
    (erg || []).forEach(r => {
        if (ergebnisse[r.idw]) {
            ergebnisse[r.idw][r.idu] = {
                totalBeFr: r.totalbefr, rechtBeFr: r.rechtbefr,
                totalFrBe: r.totalfrbe, rechtFrBe: r.rechtfrbe
            };
        }
    });
}


async function antworte(ja) {
    const e = ergebnisse[aktuelle.id][idu];
    e["total" + richtung]++;
    if (ja) e["recht" + richtung]++;
    richtige += ja ? 1 : 0;
    total++;

    const cols = richtung === "BeFr"
        ? { totalbefr: e.totalBeFr, rechtbefr: e.rechtBeFr }
        : { totalfrbe: e.totalFrBe, rechtfrbe: e.rechtFrBe };
    await db.from("ergebnisse")
        .upsert({ idw: aktuelle.id, idu: parseInt(idu), ...cols }, { onConflict: "idw,idu" });

    naechstes();
}


// ================= NAVIGATION =================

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
        ? `<b>${mitArtikel(w)}</b><br><small>${w.teil} (${w.hilfswverb || "?"})</small>`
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
    if (w.type === "verbe")  document.getElementById("m-hilfs").value = w.hilfswverb || "haa";
    document.getElementById("m-bd").value = w.bd;
    document.getElementById("m-de").value = w.de;
    document.getElementById("m-fr").value = w.fr;
    document.getElementById("m-meldung").textContent = "";
    document.getElementById("modale").style.display = "block";
}

async function spichereModale() {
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
    if (t === "verbe")  w.hilfswverb = v("m-hilfs");
    if (t === "anders") w.teil = "-";

    const meldung = document.getElementById("m-meldung");
    if (!w.bd || !w.de || !w.fr) {
        meldung.style.color = "#d1242f";
        meldung.textContent = "Alli Fälder uffülle!";
        return;
    }
    if (w.type === "verbe") document.getElementById("m-hilfs").value = w.hilfswverb || "haa";
    const { error } = await db.from("lexikon")

            .update({ bd: w.bd, de: w.de, fr: w.fr, type: w.type, teil: w.teil,
                  hilfswverb: w.hilfswverb || null, lastidu: idu })
            .eq("id", w.id);
    if (error) { meldung.textContent = error.message; return; }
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
    if (t === "verbe")  f = feld(prefix, "bd", "Bärndütsch (Infinitiv)")
        + feld(prefix, "partizip", "Partizip (bd)")
        + `<select id="${prefix}hilfs">
            <option value="">hàà/sii ?</option>
            <option value="haa">haa</option>
            <option value="sii">sii</option>
        </select>`
        + feld(prefix, "de", "Deutsch (Infinitiv)") + feld(prefix, "fr", "Französisch");
    if (t === "anders") f = feld(prefix, "bd", "Bärndütsch") + feld(prefix, "de", "Deutsch") + feld(prefix, "fr", "Französisch");
    document.getElementById(prefix + "felder").innerHTML = f;
}


async function hinzuefüge() {
    const t = document.getElementById("type").value;
    const v = i => document.getElementById(i).value.trim();

    const teil = t === "name" ? v("artikel") : t === "verbe" ? v("partizip") : "-";
    const wort = { bd: v("bd"), de: v("de"), fr: v("fr"), type: t, teil: teil };

    const meldung = document.getElementById("meldung");
    if (!wort.bd || !wort.de || !wort.fr) {
        meldung.style.color = "#d1242f";
        meldung.textContent = "Alli Fälder uffülle!";
        return;
    }

    const { data, error } = await db.from("lexikon")
        .insert({ bd: wort.bd, de: wort.de, fr: wort.fr, type: wort.type,
                  teil: wort.teil, hilfswverb: t === "verbe" ? v("hilfs") : null,
                  lastidu: idu })
        .select();
    if (error) { meldung.style.color = "#d1242f"; meldung.textContent = error.message; return; }

    lexikon.push(data[0]);
    initErgebnisse();
    meldung.style.color = "#2ea44f";
    meldung.textContent = "Gspeicheret! ✅";
    zeigeFelder();
}




// ================= SPIEL =================
let richtung, aktuelle, richtige = 0, total = 0;
let spielListe = [];
let spielGespichert = [];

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

function frageText(w) {
    if (richtung === "BeFr") {
        if (w.type === "verbe") return w.bd + " · " + w.teil + " (" + (w.hilfswverb || "?") + ")";
        return mitArtikel(w);
    }
    // côté fr : fr + de
    return w.fr + " / " + w.de;
}

function antwortText(w) {
    if (richtung === "BeFr") {
        // fr + de
        return w.fr + " / " + w.de;
    }
    // côté bd complet : partizip (+hilfsverb) pour les verbes, artikel + bd, puis de
    if (w.type === "verbe") return w.teil + " (" + (w.hilfswverb || "?") + ") · " + mitArtikel(w) + " / " + w.de;
    return mitArtikel(w) + " / " + w.de;
}

// Réinitialise l'affichage du jeu à chaque arrivée sur la page
function resetSpiel() {
    document.getElementById("karte").style.display = "none";
    document.getElementById("spiel-auswahl").style.display = "block";
    spielListe = [];
    aktuelle = null;
    // vider les cases
    ["anz-neu", "anz-schlecht", "anz-mittel", "anz-gut"].forEach(id => {
        document.getElementById(id).value = "";
    });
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

    spielGespichert = [...spielListe];   // copie pour les rejouer

    richtige = 0; total = 0;
    document.getElementById("spiel-auswahl").style.display = "none";
    document.getElementById("karte").style.display = "block";
    naechstes();
}

function neuiRunde(umgchert) {
    if (umgchert) {
        richtung = richtung === "BeFr" ? "FrBe" : "BeFr";
        document.getElementById("richtung").value = richtung;
    }
    // remélanger les mêmes mots
    spielListe = [...spielGespichert].sort(() => Math.random() - 0.5);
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
        if (spielListe.length === 0) {
        document.getElementById("frage").textContent = "Fertig! 🎉";
        document.getElementById("antwort").innerHTML =
            "Punkti: " + richtige + "/" + total +
            "<br><button onclick='neuiRunde(false)'>Niu Runde (glychi Richtigig)</button>" +
            "<button onclick='neuiRunde(true)'>Niu Runde (umgchert)</button>";
        document.getElementById("zeige").style.display = "none";
        return;
    }
        document.getElementById("antwort").innerHTML = "Punkti: " + richtige + "/" + total +
            "<br><button onclick='resetSpiel()'>Niu Runde</button>";
        document.getElementById("knoepp").style.display = "none";
        return;
    }

    aktuelle = spielListe.pop();
    document.getElementById("frage").textContent = frageText(aktuelle);
    document.getElementById("zeige").style.display = "block";
}

function zeigeAntwort() {
    document.getElementById("zeige").style.display = "none";
    document.getElementById("antwort").innerHTML =
        document.getElementById("antwort").innerHTML =
        "✅ " + antwortText(aktuelle);
    document.getElementById("knoepp").style.display = "block";
}







// ================= START =================
window.addEventListener("DOMContentLoaded", async () => {
    await ladeDaten();
    ladeSeite();
    document.getElementById("passwort").addEventListener("keydown", e => {
        if (e.key === "Enter") login();
    });
});