(function () {
  "use strict";

  // Feste Leiste auf dem Handy: geschlossen bleibt sie für diesen Besuch zu
  var leisteZu = document.querySelector(".mobile-bar-zu");
  if (leisteZu) {
    var zu = function () { document.documentElement.dataset.leiste = "zu"; };
    try { if (sessionStorage.getItem("leiste") === "zu") zu(); } catch (e) {}
    leisteZu.hidden = false;
    leisteZu.addEventListener("click", function () {
      zu();
      try { sessionStorage.setItem("leiste", "zu"); } catch (e) {}
    });
  }



  /* -------- Mobile nav toggle -------- */
  var toggle = document.getElementById("navToggle");
  var mobileNav = document.getElementById("mobileNav");
  if (toggle && mobileNav) {
    var closeMobileNav = function (restoreFocus) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Menü öffnen");
      mobileNav.hidden = true;
      if (restoreFocus) toggle.focus();
    };

    var openMobileNav = function () {
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Menü schließen");
      mobileNav.hidden = false;
      var firstLink = mobileNav.querySelector("a");
      if (firstLink) firstLink.focus();
    };

    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      if (open) closeMobileNav(false);
      else openMobileNav();
    });

    mobileNav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMobileNav(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        closeMobileNav(true);
      }
    });

    var desktopQuery = window.matchMedia("(min-width: 1001px)");
    var resetNavAtDesktop = function (e) {
      if (e.matches) closeMobileNav(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", resetNavAtDesktop);
    else desktopQuery.addListener(resetNavAtDesktop);
  }

  /* -------- Sticky header compacting -------- */
  var header = document.querySelector("[data-header]");
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 40) header.classList.add("is-compact");
      else header.classList.remove("is-compact");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* -------- Wandschichten (Startseite) -------- */
  var wandBtns = document.querySelectorAll("[data-wand-btn]");
  var wandItems = document.querySelectorAll("[data-wand-item]");
  if (wandBtns.length && wandItems.length) {
    document.documentElement.classList.add("js-wand");
    var setActiveLayer = function (activeIdx) {
      wandBtns.forEach(function (btn, idx) {
        btn.setAttribute("aria-pressed", idx === activeIdx ? "true" : "false");
      });
      wandItems.forEach(function (item, idx) {
        var active = idx === activeIdx;
        item.classList.toggle("is-active", active);
        if (active) item.removeAttribute("aria-hidden");
        else item.setAttribute("aria-hidden", "true");
      });
    };

    setActiveLayer(0);
    wandBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        setActiveLayer(idx);
      });
    });
  }

  /* -------- Anfrage-Baukasten -------- */
  var anfrageBox = document.querySelector("[data-anfrage]");
  if (anfrageBox) {
    var breiteInput = document.getElementById("anfrageBreite");
    var hoeheInput = document.getElementById("anfrageHoehe");
    var ortInput = document.getElementById("anfrageOrt");
    var textOut = document.getElementById("anfrageText");
    var waLink = document.getElementById("anfrageWa");
    var mailLink = document.getElementById("anfrageMail");
    var waBase = anfrageBox.getAttribute("data-wa-base") || "https://wa.me/4917623939474";
    var mailBase = anfrageBox.getAttribute("data-mail-base") || "mailto:info@neji-bau.de";

    var parseMeasure = function (raw) {
      if (!raw) return null;
      var normalized = String(raw).trim().replace(/\s*m$/i, "").replace(",", ".");
      if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
      var val = parseFloat(normalized);
      if (!isFinite(val) || val <= 0 || val > 1000) return null;
      return val;
    };

    var formatDe = function (val) {
      return val.toLocaleString("de-DE", { maximumFractionDigits: 2 });
    };

    var zeigeNachricht = function (msg, betreff, mailZusatz) {
      textOut.textContent = msg;
      waLink.href = waBase + "?text=" + encodeURIComponent(msg);
      mailLink.href = mailBase + "?subject=" + encodeURIComponent(betreff) +
        "&body=" + encodeURIComponent((msg + mailZusatz).replace(/\n/g, "\r\n"));
    };

    var updateAnfrage = function () {
      var checked = anfrageBox.querySelector('input[name="anfrage-was"]:checked');
      var was = checked ? checked.value : "Trennwand";
      var b = parseMeasure(breiteInput ? breiteInput.value : "");
      var h = parseMeasure(hoeheInput ? hoeheInput.value : "");
      var ort = ortInput ? ortInput.value.trim() : "";

      var art = anfrageBox.querySelector('input[name="anfrage-art"]:checked').value;
      anfrageBox.querySelectorAll("[data-nur]").forEach(function (teil) {
        teil.hidden = teil.getAttribute("data-nur") !== art;
      });

      var lines = ["Hallo Neji Bau, ich habe eine Anfrage: " + was + "."];
      if (art === "Rückruf") {
        var gewaehlt = function (name) { return anfrageBox.querySelector('input[name="' + name + '"]:checked').value; };
        var tel = document.getElementById("rueckrufTelefon").value.trim();
        zeigeNachricht([
          "Hallo Neji Bau, bitte rufen Sie mich zurück. Es geht um: " + was + ".",
          "Ich bin " + gewaehlt("rueckruf-tag") + " " + gewaehlt("rueckruf-zeit") + " erreichbar.",
          "Meine Nummer: " + tel
        ].slice(0, tel ? 3 : 2).join("\n"), "Rückrufwunsch über die Website", tel ? "" : "\nMeine Nummer: ");
        return;
      }
      if (b && h) {
        lines.push("Maße: ca. " + formatDe(b) + " × " + formatDe(h) + " m (rund " + formatDe(b * h) + " m²).");
      } else if (b) {
        lines.push("Breite: ca. " + formatDe(b) + " m.");
      } else if (h) {
        lines.push("Höhe/Tiefe: ca. " + formatDe(h) + " m.");
      }
      // Unklare Maße („ca. 4“, „450 cm“) nicht verwerfen, sondern wörtlich mitschicken.
      [["Breite", breiteInput, b], ["Höhe/Tiefe", hoeheInput, h]].forEach(function (m) {
        var roh = m[1] ? m[1].value.trim() : "";
        if (roh && !m[2]) lines.push(m[0] + ": " + roh);
      });
      if (ort) {
        lines.push("Ort: " + ort + ".");
      }
      lines.push("Fotos schicke ich gleich mit.");

      zeigeNachricht(lines.join("\n"), "Anfrage über die Website: " + was, "");
    };

    anfrageBox.addEventListener("input", updateAnfrage);
    anfrageBox.addEventListener("change", updateAnfrage);

    // Links auf #rueckruf wählen den Rückruf gleich aus.
    var pruefeSprung = function () {
      if (location.hash === "#rueckruf") anfrageBox.querySelector('input[value="Rückruf"]').checked = true;
      updateAnfrage();
    };
    window.addEventListener("hashchange", pruefeSprung);
    document.addEventListener("click", function (e) {
      if (e.target.closest('a[href$="#rueckruf"]')) setTimeout(pruefeSprung);
    });
    pruefeSprung();
  }

  /* -------- Fotos groß, zum Wischen -------- */
  var grossLinks = Array.from(document.querySelectorAll("a[data-gross]"));
  if (grossLinks.length && window.HTMLDialogElement) {
    var dialog = document.createElement("dialog");
    dialog.className = "gross";
    dialog.setAttribute("aria-label", "Fotos groß ansehen");
    dialog.innerHTML = '<div class="gross-bahn" tabindex="0" role="group" aria-label="Fotos, seitlich wischen"></div>' +
      '<div class="gross-leiste"><button type="button" data-schritt="-1">Zurück</button><span aria-live="polite"></span>' +
      '<button type="button" data-schritt="1">Weiter</button><button type="button" data-zu>Schließen</button></div>';
    var bahn = dialog.firstChild;
    var stand = dialog.querySelector("span");
    grossLinks.forEach(function (link) {
      var figur = document.createElement("figure");
      var text = document.createElement("figcaption");
      text.textContent = link.parentNode.querySelector("figcaption").textContent;
      figur.append(text);
      bahn.append(figur);
    });
    document.body.append(dialog);

    var aktuell = 0;
    var zeige = function (nr) {
      aktuell = Math.max(0, Math.min(grossLinks.length - 1, nr));
      [aktuell - 1, aktuell, aktuell + 1].forEach(function (n) {
        var figur = bahn.children[n];
        if (!figur || figur.querySelector("img")) return;
        var bild = new Image();
        bild.alt = grossLinks[n].querySelector("img").alt;
        bild.src = grossLinks[n].href;
        figur.prepend(bild);
      });
      stand.textContent = aktuell + 1 + " von " + grossLinks.length;
      var amRand = document.activeElement;
      dialog.querySelector('[data-schritt="-1"]').disabled = aktuell === 0;
      dialog.querySelector('[data-schritt="1"]').disabled = aktuell === grossLinks.length - 1;
      if (amRand && amRand.disabled) bahn.focus();
    };
    var springe = function (nr, sanft) {
      zeige(nr);
      var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bahn.scrollTo({ left: aktuell * bahn.clientWidth, behavior: sanft && !ruhig ? "smooth" : "instant" });
    };
    var warten;
    bahn.addEventListener("scroll", function () {
      clearTimeout(warten);
      warten = setTimeout(function () { if (dialog.open) zeige(Math.round(bahn.scrollLeft / bahn.clientWidth)); }, 80);
    }, { passive: true });
    grossLinks.forEach(function (link, nr) {
      link.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        dialog.showModal();
        springe(nr, false);
        bahn.focus();
      });
    });
    dialog.addEventListener("click", function (e) {
      var knopf = e.target.closest("button");
      if (!knopf) return;
      if (knopf.hasAttribute("data-zu")) dialog.close();
      else springe(aktuell + Number(knopf.getAttribute("data-schritt")), true);
    });
    dialog.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      springe(aktuell + (e.key === "ArrowRight" ? 1 : -1), true);
    });
    dialog.addEventListener("close", function () { grossLinks[aktuell].focus(); });
    window.addEventListener("resize", function () { if (dialog.open) springe(aktuell, false); });
  }

  /* -------- Vorher/Nachher zum Ziehen -------- */
  document.querySelectorAll("[data-vn]").forEach(function (vn) {
    var regler = document.createElement("input");
    regler.type = "range";
    regler.min = 0;
    regler.max = 100;
    regler.value = 50;
    regler.setAttribute("aria-label", "Anteil des Vorher-Bildes");
    var stelle = function () {
      vn.style.setProperty("--teil", regler.value + "%");
      regler.setAttribute("aria-valuetext", regler.value + " Prozent vorher");
    };
    regler.addEventListener("input", stelle);
    stelle();
    vn.append(regler);
    vn.classList.add("ist-regler");
  });
})();
