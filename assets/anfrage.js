/* Klick-Anfrage: ein Schritt je Bild. Die Seite speichert und sendet nichts. */
(function () {
  "use strict";
  var box = document.querySelector("[data-anfrage]");
  if (!box) return;
  var $ = function (wahl) { return box.querySelector(wahl); };
  var $$ = function (wahl) { return Array.from(box.querySelectorAll(wahl)); };

  // Datensatz für spätere Anbindung. null = weiß ich nicht oder nicht gefragt.
  var daten = {
    leistung: null, flaeche: null, lagen: null, daemmung: null, spachtelstufe: null,
    ort: null, wunschtermin: null, kontakt: { weg: null, zeit: null, telefon: null }
  };
  var name = {}, satz = {};
  var schritte = $$("[data-schritt-id]");
  var ort = document.getElementById("anfrageOrt"), telefon = document.getElementById("rueckrufTelefon");
  var verlauf = ["leistung"], nurRueckruf = false;

  var passt = function (teil) {
    return !teil.dataset.fuer || teil.dataset.fuer.split(" ").indexOf(daten.leistung) !== -1;
  };
  var offene = function () {
    return schritte.filter(function (s) {
      return s.dataset.schrittId !== "ende" && (nurRueckruf ? s.dataset.schrittId === "kontakt" : passt(s));
    }).map(function (s) { return s.dataset.schrittId; });
  };

  var nachricht = function () {
    var k = daten.kontakt, zeilen;
    if (nurRueckruf) zeilen = ["Hallo Neji Bau, bitte rufen Sie mich zurück."];
    else {
      zeilen = ["Hallo Neji Bau, ich habe eine Anfrage: " + name.leistung + "."];
      if (satz.flaeche) zeilen.push("Fläche: " + satz.flaeche + ".");
      var art = [satz.lagen, satz.daemmung, satz.spachtelstufe].filter(Boolean).join(", ");
      if (art) zeilen.push("Ausführung: " + art + ".");
      if (satz.wunschtermin) zeilen.push("Beginn: " + satz.wunschtermin + ".");
      if (daten.ort) zeilen.push("Ort: " + daten.ort + ".");
      if (k.weg === "rueckruf") zeilen.push("Bitte rufen Sie mich zurück.");
    }
    if (k.weg === "rueckruf") {
      if (satz.zeit) zeilen.push("Erreichbar: " + satz.zeit + ".");
      if (k.telefon) zeilen.push("Meine Nummer: " + k.telefon);
    }
    if (!nurRueckruf) zeilen.push("Fotos schicke ich gleich mit.");
    return zeilen.join("\n");
  };

  var fertig = function () {
    var text = nachricht(), k = daten.kontakt;
    var wa = document.getElementById("anfrageWa"), mail = document.getElementById("anfrageMail");
    var betreff = nurRueckruf ? "Rückrufwunsch über die Website" : "Anfrage über die Website: " + name.leistung;
    document.getElementById("anfrageText").textContent = text;
    wa.href = box.dataset.wa + "?text=" + encodeURIComponent(text);
    mail.href = box.dataset.mail + "?subject=" + encodeURIComponent(betreff) + "&body=" + encodeURIComponent(text.replace(/\n/g, "\r\n"));
    // Der gewählte Weg steht zuerst, auch für die Tastatur.
    if (k.weg === "email") mail.parentNode.insertBefore(mail, wa);
    else wa.parentNode.insertBefore(wa, mail);
    box.dispatchEvent(new CustomEvent("neji:anfrage", { bubbles: true, detail: JSON.parse(JSON.stringify(daten)) }));
  };

  var zeige = function (id, fokus) {
    var liste = offene(), ende = id === "ende", nr = ende ? liste.length : liste.indexOf(id) + 1;
    if (ende) fertig();
    schritte.forEach(function (s) { s.hidden = s.dataset.schrittId !== id; });
    $$(".klick-gruppe[data-fuer]").forEach(function (g) { g.hidden = !passt(g); });
    $("[data-zurueck]").hidden = verlauf.length < 2;
    $("[data-stand]").textContent = ende ? "Fertig" : "Schritt " + nr + " von " + liste.length;
    $("progress").max = liste.length;
    $("progress").value = nr;
    if (!fokus) return;
    document.getElementById("klick-" + id).focus({ preventScroll: true });
    var oben = box.getBoundingClientRect().top;
    if (oben < 60 || oben > innerHeight * 0.6) box.scrollIntoView({ block: "start" });
  };
  var weiter = function () {
    var liste = offene(), jetzt = verlauf[verlauf.length - 1];
    var id = liste[liste.indexOf(jetzt) + 1] || "ende";
    verlauf.push(id);
    zeige(id, true);
  };
  var rueckruf = function (fokus) {
    nurRueckruf = true;
    verlauf = ["leistung", "kontakt"];
    waehle($('[data-feld="weg"] [data-wert*="rueckruf"]'));
    zeige("kontakt", fokus);
  };

  var waehle = function (knopf) {
    var feld = knopf.closest("[data-feld]").dataset.feld, wert = JSON.parse(knopf.dataset.wert);
    knopf.closest("[data-feld]").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === knopf)); });
    if (feld === "weg" || feld === "zeit") daten.kontakt[feld] = wert;
    else daten[feld] = wert;
    name[feld] = knopf.textContent.trim();
    satz[feld] = knopf.dataset.satz || "";
    if (feld === "weg") $("[data-rueckruf-felder]").hidden = wert !== "rueckruf";
    if (feld === "leistung") {
      // Antworten, die zur neuen Leistung nicht gehören, verwerfen.
      $$(".klick-gruppe").forEach(function (g) {
        if (passt(g) && passt(g.closest(".klick-schritt"))) return;
        daten[g.dataset.feld] = null;
        satz[g.dataset.feld] = "";
        g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      });
    }
    return feld;
  };

  box.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-zurueck")) {
      verlauf.pop();
      if (verlauf.length === 1) nurRueckruf = false;
      zeige(verlauf[verlauf.length - 1], true);
    } else if (b.hasAttribute("data-rueckruf")) rueckruf(true);
    else if (b.hasAttribute("data-weiter")) weiter();
    else if (b.dataset.wert) {
      var feld = waehle(b);
      var mehr = ["lagen", "daemmung", "spachtelstufe", "zeit"].indexOf(feld) !== -1 || daten.kontakt.weg === "rueckruf" && feld === "weg";
      if (feld === "weg" && daten.kontakt.weg !== "rueckruf" && nurRueckruf) {
        // Doch kein Rückruf: normal von vorn fragen, der Weg ist schon gewählt.
        nurRueckruf = false;
        verlauf = ["leistung"];
        zeige("leistung", true);
      } else if (!mehr) weiter();
    }
  });
  ort.addEventListener("input", function () { daten.ort = ort.value.trim() || null; });
  telefon.addEventListener("input", function () { daten.kontakt.telefon = telefon.value.trim() || null; });
  [ort, telefon].forEach(function (f) {
    f.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); weiter(); } });
  });

  document.addEventListener("click", function (e) {
    if (e.target.closest('a[href$="#rueckruf"]')) setTimeout(rueckruf);
  });
  if (location.hash === "#rueckruf") rueckruf(false);
})();
