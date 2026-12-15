(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

    var updateAnfrage = function () {
      var checked = anfrageBox.querySelector('input[name="anfrage-was"]:checked');
      var was = checked ? checked.value : "Trennwand";
      var b = parseMeasure(breiteInput ? breiteInput.value : "");
      var h = parseMeasure(hoeheInput ? hoeheInput.value : "");
      var ort = ortInput ? ortInput.value.trim() : "";

      var lines = ["Hallo Neji Bau, ich habe eine Anfrage: " + was + "."];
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

      var msg = lines.join("\n");
      if (textOut) textOut.textContent = msg;
      if (waLink) waLink.href = waBase + "?text=" + encodeURIComponent(msg);
      if (mailLink) {
        var subject = encodeURIComponent("Anfrage über die Website: " + was);
        var body = encodeURIComponent(msg.replace(/\n/g, "\r\n"));
        mailLink.href = mailBase + "?subject=" + subject + "&body=" + body;
      }
    };

    anfrageBox.addEventListener("input", updateAnfrage);
    anfrageBox.addEventListener("change", updateAnfrage);
    updateAnfrage();
  }

  /* -------- Rückruf-Baukasten -------- */
  var rueckrufBox = document.querySelector("[data-rueckruf]");
  if (rueckrufBox) {
    var telInput = document.getElementById("rueckrufTelefon");
    var rueckrufText = document.getElementById("rueckrufText");
    var rueckrufWa = document.getElementById("rueckrufWa");
    var rueckrufMail = document.getElementById("rueckrufMail");
    var rWaBase = rueckrufBox.getAttribute("data-wa-base") || "https://wa.me/4917623939474";
    var rMailBase = rueckrufBox.getAttribute("data-mail-base") || "mailto:info@neji-bau.de";

    var updateRueckruf = function () {
      var checkedTag = rueckrufBox.querySelector('input[name="rueckruf-tag"]:checked');
      var checkedZeit = rueckrufBox.querySelector('input[name="rueckruf-zeit"]:checked');
      var tag = checkedTag ? checkedTag.value : "morgen";
      var zeit = checkedZeit ? checkedZeit.value : "nachmittags";
      var tel = telInput ? telInput.value.trim() : "";

      var msg = "Hallo, bitte rufen Sie mich zurück. Ich bin " + tag + " " + zeit + " erreichbar.";
      if (tel) {
        msg += "\nMeine Nummer: " + tel;
      }

      if (rueckrufText) rueckrufText.textContent = msg;
      if (rueckrufWa) rueckrufWa.href = rWaBase + "?text=" + encodeURIComponent(msg);
      if (rueckrufMail) {
        var subject = encodeURIComponent("Rückrufwunsch über die Website");
        var body = encodeURIComponent((tel ? msg : msg + "\nMeine Nummer: ").replace(/\n/g, "\r\n"));
        rueckrufMail.href = rMailBase + "?subject=" + subject + "&body=" + body;
      }
    };

    rueckrufBox.addEventListener("input", updateRueckruf);
    rueckrufBox.addEventListener("change", updateRueckruf);
    updateRueckruf();
  }

  /* -------- Scroll reveal (Unterseiten) -------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      document.documentElement.classList.add("js-reveal");
      var reveal = function (el) {
        var delay = el.getAttribute("data-reveal-delay");
        if (delay) el.style.transitionDelay = delay + "ms";
        el.classList.add("is-in");
      };
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              reveal(entry.target);
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      revealEls.forEach(function (el) { io.observe(el); });

      window.setTimeout(function () {
        revealEls.forEach(function (el) {
          if (!el.classList.contains("is-in")) {
            el.style.transitionDelay = "0ms";
            el.classList.add("is-in");
          }
        });
      }, 2500);
    }
  }
})();
