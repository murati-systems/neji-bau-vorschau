// Ab welchem Fortschritt ein Schritt gilt und wohin ein Tipp auf ihn führt
const SCHRITT_SCHWELLEN = [0.0, 0.06, 0.29, 0.51, 0.73];
const SCHRITT_ZIELE = [0.0, 0.25, 0.48, 0.69, 0.95];

// Teilebenen: Ständerwerk + 4 Dämmungs-Gefache + 3 Platten + Spachtelung + Fertig
const TEIL_EBENEN = [
  {
    src: "layer-1-staenderwerk",
    mode: "base",
    imgClip: "none",
    start: 0.0,
    end: 0.0,
  },
  // Dämmung feldweise nacheinander (Felder 2..5)
  {
    src: "layer-2-daemmung",
    mode: "fly",
    imgClip: "inset(0 50.6% 0 33.4%)",
    start: 0.06,
    end: 0.11,
    x0: 145,
    y0: -12,
    z0: 140,
    z1: 8,
    ry0: -5.0,
  },
  {
    src: "layer-2-daemmung",
    mode: "fly",
    imgClip: "inset(0 35.4% 0 49.4%)",
    start: 0.10,
    end: 0.155,
    x0: 150,
    y0: -12,
    z0: 150,
    z1: 10,
    ry0: -5.0,
  },
  {
    src: "layer-2-daemmung",
    mode: "fly",
    imgClip: "inset(0 21.9% 0 64.6%)",
    start: 0.145,
    end: 0.20,
    x0: 155,
    y0: -12,
    z0: 155,
    z1: 12,
    ry0: -5.0,
  },
  {
    src: "layer-2-daemmung",
    mode: "fly",
    imgClip: "inset(0 0% 0 78.1%)",
    start: 0.19,
    end: 0.245,
    x0: 160,
    y0: -12,
    z0: 160,
    z1: 14,
    ry0: -5.0,
  },
  // Platten einzeln nacheinander: 1. Lage innen, 2. Lage links (versetzt), 2. Lage rechts
  {
    src: "layer-3a-platte-innen",
    mode: "fly",
    imgClip: "none",
    start: 0.29,
    end: 0.355,
    x0: 165,
    y0: -10,
    z0: 165,
    z1: 20,
    ry0: -5.5,
  },
  {
    src: "layer-3b-platte-aussen",
    mode: "fly",
    imgClip: "inset(0 35.30% 0 0)",
    start: 0.35,
    end: 0.415,
    x0: 170,
    y0: -10,
    z0: 175,
    z1: 28,
    ry0: -6.0,
  },
  {
    src: "layer-3b-platte-aussen",
    mode: "fly",
    imgClip: "inset(0 0 0 64.70%)",
    start: 0.41,
    end: 0.475,
    x0: 175,
    y0: -10,
    z0: 180,
    z1: 30,
    ry0: -6.0,
  },
  // Spachtelung wie mit der Kelle von oben nach unten aufgezogen (Maske)
  {
    src: "layer-4-spachtelung",
    mode: "wipeDown",
    imgClip: "none",
    start: 0.51,
    end: 0.68,
    z1: 36,
  },
  // Fertige Fläche zieht sich von rechts nach links darüber
  {
    src: "layer-5-fertig",
    mode: "wipeLeft",
    imgClip: "none",
    start: 0.69,
    end: 0.89,
    z1: 42,
  },
];

