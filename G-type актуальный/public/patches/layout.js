(function () {
  var STYLE_ID = "gtype-layout-patch";
  var MOBILE_ID = "gtype-mobile-sheets";
  var CARD_IDS = ["flow-card", "imp-card", "draw-card", "paper-card"];

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      "#createcards{grid-template-columns:repeat(2,minmax(0,1fr))!important}" +
      "@media (max-width:720px){#createcards{grid-template-columns:minmax(0,1fr)!important}}" +
      "#createcards #flow-card,#createcards #imp-card,#createcards #draw-card,#createcards #paper-card{" +
      "grid-column:auto!important}" +
      "#createcards #flow-card{order:1!important}" +
      "#createcards #imp-card{order:2!important}" +
      "#createcards #draw-card{order:3!important}" +
      "#createcards #paper-card{order:4!important}" +
      "#view-paper .pp-head{justify-content:flex-start!important}" +
      "@media (min-width:1400px){" +
      "#view-paper .pp-wrap{max-width:none!important;width:100%!important}}";
    document.head.appendChild(st);
  }

  function ensureMobileSheets() {
    if (document.getElementById(MOBILE_ID)) return;
    var st = document.createElement("style");
    st.id = MOBILE_ID;
    st.textContent =
      "@media (max-width:719px){" +
      "#view-edit:has(#pcard.dw[data-open=\"1\"])::before{" +
      "content:\"\";position:fixed;left:0;right:0;top:0;" +
      "bottom:calc(92px + env(safe-area-inset-bottom,0px));" +
      "background:var(--bg);opacity:.94;z-index:35;pointer-events:none}" +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) .specwrap," +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) .stage{" +
      "position:relative;z-index:1;isolation:isolate}" +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) #specbox," +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) #stagebox," +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) #stage{" +
      "z-index:1!important}" +
      "#pcard.dw[data-open=\"1\"]{" +
      "z-index:45;transform:translateZ(0);" +
      "max-height:min(70vh,calc(100dvh - 92px - env(safe-area-inset-bottom,0px) - 12px))}" +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) .specwrap canvas," +
      "#view-edit:has(#pcard.dw[data-open=\"1\"]) #stage canvas{" +
      "will-change:auto}" +
      "body.px-on #view-edit .stage>.nrow{top:auto;bottom:calc(54px + var(--s2));left:var(--s2);right:var(--s2)}" +
      "body.px-on #view-edit #ninfo{max-width:100%}}";
    document.head.appendChild(st);
  }

  function markWelcomeSeen() {
    try {
      if (typeof hintMark === "function") {
        hintMark("tour:welcome");
        hintMark("tour:welcome:done");
      }
    } catch (e) {}
  }

  function patchTourBlocked() {
    if (!window.TOUR || window.TOUR.__gtypeMobileSheets) return;
    window.TOUR.__gtypeMobileSheets = true;
    var orig = TOUR.blocked;
    if (typeof orig !== "function") return;
    TOUR.blocked = function () {
      var onb = document.getElementById("onb");
      if (onb && !onb.hidden) return true;
      return orig();
    };
  }

  function wireOnbTour() {
    document.addEventListener("gtype:onb-close", markWelcomeSeen, true);
    var onb = document.getElementById("onb");
    if (!onb) return;
    new MutationObserver(function () {
      if (!onb.hidden) markWelcomeSeen();
    }).observe(onb, { attributes: true, attributeFilter: ["hidden"] });
  }

  function touchCoarse() {
    try {
      return window.matchMedia("(pointer:coarse)").matches;
    } catch (e) {
      return false;
    }
  }

  function fixPixelHints() {
    if (!touchCoarse()) return;
    var ni = document.getElementById("ninfo");
    if (ni && ni.textContent && /клик/i.test(ni.textContent)) {
      ni.textContent = ni.textContent.replace(/клик/gi, "касание");
    }
    document.querySelectorAll("[data-mode=pxb],[data-mode=pxe]").forEach(function (b) {
      if (b.title) b.title = b.title.replace(/клик/gi, "касание");
      var al = b.getAttribute("aria-label");
      if (al) b.setAttribute("aria-label", al.replace(/клик/gi, "касание"));
    });
    document.querySelectorAll(".fhint .fh-t").forEach(function (el) {
      if (el.textContent && /клик/i.test(el.textContent)) {
        el.textContent = el.textContent.replace(/клик/gi, "касание");
      }
    });
  }

  function wirePixelHints() {
    var root = document.getElementById("view-edit") || document.body;
    new MutationObserver(fixPixelHints).observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "hidden"],
    });
    fixPixelHints();
  }

  function bootMobileSheets() {
    ensureMobileSheets();
    wireOnbTour();
    wirePixelHints();
    var n = 0;
    (function waitTour() {
      patchTourBlocked();
      if (!window.TOUR && n++ < 160) setTimeout(waitTour, 200);
    })();
  }

  function orderCreateCards() {
    var box = document.getElementById("createcards");
    if (!box) return;
    var anchor = null;
    CARD_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.parentNode !== box) return;
      if (anchor && el.previousElementSibling !== anchor) anchor.after(el);
      anchor = el;
    });
  }

  function removePpHome() {
    var view = document.getElementById("view-paper");
    if (!view) return;
    var btn = view.querySelector("#pp-home");
    if (btn) btn.remove();
  }

  function removeLessonsByTopic() {
    document.querySelectorAll(".cm-tool").forEach(function (el) {
      var h = el.querySelector("h3");
      if (h && h.textContent.trim() === "Уроки по теме") el.remove();
    });
  }

  var applying = false;
  function apply() {
    if (applying) return;
    applying = true;
    try {
      ensureStyles();
      ensureMobileSheets();
      orderCreateCards();
      removePpHome();
      removeLessonsByTopic();
    } finally {
      applying = false;
    }
  }

  apply();
  bootMobileSheets();
  new MutationObserver(apply).observe(document.body, {
    childList: true,
    subtree: true,
  });
})();