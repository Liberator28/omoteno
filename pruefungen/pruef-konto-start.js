/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Konto und Anfrageformular von Hand bedient

     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-konto-start.js

   Beide Seiten waren bis zum 30.08. von KEINER Prüfung angefasst.
   Gefunden hat diese hier beim ersten Lauf: Das <select> für die
   Öffnungszeiten stand auf 15px. Unter 16px zoomt iOS beim Antippen
   in die Seite hinein, und der Gastronom muss danach wieder
   herauszoomen, um den Rest des Formulars zu sehen (CLAUDE.md §3.5).

   Seit 10.11. bietet keine Seite mehr eine Registrierung an (Abschnitt
   „nur Anmelden“) — Zugänge legt Omoteno an.

   Gefahren wird OHNE Netz nach außen. Für konto.html ist das der
   entscheidende Fall: Die Seite lädt supabase-js aus /lib/ (selbst ausgeliefert), und
   wenn das ausbleibt, darf sie NICHT weiß werden, sondern muss
   sagen, was los ist.

   Was hier bewusst NICHT als Fehler zählt:
     · der Stopp „Supabase-Bibliothek nicht geladen" in konto.html.
       Er ist Absicht — die Erklärung steht schon auf dem Schirm,
       und der throw hält an, bevor createClient() eine Zeile weiter
       mit einer nutzloseren Meldung abstürzt.
     · die Falle für Werbeschleudern in start.html. Sie ist 1px
       groß, liegt bei -9999px und wird von keinem Menschen
       angetippt.
   Ein Test, der beides meldet, schlägt Fehlalarm — und Fehlalarme
   bringen einem bei, ihn zu übergehen.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const SEITEN_DA = fs.readdirSync(path.join(__dirname, "..", "seiten")).filter(d => d.endsWith(".html"));
/* Die beiden Seiten liegen in seiten/, eine Ebene hoeher. */
const SEITEN = path.join(__dirname, "..", "seiten");
let fehler = 0, hinweise = 0;
const ok   = (g,t,z) => { console.log((g?"  ok   ":"  FEHL ")+t+(z?"  → "+z:"")); if(!g) fehler++; };
const hinw = (g,t,z) => { console.log((g?"  ok   ":"  hinw ")+t+(z?"  → "+z:"")); if(!g) hinweise++; };
/* Der Stopp in konto.html ist ABSICHT: Die Seite zeigt erst die
   Erklaerung und wirft dann, damit supabase.createClient() eine Zeile
   weiter nicht mit einer nutzloseren Meldung abstuerzt. Ein Test, der
   das als Fehler meldet, schlaegt Fehlalarm — und Fehlalarme bringen
   einem bei, den Test zu uebergehen. */
const echt = k => k.filter(z =>
  !/net::ERR|Failed to (load|fetch)|ERR_FAILED|Load failed/i.test(z) &&
  !/Supabase-Bibliothek nicht geladen/.test(z));

/* ═══ Die Kontoseite MIT Bibliothek, aber weiter ohne Netz ═══════
   Der Abschnitt oben fährt die Seite so, wie sie aussieht, wenn
   supabase-js nicht durchkommt. Für den Google-Knopf brauche ich
   das Gegenteil: Die Bibliothek muss da sein, sonst hält der throw
   in konto.html das ganze Skript an und der Knopf lebt gar nicht.

   Statt ins Netz zu gehen, wird die Bibliothek GESTELLT — ein
   Nachbau mit genau den Methoden, die die Seite beim Laden und
   beim Klick anfasst. Der Nachbau ahmt dabei die Stelle nach, um
   die es geht: OHNE skipBrowserRedirect springt er selbst weg,
   genau wie das Original. So reproduziert der Gegenbeweis den
   echten Anlassfall und nicht eine Bequemlichkeit von mir.

   `anbieter`: true | false  → so antwortet /auth/v1/settings
               "fehler"      → die Frage kommt nicht durch */
