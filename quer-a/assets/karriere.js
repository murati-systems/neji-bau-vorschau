(function () {
  "use strict";

  var box = document.querySelector("[data-karriere]");
  if (!box) return;

  var antworten = {
    taetigkeit: "",
    erfahrung: "",
    start: "",
    name: "",
  };

  var statisch = box.querySelector("[data-karriere-statisch]");
  var wizard = box.querySelector("[data-karriere-wizard]");
  var ergebnis = box.querySelector("[data-karriere-ergebnis]");
  var ergebnisKopf = box.querySelector("[data-karriere-ergebnis-kopf]");
  var nameWrap = box.querySelector("[data-karriere-name-wrap]");
  var zurueckErgebnis = box.querySelector("[data-karriere-zurueck-ergebnis]");
  var fortschrittText = box.querySelector("[data-karriere-fortschritt-text]");
  var balkenTeile = box.querySelectorAll("[data-karriere-balken-teil]");
  var ansage = box.querySelector("[data-karriere-ansage]");
  var schritte = Array.prototype.slice.call(box.querySelectorAll("[data-karriere-schritt]"));
  var optionen = Array.prototype.slice.call(box.querySelectorAll("[data-karriere-feld]"));
  var zurueckBtns = Array.prototype.slice.call(box.querySelectorAll("[data-karriere-zurueck]"));
  var neuBtn = box.querySelector("[data-karriere-neu]");

  var nameInput = document.getElementById("karriereName");
  var textOut = document.getElementById("karriereText");
  var waLink = document.getElementById("karriereWa");
  var mailLink = document.getElementById("karriereMail");

  var waBase = box.getAttribute("data-wa-base") || "https://wa.me/4917623939474";
  var mailBase = box.getAttribute("data-mail-base") || "mailto:info@neji-bau.de";

  var schrittTitel = [
    "Schritt 1 von 3: Was können Sie?",
    "Schritt 2 von 3: Wie viel Erfahrung?",
    "Schritt 3 von 3: Wann können Sie anfangen?",
    "Zusammenfassung bereit. Sie können Ihre Nachricht jetzt per WhatsApp oder E-Mail senden.",
  ];

  var aktuellerSchritt = 1;

  var baueNachricht = function () {
    var zeilen = ["Hallo Neji Bau, ich möchte mich vorstellen."];
    if (antworten.taetigkeit) zeilen.push("Bereich: " + antworten.taetigkeit);
    if (antworten.erfahrung) zeilen.push("Erfahrung: " + antworten.erfahrung);
    if (antworten.start) zeilen.push("Start: " + antworten.start);
    if (antworten.name) zeilen.push("Name: " + antworten.name);
    return zeilen.join("\n");
  };

  var aktualisiereLinks = function () {
    var msg = baueNachricht();
    var betreff = antworten.taetigkeit
      ? "Bewerbung über die Website: " + antworten.taetigkeit
      : "Bewerbung über die Website";
    if (textOut) textOut.textContent = msg;
    if (waLink) waLink.href = waBase + "?text=" + encodeURIComponent(msg);
    if (mailLink) {
      mailLink.href = mailBase +
        "?subject=" + encodeURIComponent(betreff) +
        "&body=" + encodeURIComponent(msg.replace(/\n/g, "\r\n"));
    }
  };

  var aktualisiereAuswahl = function () {
    optionen.forEach(function (btn) {
      var feld = btn.getAttribute("data-karriere-feld");
      var wert = btn.getAttribute("data-karriere-wert");
      var aktiv = antworten[feld] === wert;
      btn.setAttribute("aria-pressed", aktiv ? "true" : "false");
    });
  };

  var zeigeSchritt = function (nr, mitFokus) {
    aktuellerSchritt = Math.max(1, Math.min(4, nr));

    schritte.forEach(function (panel) {
      var panelNr = Number(panel.getAttribute("data-karriere-schritt"));
      panel.hidden = panelNr !== aktuellerSchritt;
    });

    if (ergebnis) ergebnis.hidden = aktuellerSchritt !== 4;

    if (fortschrittText) {
      fortschrittText.textContent = aktuellerSchritt <= 3
        ? "Schritt " + aktuellerSchritt + " von 3"
        : "Fertig: Ihre Nachricht";
    }

    balkenTeile.forEach(function (teil, idx) {
      var aktiv = aktuellerSchritt === 4 ? true : idx < aktuellerSchritt;
      teil.classList.toggle("ist-aktiv", aktiv);
    });

    if (aktuellerSchritt === 4) aktualisiereLinks();

    if (mitFokus) {
      if (ansage) ansage.textContent = schrittTitel[aktuellerSchritt - 1] || "";
      var zielPanel = aktuellerSchritt <= 3
        ? box.querySelector('[data-karriere-schritt="' + aktuellerSchritt + '"]')
        : ergebnis;
      var zielUeberschrift = zielPanel ? zielPanel.querySelector("h3") : null;
      if (zielUeberschrift) zielUeberschrift.focus();
    }
  };

  optionen.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var feld = btn.getAttribute("data-karriere-feld");
      var wert = btn.getAttribute("data-karriere-wert");
      antworten[feld] = wert;
      aktualisiereAuswahl();
      zeigeSchritt(aktuellerSchritt + 1, true);
    });
  });

  zurueckBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      zeigeSchritt(aktuellerSchritt - 1, true);
    });
  });

  if (neuBtn) {
    neuBtn.addEventListener("click", function () {
      zeigeSchritt(1, true);
    });
  }

  if (nameInput) {
    nameInput.addEventListener("input", function () {
      antworten.name = nameInput.value.trim();
      aktualisiereLinks();
    });
  }

  if (statisch) statisch.hidden = true;
  if (wizard) wizard.hidden = false;
  if (ergebnisKopf) ergebnisKopf.hidden = false;
  if (nameWrap) nameWrap.hidden = false;
  if (zurueckErgebnis) zurueckErgebnis.hidden = false;

  aktualisiereAuswahl();
  zeigeSchritt(1, false);
})();
