(function () {
  "use strict";

  // Titelbild: erst aufziehen, wenn die fertige Wand geladen ist
  var fertig = document.querySelector(".held-fertig img");
  if (fertig) {
    var aufziehen = function () { fertig.parentNode.classList.add("ist-da"); };
    if (fertig.complete && fertig.naturalWidth) aufziehen();
    else fertig.addEventListener("load", aufziehen);
  }

  // Über dem Anfrageformular würde die Leiste Antworten verdecken
  var anfrageTeil = document.getElementById("anfrage");
  if (anfrageTeil && window.IntersectionObserver) {
    new IntersectionObserver(function (e) {
      document.getElementById("leiste").classList.toggle("ist-weg", e[0].isIntersecting);
    }, { rootMargin: "0px 0px -35% 0px" }).observe(anfrageTeil);
  }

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
