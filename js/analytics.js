/* =========================================================
   Google Analytics 4
   1) Reemplazar GA_MEASUREMENT_ID por el ID del flujo web (G-XXXXXXXXXX).
   2) Publicar. El aviso de cookies aparece solo cuando hay un ID válido.
   ========================================================= */
(function () {
  "use strict";

  // Administrar > Flujos de datos > tu flujo web > ID de medición
  var GA_MEASUREMENT_ID = "G-NK6YJT5G90";

  var CONSENT_KEY = "nt-ga-consent";
  var REQUIRE_CONSENT = true;

  var configured =
    /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) &&
    GA_MEASUREMENT_ID.indexOf("XXXX") === -1;
  var loaded = false;

  // Eventos propios (se ignoran si GA no está cargado o no hay consentimiento)
  window.ntTrack = function (name, params) {
    if (!loaded || typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  };

  if (!configured) return;

  function getConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function setConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) {}
  }

  function loadGA() {
    if (loaded) return;
    loaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());

    var script = document.createElement("script");
    script.async = true;
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);

    window.gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      send_page_view: true
    });
  }

  function clearGaCookies() {
    document.cookie.split(";").forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (name.indexOf("_ga") !== 0) return;
      document.cookie = name + "=; Max-Age=0; path=/";
      document.cookie = name + "=; Max-Age=0; path=/; domain=." + location.hostname;
    });
  }

  function removeBanner() {
    var current = document.querySelector(".cookie-banner");
    if (current) current.remove();
  }

  function showBanner() {
    removeBanner();

    var banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Consentimiento de cookies");
    banner.innerHTML =
      '<p>Usamos Google Analytics para entender cómo se visita el sitio. Podés aceptar o rechazar; el sitio funciona igual.</p>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="cookie-accept">Aceptar</button>' +
        '<button type="button" class="cookie-reject">Rechazar</button>' +
      '</div>';
    document.body.appendChild(banner);

    banner.querySelector(".cookie-accept").addEventListener("click", function () {
      setConsent("granted");
      removeBanner();
      loadGA();
    });

    banner.querySelector(".cookie-reject").addEventListener("click", function () {
      var wasLoaded = loaded;
      setConsent("denied");
      removeBanner();
      clearGaCookies();
      if (wasLoaded) window.location.reload();
    });
  }

  function initFooterLink() {
    var button = document.querySelector(".cookie-settings");
    if (!button) return;
    button.hidden = false;
    button.addEventListener("click", showBanner);
  }

  var saved = getConsent();
  if (saved === "granted") {
    loadGA();
  } else if (saved === "denied") {
    // sin consentimiento: no se carga nada
  } else if (REQUIRE_CONSENT) {
    showBanner();
  } else {
    loadGA();
  }

  initFooterLink();
})();
