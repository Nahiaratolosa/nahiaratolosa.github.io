/* =========================================================
   Nahiara Tolosa — interacciones
   Sin dependencias. Mejora progresiva: el contenido existe sin JS.
   ========================================================= */
(function () {
  "use strict";

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function track(name, params) {
    if (typeof window.ntTrack === "function") window.ntTrack(name, params || {});
  }

  /* ---------- Header al hacer scroll ---------- */
  var header = $(".site-header");
  var ticking = false;

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    ticking = false;
  }

  if (header) {
    updateHeader();
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateHeader);
      }
    }, { passive: true });
  }

  /* ---------- Ojo que sigue al mouse ---------- */
  var eyeIris = $(".header-eye .eye-iris");
  var eyeSvg = eyeIris ? eyeIris.ownerSVGElement : null;

  if (eyeIris && eyeSvg && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    var eyeFrame = null;
    var eyePointer = { x: 0, y: 0 };

    function moveEye() {
      eyeFrame = null;
      var rect = eyeSvg.getBoundingClientRect();
      if (!rect.width) return;

      var dx = eyePointer.x - (rect.left + rect.width / 2);
      var dy = eyePointer.y - (rect.top + rect.height / 2);
      var distance = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 180);
      var angle = Math.atan2(dy, dx);
      var radius = 3.2 * distance;

      eyeIris.setAttribute(
        "transform",
        "translate(" + (Math.cos(angle) * radius).toFixed(2) + " " + (Math.sin(angle) * radius).toFixed(2) + ")"
      );
    }

    function resetEye() {
      eyeIris.removeAttribute("transform");
    }

    document.addEventListener("mousemove", function (event) {
      eyePointer.x = event.clientX;
      eyePointer.y = event.clientY;
      if (!eyeFrame) eyeFrame = window.requestAnimationFrame(moveEye);
    }, { passive: true });

    document.addEventListener("mouseleave", resetEye);
    window.addEventListener("blur", resetEye);
  }

  /* ---------- Menú móvil ---------- */
  var menu = $("#mobile-menu");
  var menuBtn = $(".menu-toggle");
  var menuLabel = $(".menu-toggle-label");
  var menuOpen = false;
  var closeTimer = null;

  function openMenu() {
    if (!menu || !menuBtn) return;
    window.clearTimeout(closeTimer);
    menu.hidden = false;
    menuOpen = true;
    menuBtn.setAttribute("aria-expanded", "true");
    if (menuLabel) menuLabel.textContent = "Cerrar";
    document.body.classList.add("menu-open");
    setPageInert(true);
    window.requestAnimationFrame(function () {
      menu.classList.add("is-open");
    });
    var first = menu.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  }

  function closeMenu(returnFocus) {
    if (!menu || !menuBtn) return;
    menuOpen = false;
    menu.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    if (menuLabel) menuLabel.textContent = "Menú";
    document.body.classList.remove("menu-open");
    setPageInert(false);
    closeTimer = window.setTimeout(function () {
      if (!menuOpen) menu.hidden = true;
    }, 280);
    if (returnFocus) menuBtn.focus({ preventScroll: true });
  }

  function setPageInert(state) {
    ["main", ".site-footer"].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) el.inert = state;
    });
  }

  if (menu && menuBtn) {
    menuBtn.addEventListener("click", function () {
      menuOpen ? closeMenu(true) : openMenu();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuOpen) {
        event.preventDefault();
        closeMenu(true);
      }
    });

    $$("a", menu).forEach(function (link) {
      link.addEventListener("click", function () {
        menuOpen = false;
        menu.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        if (menuLabel) menuLabel.textContent = "Menú";
        document.body.classList.remove("menu-open");
        setPageInert(false);
        window.setTimeout(function () { menu.hidden = true; }, 280);
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && menuOpen) closeMenu(false);
    });
  }

  /* ---------- Aparición de la obra ---------- */
  var works = $$(".work");

  if (!reduceMotion && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });

    works.forEach(function (work) { revealObserver.observe(work); });
  } else {
    works.forEach(function (work) { work.classList.add("in"); });
  }

  /* ---------- Filtros ---------- */
  var filterButtons = $$(".filter");
  var grid = $("#grid");
  var activeFilter = "todo";

  function applyFilter(id) {
    activeFilter = id;
    works.forEach(function (work) {
      var tags = (work.getAttribute("data-tags") || "").split(/\s+/);
      var show = id === "todo" || tags.indexOf(id) !== -1;
      work.hidden = !show;
      if (show) work.classList.add("in");
    });

    filterButtons.forEach(function (btn) {
      var on = btn.getAttribute("data-filter") === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    // las cabeceras de grupo solo tienen sentido en la vista completa
    $$(".group-head").forEach(function (head) {
      head.hidden = id !== "todo";
    });

    track("filtrar_obra", { filtro: id });

    if (grid) {
      grid.classList.remove("is-filtering");
      void grid.offsetWidth;
      grid.classList.add("is-filtering");
    }
    if (lightbox && !lightbox.hidden) closeLightbox();
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.getAttribute("data-filter") !== activeFilter) {
        applyFilter(btn.getAttribute("data-filter"));
      }
    });
  });

  /* ---------- Enlace activo según sección ---------- */
  var sections = ["obra", "sobre", "contacto"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var visibleSections = [];
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var at = visibleSections.indexOf(entry.target.id);
        if (entry.isIntersecting && at === -1) {
          visibleSections.push(entry.target.id);
        } else if (!entry.isIntersecting && at !== -1) {
          visibleSections.splice(at, 1);
        }
      });

      var currentId = sections
        .map(function (section) { return section.id; })
        .filter(function (id) { return visibleSections.indexOf(id) !== -1; })[0];

      $$(".site-nav a").forEach(function (link) {
        link.classList.toggle("is-current", Boolean(currentId) && link.getAttribute("href") === "#" + currentId);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    sections.forEach(function (section) { navObserver.observe(section); });
  }

  /* ---------- Lightbox ---------- */
  var lightbox = $("#lightbox");
  var lbImg = $("#lbImg");
  var lbHeading = $("#lbHeading");
  var lbMeta = $("#lbMeta");
  var lbNo = $("#lbNo");
  var lbTotal = $("#lbTotal");
  var lbDots = $("#lbDots");
  var lbPrev = $("#lbPrev");
  var lbNext = $("#lbNext");
  var lbClose = $("#lbClose");

  var list = [];
  var index = 0;
  var imgIndex = 0;
  var lastFocus = null;

  function totalCatalogue() {
    return works.length;
  }

  function visibleWorks() {
    return works.filter(function (work) { return !work.hidden; });
  }

  function imagesOf(work) {
    return (work.getAttribute("data-images") || "").split("|").filter(Boolean);
  }

  function setImage() {
    var work = list[index];
    if (!work) return;
    var images = imagesOf(work);
    if (!images.length) return;
    if (imgIndex >= images.length) imgIndex = 0;

    lbImg.src = images[imgIndex];
    lbImg.alt = (work.getAttribute("data-title") || "") + ". " + (work.getAttribute("data-meta") || "");

    var title = work.getAttribute("data-title") || "";
    lbHeading.textContent = title;
    lbMeta.textContent = work.getAttribute("data-meta") || "";
    lbNo.textContent = work.getAttribute("data-no") || "";
    lbTotal.textContent = totalCatalogue();

    // indicadores (dípticos)
    lbDots.innerHTML = "";
    if (images.length > 1) {
      lbDots.hidden = false;
      images.forEach(function (_, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "lb-dot" + (i === imgIndex ? " is-active" : "");
        dot.setAttribute("aria-label", "Ver imagen " + (i + 1) + " de " + images.length);
        dot.setAttribute("aria-pressed", i === imgIndex ? "true" : "false");
        dot.addEventListener("click", function () {
          imgIndex = i;
          setImage();
        });
        lbDots.appendChild(dot);
      });
    } else {
      lbDots.hidden = true;
    }
  }

  function openLightbox(work) {
    if (!lightbox) return;
    list = visibleWorks();
    index = list.indexOf(work);
    if (index < 0) index = 0;
    imgIndex = 0;
    lastFocus = document.activeElement;
    setImage();
    lightbox.hidden = false;
    document.body.classList.add("lb-open");
    track("ver_obra", {
      obra: work.getAttribute("data-title") || "",
      grupo: work.getAttribute("data-group") || ""
    });
    lbClose.focus({ preventScroll: true });
    preloadNeighbours();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("lb-open");
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  function navigate(direction) {
    if (!list.length) return;
    index = (index + direction + list.length) % list.length;
    imgIndex = 0;
    setImage();
    preloadNeighbours();
  }

  function preloadNeighbours() {
    [list[index - 1], list[index + 1]].forEach(function (work) {
      if (!work) return;
      var images = imagesOf(work);
      if (images[0]) {
        var pre = new Image();
        pre.src = images[0];
      }
    });
  }

  $$(".work-open").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var work = btn.closest(".work");
      if (work) openLightbox(work);
    });
  });

  if (lightbox) {
    if (lbPrev) lbPrev.addEventListener("click", function () { navigate(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { navigate(1); });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox || event.target.classList.contains("lb-stage")) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (lightbox.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigate(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        navigate(1);
      } else if (event.key === "Tab") {
        var focusables = $$("button", lightbox).filter(function (el) { return !el.disabled; });
        if (!focusables.length) return;
        var firstEl = focusables[0];
        var lastEl = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === firstEl) {
          event.preventDefault();
          lastEl.focus();
        } else if (!event.shiftKey && document.activeElement === lastEl) {
          event.preventDefault();
          firstEl.focus();
        }
      }
    });

    // gestos táctiles
    var touchX = null;
    var stage = $(".lb-stage", lightbox);
    if (stage) {
      stage.addEventListener("touchstart", function (event) {
        if (event.touches.length !== 1) return;
        touchX = event.touches[0].clientX;
      }, { passive: true });

      stage.addEventListener("touchend", function (event) {
        if (touchX === null) return;
        var endX = event.changedTouches[0].clientX;
        var delta = endX - touchX;
        touchX = null;
        if (Math.abs(delta) > 50) navigate(delta > 0 ? -1 : 1);
      }, { passive: true });
    }
  }

  /* ---------- Carrusel de escultura ---------- */
  $$(".carousel-toggle").forEach(function (btn) {
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      var carousel = btn.closest(".work-img");
      if (!carousel) return;
      var paused = carousel.classList.toggle("is-paused");
      btn.textContent = paused ? "Reanudar" : "Pausar";
      btn.setAttribute("aria-pressed", paused ? "true" : "false");
      btn.setAttribute("aria-label", paused ? "Reanudar carrusel" : "Pausar carrusel");
    });
  });

  /* ---------- Contacto ---------- */
  var contactEmail = $(".contacto-mail");
  if (contactEmail) {
    contactEmail.addEventListener("click", function () {
      track("contacto", { metodo: "email" });
    });
  }

  /* ---------- Año del pie ---------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