const BIBLIOTHEK = `
window.supabase = {
  createClient: function(adresse, schluessel){
    return {
      auth: {
        getSession:        async () => ({ data:{ session: window.__sitzung || null }, error:null }),
        onAuthStateChange: () => ({ data:{ subscription:{ unsubscribe(){} } } }),
        signInWithOAuth:   async (o) => {
          window.__oauth = JSON.parse(JSON.stringify(o));
          const f = new URLSearchParams({
            provider: o.provider,
            redirect_to: (o.options || {}).redirectTo || ""
          });
          const ziel = adresse + "/auth/v1/authorize?" + f.toString();
          /* Genau wie im Original: ohne skipBrowserRedirect geht die
             Bibliothek selbst weg, und alles danach ist toter Code. */
          if(!(o.options || {}).skipBrowserRedirect) location.assign(ziel);
          return { data:{ provider:o.provider, url:ziel }, error:null };
        },
        signInWithPassword:    async (a) => { (window.__aufrufe = window.__aufrufe || []).push("signInWithPassword"); window.__sitzung = { user:{ id:"u-1", email:a.email } }; return { error:null }; },
        signUp:                async () => { (window.__aufrufe = window.__aufrufe || []).push("signUp"); return { data:null, error:null }; },
        resetPasswordForEmail: async () => ({ error:null }),
        signOut:               async () => ({})
      },
      rpc:  async (fn) => { (window.__aufrufe = window.__aufrufe || []).push("rpc:" + fn); return { data:null, error:null }; },
      from: () => ({ select: () => ({ limit: async () => ({ data:[], error:null }) }) }),
      storage: { from: () => ({}) }
    };
  }
};`;

async function googleSeite(b, anbieter, w, h){
  const ctx = await b.newContext({ viewport:{ width:w||390, height:h||844 } });
  const p = await ctx.newPage();
  const kons = [], gerufen = [];
  p.on("pageerror", e => kons.push("JS: " + String(e).slice(0,150)));
  p.on("console", m => { if(m.type()==="error") kons.push(m.text().slice(0,150)); });

  /* Seit 08.10. liefert omoteno supabase-js selbst aus (/lib/…), mit
     integrity. Eine untergeschobene Datei an dieser Adresse weist der
     Browser ab — genau das soll er (pruef-sicherheit.js prüft es). Der
     Ersatz kommt deshalb VOR dem Laden, die echte Datei wird
     abgewiesen wie früher der Weg zu jsdelivr. */
  await p.addInitScript(BIBLIOTHEK);
  await p.route("**/*", r => {
    const u = r.request().url();
    gerufen.push(u);
    if(/supabase-js/.test(u))            return r.abort();
    if(u.startsWith("file://"))          return r.continue();
    if(/\/auth\/v1\/settings/.test(u)){
      if(anbieter === "fehler")          return r.abort();
      return r.fulfill({ contentType:"application/json",
        body: JSON.stringify({ external:{ google: !!anbieter, email:true } }) });
    }
    /* Der Sprung zu authorize wird mit 204 beantwortet, nicht
       abgewiesen. Grund, und der hat mich eine Runde gekostet:
       Ein abgewiesener Hauptrahmen-Sprung setzt in Chromium eine
       FEHLERSEITE — der JS-Zusammenhang der Seite ist dann weg,
       und window.__oauth war null, obwohl der Aufruf stattgefunden
       hatte. Auf 204 bleibt der Browser stehen, wo er ist.
       Der Versuch steht trotzdem in `gerufen`. */
    if(/\/auth\/v1\/authorize/.test(u)) return r.fulfill({ status:204, body:"" });
    /* Alles Übrige — Schriften und dergleichen — wird abgewiesen. */
    return r.abort();
  });

  await p.goto("file://" + path.join(SEITEN, "konto.html"));
  await p.waitForTimeout(900);
  return { ctx, p, kons, gerufen };
}

async function seite(b, datei, w, h){
  const ctx = await b.newContext({ viewport:{width:w,height:h} });
  const p = await ctx.newPage();
  const kons = [];
  p.on("pageerror", e => kons.push("JS: " + String(e).slice(0,150)));
  p.on("console", m => { if(m.type()==="error") kons.push(m.text().slice(0,150)); });
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.goto("file://" + path.join(SEITEN, datei));
  await p.waitForTimeout(1100);
  return { ctx, p, kons };
}