function clamp01(val) {
  return val < 0 ? 0 : val > 1 ? 1 : val;
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function segmentProgress(p, start, end) {
  if (end <= start) return 1;
  return clamp01((p - start) / (end - start));
}

function initWandszene() {
  // Die Klasse setzt index.njk nur, wenn Bewegung erwünscht ist
  if (!document.documentElement.classList.contains("wand-js")) return;

  const szene = document.querySelector(".wand-szene");
  const buehne = document.querySelector("[data-wand-stage]");
  const stapel = buehne?.querySelector(".wand-stapel");
  const ebenenWrap = buehne?.querySelector(".wand-ebenen");
  const schrittItems = Array.from(document.querySelectorAll(".wand-schritt"));
  const segmentButtons = Array.from(document.querySelectorAll(".wand-segment"));

  if (!szene || !buehne || !stapel || !ebenenWrap) {
    return;
  }

  const bilder = JSON.parse(buehne.dataset.wandStage);
  const ebenen = [];
  let ebenenGeladen = false;
  let laedtGerade = false;
  let istSichtbar = false;
  let rafId = 0;
  let aktiverSchritt = -1;
  let letzterFortschritt = -1;
  let ziel = 0; // wohin die Wand will, 0 bis 1
  let stand = 0; // was gerade gezeichnet ist
  let vonHand = false; // nach einem Tipp steuert das Scrollen nicht mehr mit
  let letztesSeitenrad = -Infinity;
  const letzteWerte = new Array(TEIL_EBENEN.length).fill(-1);

  function setzeAktivenSchritt(index) {
    if (index === aktiverSchritt) return;
    aktiverSchritt = index;

    schrittItems.forEach((item, i) => {
      item.classList.toggle("wand-is-aktiv", i === index);
    });

    segmentButtons.forEach((btn, i) => {
      const aktiv = i === index;
      btn.classList.toggle("wand-is-aktiv", aktiv);
      btn.classList.toggle("wand-is-fertig", i < index);
      if (aktiv) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
  }

  function ermittleSchritt(p) {
    for (let i = SCHRITT_SCHWELLEN.length - 1; i >= 0; i -= 1) {
      if (p >= SCHRITT_SCHWELLEN[i]) return i;
    }
    return 0;
  }

  function aktualisiereTeilEbene(index, rawP) {
    const entry = ebenen[index];
    if (!entry) return;
    const prev = letzteWerte[index];
    if (Math.abs(rawP - prev) < 0.0005) return;
    letzteWerte[index] = rawP;

    const { el, img, cfg } = entry;

    if (cfg.mode === "base") {
      el.style.visibility = "visible";
      el.style.opacity = "1";
      el.style.transform = "translate3d(0, 0, 0)";
      el.style.filter = "none";
      return;
    }

    if (rawP <= 0.001) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      el.style.filter = "none";
      if (cfg.mode === "fly") {
        el.style.transform = `translate3d(${cfg.x0}px, ${cfg.y0}px, ${cfg.z0}px) rotateY(${cfg.ry0}deg)`;
      } else {
        el.style.transform = `translate3d(0, 0, ${cfg.z1}px)`;
      }
      return;
    }

    // Immer vollständig deckend beim Einfahren — keine Geisterbilder
    el.style.visibility = "visible";
    el.style.opacity = "1";

    if (cfg.mode === "fly") {
      const e = easeOutCubic(rawP);
      const x = cfg.x0 * (1 - e);
      const y = cfg.y0 * (1 - e);
      const z = cfg.z0 + (cfg.z1 - cfg.z0) * e;
      const ry = cfg.ry0 * (1 - e);

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`;

      // Konstanter Schatten im Flug verhindert teures Neu-Rastern pro Frame
      const wantShadow = e < 0.98;
      if (wantShadow !== entry.hasShadow) {
        entry.hasShadow = wantShadow;
        el.style.filter = wantShadow ? "drop-shadow(0 10px 14px rgba(31, 36, 33, 0.18))" : "none";
      }
      return;
    }

    if (cfg.mode === "wipeDown") {
      const e = easeInOutQuad(rawP);
      el.style.transform = `translate3d(0, 0, ${cfg.z1}px)`;
      el.style.filter = "none";
      // Spachtelmasse sitzt zwischen 14% und 86% der Bildhöhe
      const botInset = (86 - e * 72).toFixed(2);
      img.style.clipPath = e >= 0.995 ? "none" : `inset(0 0 ${botInset}% 0)`;
      return;
    }

    if (cfg.mode === "wipeLeft") {
      const e = easeInOutQuad(rawP);
      el.style.transform = `translate3d(0, 0, ${cfg.z1}px)`;
      el.style.filter = "none";
      // Fertige Fläche zieht von rechts (91.5%) nach links (66%) darüber
      const leftInset = (91.5 - e * 25.5).toFixed(2);
      img.style.clipPath = e >= 0.995 ? "none" : `inset(0 0 0 ${leftInset}%)`;
    }
  }

  // Mit Maus läuft der Aufbau nur über das Rad auf der Box, sonst mit dem Weg der Box durchs Bild
  const mitMaus = window.matchMedia("(hover: hover) and (pointer: fine)");
  const kopf = document.getElementById("siteHeader");

  function kopfHoehe() {
    return kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) : 0;
  }

  function zielAusLage() {
    const r = buehne.getBoundingClientRect();
    const anfang = window.innerHeight - r.height * 0.9; // Bild fast ganz da, der Satz darunter kommt ins Bild
    const ende = kopfHoehe() - r.height * 0.5;
    return clamp01((anfang - r.top) / Math.max(1, anfang - ende));
  }

  function berechneUndZeichne() {
    rafId = 0;
    if (!mitMaus.matches && !vonHand) ziel = zielAusLage();
    stand = Math.abs(ziel - stand) < 0.002 ? ziel : stand + (ziel - stand) * 0.16;
    if (stand !== ziel) planeZeichnen();
    const p = stand;

    if (Math.abs(p - letzterFortschritt) >= 0.0005 || aktiverSchritt === -1) {
      letzterFortschritt = p;
      setzeAktivenSchritt(ermittleSchritt(p));

      // Ganz leichte Drehung der gesamten Wand über den Scrollverlauf
      const tiltY = (-2.6 + p * 3.2).toFixed(2);
      const tiltX = (0.8 - p * 0.8).toFixed(2);
      stapel.style.transform = `rotateY(${tiltY}deg) rotateX(${tiltX}deg)`;

      if (ebenenGeladen) {
        for (let i = 0; i < TEIL_EBENEN.length; i += 1) {
          const cfg = TEIL_EBENEN[i];
          const rawP = cfg.mode === "base" ? 1 : segmentProgress(p, cfg.start, cfg.end);
          aktualisiereTeilEbene(i, rawP);
        }
      }
    }
  }

  function planeZeichnen() {
    if (!istSichtbar || rafId) return;
    rafId = window.requestAnimationFrame(berechneUndZeichne);
  }

  function ladeEbenen() {
    if (ebenenGeladen || laedtGerade) return;
    laedtGerade = true;

    const fragment = document.createDocumentFragment();
    const decodeMap = new Map();

    TEIL_EBENEN.forEach((cfg) => {
      const layerEl = document.createElement("div");
      layerEl.className = "wand-ebene";

      const img = document.createElement("img");
      img.className = "wand-ebene-bild";
      img.src = bilder[cfg.src];
      img.width = 864;
      img.height = 1152;
      img.alt = "";
      img.decoding = "async";
      if (cfg.imgClip && cfg.imgClip !== "none") {
        img.style.clipPath = cfg.imgClip;
      }

      layerEl.appendChild(img);
      fragment.appendChild(layerEl);
      ebenen.push({ el: layerEl, img, cfg, hasShadow: false });

      if (!decodeMap.has(cfg.src)) {
        const dp = img.decode
          ? img.decode().catch(() => undefined)
          : new Promise((resolve) => {
              if (img.complete) resolve();
              else {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
              }
            });
        decodeMap.set(cfg.src, dp);
      }
    });

    ebenenWrap.appendChild(fragment);

    Promise.all(decodeMap.values()).then(() => {
      ebenenGeladen = true;
      laedtGerade = false;
      buehne.classList.add("wand-is-bereit");
      letzterFortschritt = -1;
      letzteWerte.fill(-1);
      berechneUndZeichne();
    });
  }

  // Lazy-Load kurz bevor die Wandszene sichtbar wird
  if ("IntersectionObserver" in window) {
    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            ladeEbenen();
            preloadObserver.disconnect();
            break;
          }
        }
      },
      { rootMargin: "100% 0px" }
    );
    preloadObserver.observe(szene);

    const visibleObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          istSichtbar = entry.isIntersecting;
          if (istSichtbar) planeZeichnen();
          else vonHand = false;
        }
      },
      { threshold: 0 }
    );
    visibleObserver.observe(szene);
  } else {
    istSichtbar = true;
    ladeEbenen();
  }

  window.addEventListener("scroll", planeZeichnen, { passive: true });
  window.addEventListener("resize", planeZeichnen, { passive: true });

  // Das Rad blättert nur, wenn die Box ganz zu sehen ist und die Bewegung auf ihr beginnt.
  // Am Anfang und am Ende, beim Zoomen und beim Durchscrollen gehört es der Seite.
  window.addEventListener("wheel", (e) => {
    if (!e.defaultPrevented) letztesSeitenrad = e.timeStamp;
  }, { passive: true });

  buehne.addEventListener("wheel", (e) => {
    if (!mitMaus.matches || !ebenenGeladen || !e.cancelable || e.ctrlKey || e.shiftKey || !e.deltaY) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.timeStamp - letztesSeitenrad < 200) return;
    const r = buehne.getBoundingClientRect();
    if (r.top < kopfHoehe() - 1 || r.bottom > window.innerHeight + 1) return;
    if (e.deltaY > 0 ? ziel >= 1 : ziel <= 0) return;
    e.preventDefault();
    const pixel = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    ziel = clamp01(ziel + Math.max(-120, Math.min(120, pixel)) / 900);
    planeZeichnen();
  }, { passive: false });

  // Tastatur, Klick und Tipp auf der fünfteiligen Linie
  function springeZuSchritt(index) {
    vonHand = true;
    ziel = SCHRITT_ZIELE[index];
    planeZeichnen();
  }

  segmentButtons.forEach((btn, index) => {
    btn.addEventListener("click", () => {
      springeZuSchritt(index);
    });
  });

  setzeAktivenSchritt(0);
}

initWandszene();