(async () => {
  /* Die Dateien neben sich suchen, nicht an einem festen Pfad — nach
     einer Umbenennung fällt eine Prüfung sonst mit ENOENT um und wird
     nicht mehr gelesen (CLAUDE.md §8.2). */
  for(const d of ["konto.html","start.html"]){
    if(!fs.existsSync(path.join(SEITEN, d))){
      console.error(d + " fehlt neben dem Skript."); process.exit(1);
    }
  }
  const b = await chromium.launch();

  /* ══ KONTO ══════════════════════════════════════════════════ */
  for(const [n,w,h] of [["Telefon",390,844],["Rechner",1280,900]]){
    const { ctx, p, kons } = await seite(b, "konto.html", w, h);
    console.log("\n══ konto.html · " + n);

    /* Die Bibliothek (/lib/…) gibt es unter file:// nicht. Genau
       dieser Fall soll eine ERKLAERUNG zeigen, keinen weissen Schirm. */
    const txt = (await p.textContent("body")) || "";
    ok(txt.replace(/\s+/g," ").trim().length > 120,
      "die Seite steht, obwohl die Bibliothek fehlt", txt.replace(/\s+/g," ").trim().slice(0,54));
    ok(/nicht erreichbar|nicht geladen|keine Verbindung/i.test(txt),
      "und sagt, was los ist", (txt.match(/[^.]*nicht erreichbar[^.]*/i)||["—"])[0].trim().slice(0,60));

    /* Nichts darf seitlich schieben, kein Knopf darf ins Leere fuehren. */
    const ueber = await p.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ueber <= 1, "nichts schiebt seitlich", ueber + "px");

    /* Zweite Quelle: die Seiten, die es unter seiten/ wirklich gibt (vorher eine
       feste Liste — AGB und AVV kamen dazu und galten als „ins Leere“). */
    const tote = await p.evaluate(da => [...document.querySelectorAll('a[href]')]
      .map(a => a.getAttribute("href"))
      .filter(h => h && !/^(https?:|mailto:|tel:|#)/.test(h))
      .filter(h => !da.includes(h.replace(/^\//, "").split(/[?#]/)[0])), SEITEN_DA);
    ok(tote.length === 0, "kein Link zeigt ins Leere", tote.join(", ") || "alle bekannt");

    /* Eingabefelder: 16px und ausdrueckliche Schriftfarbe (§3.5) */
    const felder = await p.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
      .filter(el => el.offsetParent !== null)
      .map(el => { const s = getComputedStyle(el);
        return { typ: el.type || el.tagName, gr: parseFloat(s.fontSize),
                 farbe: s.color, id: el.id || "(ohne id)" }; }));
    const zuKlein = felder.filter(f => f.gr < 16);
    hinw(zuKlein.length === 0, "jedes Eingabefeld hat mindestens 16px (sonst zoomt iOS)",
      zuKlein.length ? zuKlein.map(f => f.id+" "+f.gr+"px").join(", ") : felder.length + " Felder");

    ok(echt(kons).length === 0, "kein Fehler in der Konsole", echt(kons)[0] || "still");
    await ctx.close();
  }

  /* ══ KEIN WEG ZUR REGISTRIERUNG (10.11.) ═════════════════════
     Wunsch: „Ich möchte sie vorher anmelden ohne Konto, mach das Registrieren komplett raus, ich gebe die
     Zugangsdaten über Supabase Auth frei.“ Weg sind „Neu hier“, der Google-Knopf (er legte beim ersten Mal ein
     Konto an), „Betrieb anlegen“ nach der Anmeldung und „Konto anlegen“ auf Startseite und Landingpage.
     Die eigentliche Sperre ist „Allow new users to sign up = AUS“ in Supabase — die steht nicht im Verzeichnis
     und ist hier NICHT geprüft. Geprüft ist, dass keine Seite den Weg mehr anbietet und Anmelden weiter geht. */
  {
    console.log("\n══ konto.html · nur Anmelden");
    const { ctx, p, kons } = await googleSeite(b, true);
    const m = await p.evaluate(() => ({
      tor: !document.getElementById("tor").hidden,
      google: !!document.getElementById("googleKnopf"),
      modus: document.querySelectorAll("[data-modus]").length,
      felder: ["fBetrieb", "fOrt", "obName", "obOrt", "obKnopf"].filter(id => document.getElementById(id)),
      text: document.body.innerText.replace(/\s+/g, " "),   /* sichtbarer Text — textContent läse auch Skript und Kommentare */
      zugang: (a => a ? a.getAttribute("href") : null)(document.querySelector("#keinZugang a"))
    }));
    ok(m.tor, "Voraussetzung: die Anmeldung steht da");
    ok(!m.google, "kein Google-Knopf (er legte beim ersten Mal ein Konto an)");
    ok(m.modus === 0, "kein Umschalter „Anmelden / Neu hier“", m.modus + " Knöpfe");
    ok(m.felder.length === 0, "keine Felder zum Anlegen eines Betriebs", m.felder.join(", "));
    const verboten = ["Neu hier", "Konto anlegen", "Mit Google", "Betrieb anlegen", "Zwei Wochen, ohne Haken"].filter(w => m.text.includes(w));
    ok(verboten.length === 0, "kein Satz, der zum Registrieren einlädt", verboten.join(", "));
    ok(m.zugang === "start.html" && SEITEN_DA.includes("start.html"), "„Noch keinen Zugang?“ führt zum Anfrageformular", m.zugang);
    /* Anmelden geht weiter — und ruft nie signUp */
    await p.fill("#fMail", "besitzer@example.com"); await p.fill("#fPass", "geheim123");
    await p.click("#torKnopf"); await p.waitForTimeout(600);
    const nach = await p.evaluate(() => ({ aufrufe: window.__aufrufe || [], ohne: !document.getElementById("ohneBetrieb").hidden,
      ohneText: document.getElementById("ohneBetrieb").textContent.replace(/\s+/g, " ").trim(),
      formular: document.querySelectorAll("#ohneBetrieb input, #ohneBetrieb button").length }));
    ok(nach.aufrufe.includes("signInWithPassword"), "„Anmelden“ meldet mit E-Mail und Passwort an", nach.aufrufe.join(", "));
    ok(!nach.aufrufe.includes("signUp") && !nach.aufrufe.includes("rpc:betrieb_anlegen"), "nie signUp, nie betrieb_anlegen", nach.aufrufe.join(", "));
    ok(nach.ohne && /Omoteno richtet das/.test(nach.ohneText) && nach.formular === 0,
      "Zugang ohne Betrieb: ein Satz, kein Formular", nach.ohneText.slice(0, 70));
    ok(echt(kons).length === 0, "kein Fehler in der Konsole", echt(kons)[0] || "still");
    await ctx.close();
  }
  {
    /* Ein alter Link aus einer Anfrage (?anfrage=…) öffnet nur die Anmeldung, ohne Fehler und ohne Vorbelegung zum Registrieren */
    const ctx = await b.newContext({ viewport:{ width:390, height:844 } });
    const p = await ctx.newPage(); const kons = [];
    p.on("pageerror", e => kons.push("JS: " + String(e).slice(0,150)));
    await p.addInitScript(BIBLIOTHEK);
    await p.addInitScript(() => { try{ sessionStorage.setItem("omoteno-anfrage", JSON.stringify({ kennung:"OMO-TEST1", betrieb:"Bellasia", ort:"Niederklein", email:"besitzer@example.com" })); }catch(e){} });
    await p.route("**/*", r => r.request().url().startsWith("file://") && !/supabase-js/.test(r.request().url()) ? r.continue() : r.abort());
    await p.goto("file://" + path.join(SEITEN, "konto.html") + "?anfrage=OMO-TEST1");
    await p.waitForTimeout(800);
    const a = await p.evaluate(() => ({ tor: !document.getElementById("tor").hidden, betrieb: document.body.textContent.includes("Niederklein") }));
    ok(a.tor && !a.betrieb, "alter Anfrage-Link: nur die Anmeldung, nichts zum Registrieren vorbelegt", JSON.stringify(a));
    ok(echt(kons).length === 0, "kein Fehler in der Konsole", echt(kons)[0] || "still");
    await ctx.close();
  }
  {
    /* Startseite und Landingpage bieten kein „Konto anlegen“ mehr an */
    const start = fs.readFileSync(path.join(SEITEN, "start.html"), "utf8"), web = fs.readFileSync(path.join(SEITEN, "omoteno-web.html"), "utf8");
    ok(!/id="kontoWeiter"|>Konto anlegen und weitermachen</.test(start), "Anfrageformular: kein Knopf „Konto anlegen und weitermachen“");
    const testen = [...web.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(?:<span[^>]*>)?Zwei Wochen/g)].map(x => x[1]);
    ok(testen.length >= 1 && testen.every(h => h === "/start.html"), "Landingpage: jedes „Zwei Wochen testen“ führt zum Anfrageformular", testen.join(", "));
    ok(!/Konto anlegen, Karte einlesen/.test(web), "Landingpage: kein „Konto anlegen, Karte einlesen“");
  }

  /* ══ ANFRAGEFORMULAR ════════════════════════════════════════ */
  for(const [n,w,h] of [["Telefon",390,844],["Rechner",1280,900]]){
    const { ctx, p, kons } = await seite(b, "start.html", w, h);
    console.log("\n══ start.html · " + n);

    const txt = (await p.textContent("body")) || "";
    ok(txt.replace(/\s+/g," ").trim().length > 200, "das Formular steht",
      txt.replace(/\s+/g," ").trim().slice(0,54));

    /* Durch die Schritte gehen — jeder muss Felder haben und weiter fuehren. */
    const schritte = await p.evaluate(() => {
      const b = document.querySelectorAll(".balken-teil, [data-schritt]");
      return b.length;
    });
    hinw(schritte > 0, "der Fortschrittsbalken ist da", schritte + " Teile");

    const weiter = await p.$('[data-nav="weiter"]');
    ok(!!weiter, "es gibt einen Weiter-Knopf");
    if(weiter){
      /* Leer weiterklicken muss GEBREMST werden, nicht durchgehen. */
      await weiter.click(); await p.waitForTimeout(500);
      const gemeckert = await p.evaluate(() =>
        document.querySelectorAll(".feld.falsch, [aria-invalid=true], .fehler").length);
      hinw(gemeckert > 0, "leeres Weiterklicken wird bemaengelt statt durchgelassen",
        gemeckert + " Feld(er) markiert");
    }

    /* Die Falle fuer Werbeschleudern muss unsichtbar sein. */
    const falle = await p.evaluate(() => {
      const f = document.getElementById("falle");
      if(!f) return "keine";
      const r = f.getBoundingClientRect();
      return (r.width <= 2 || r.height <= 2 || r.left < -1000) ? "unsichtbar" : "SICHTBAR";
    });
    ok(falle !== "SICHTBAR", "die Falle fuer Werbeschleudern ist unsichtbar", falle);

    const ueber = await p.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ueber <= 1, "nichts schiebt seitlich", ueber + "px");

    const felder = await p.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
      .filter(el => el.offsetParent !== null)
      .map(el => ({ gr: parseFloat(getComputedStyle(el).fontSize), id: el.id || el.name || "(ohne)" })));
    /* Die Falle fuer Werbeschleudern zaehlt nicht: Sie ist 1px gross,
       liegt bei -9999px und wird von keinem Menschen angetippt. */
    const zuKlein = felder.filter(f => f.gr < 16 && f.id !== "falle");
    hinw(zuKlein.length === 0, "jedes Eingabefeld hat mindestens 16px",
      zuKlein.length ? zuKlein.slice(0,4).map(f => f.id+" "+f.gr+"px").join(", ")
                     : felder.length + " Felder");

    ok(echt(kons).length === 0, "kein Fehler in der Konsole", echt(kons)[0] || "still");
    await ctx.close();
  }

  await b.close();
  console.log("\n" + (fehler ? fehler + " Fehler" : "Keine Fehler") +
              (hinweise ? ", " + hinweise + " Hinweis(e)" : ""));
  process.exit(fehler ? 1 : 0);
})();
