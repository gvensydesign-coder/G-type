// Экспорт и лаборатория: «Перед скачиванием», скачивание из мастера, образец своего шрифта.
(function () {
  "use strict";
  if (window.__GT_EXPORT_PATCH__) return;
  window.__GT_EXPORT_PATCH__ = true;

  var STYLE_ID = "gtype-export-patch";

  function evS() {
    try {
      return (0, eval)("S");
    } catch (e) {
      return null;
    }
  }
  function gv(n) {
    try {
      return (0, eval)(n);
    } catch (e) {
      return undefined;
    }
  }
  function ws(c) {
    if (typeof isSpaceCh === "function") return isSpaceCh(c);
    var code = c ? c.charCodeAt(0) : 0;
    return code === 32 || code === 160 || code === 0x2009 || code === 0x202f;
  }
  function $(s, r) {
    return (r || document).querySelector(s);
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      ".gt-ex-load{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(0,0,0,.35);backdrop-filter:blur(2px)}" +
      ".gt-ex-load[hidden]{display:none}" +
      ".gt-ex-load-in{display:grid;gap:12px;justify-items:center;padding:20px 24px;border-radius:var(--r-md,12px);background:var(--paper,#fff);box-shadow:var(--sh-3,0 8px 32px rgba(0,0,0,.15));max-width:min(92vw,360px)}" +
      ".gt-ex-bar{display:block;width:180px;height:6px;border-radius:999px;background:var(--track,#e8e8ec);overflow:hidden}" +
      ".gt-ex-bar::after{content:\"\";display:block;height:100%;width:45%;background:var(--ink,#141416);animation:gt-ex-pulse 1.1s ease-in-out infinite}" +
      "@keyframes gt-ex-pulse{0%{transform:translateX(-120%)}100%{transform:translateX(260%)}}" +
      ".gt-ex-txt{font:600 14px var(--f-ui,system-ui);color:var(--ink,#141416);text-align:center}";
    document.head.appendChild(st);
  }

  function loadNode() {
    var el = document.getElementById("gt-ex-load");
    if (el) return el;
    ensureStyles();
    el = document.createElement("div");
    el.id = "gt-ex-load";
    el.className = "gt-ex-load";
    el.hidden = true;
    el.innerHTML =
      '<div class="gt-ex-load-in" role="status" aria-live="polite">' +
      '<span class="gt-ex-bar" aria-hidden="true"></span><span class="gt-ex-txt"></span></div>';
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  function showLoad(msg) {
    var el = loadNode();
    var tx = el.querySelector(".gt-ex-txt");
    if (tx) tx.textContent = msg || "Собираем файл…";
    el.hidden = false;
    try {
      document.documentElement.setAttribute("data-gt-ex-load", "1");
    } catch (e) {}
  }
  function hideLoad() {
    var el = document.getElementById("gt-ex-load");
    if (el) el.hidden = true;
    try {
      document.documentElement.removeAttribute("data-gt-ex-load");
    } catch (e) {}
  }

  function xpvFmt() {
    var on = document.querySelector('#xpv [data-xf][aria-pressed="true"]');
    return (on && on.dataset.xf) || "ttf";
  }

  function previewNames(fmt) {
    var S = evS();
    if (!S || typeof psSafe !== "function" || typeof weightOf !== "function") return [];
    var base = psSafe(S.family);
    var w = weightOf(S.styles.regular.p);
    var wn = w.name;
    var uni = typeof vfxOpts === "function" && vfxOpts().uniwidth;
    fmt = fmt || "ttf";
    if (fmt === "ttf") return [base + "-" + wn + ".ttf", base + "-" + wn + "Italic.ttf"];
    if (fmt === "otf") return [base + "-" + wn + ".otf", base + "-" + wn + "Italic.otf"];
    if (fmt === "woff2") return [base + "-" + wn + ".woff2", base + "-" + wn + "Italic.woff2"];
    if (fmt === "woff") return [base + "-" + wn + ".woff", base + "-" + wn + "Italic.woff"];
    if (fmt === "fam") return [base + (uni ? "-uniwidth" : "") + "-family.zip"];
    if (fmt === "vf") return [base + "-VF" + (uni ? "-uniwidth" : "") + ".zip"];
    if (fmt === "png") return [base + "-sample.png"];
    return [];
  }

  function fixXpvWarn() {
    var warn = $("#xpv .xpv-warn");
    if (!warn) return;
    var line = (warn.querySelector("b") || warn).textContent || "";
    var m = line.match(/Пустые знаки:\s*(.+)/);
    if (!m) return;
    var tail = m[1].replace(/\sи ещё\s+\d+$/, "").trim();
    var listed = [];
    if (tail) {
      tail.split(/\s+/).forEach(function (tok) {
        if (tok) listed.push(tok);
      });
      if (!listed.length) listed = Array.from(tail).filter(function (c) {
        return !/^\s$/.test(c);
      });
    }
    var real = listed.filter(function (c) {
      return !ws(c);
    });
    if (!real.length) {
      warn.remove();
      return;
    }
    if (real.length !== listed.length) {
      var rest = real.length > 12 ? " и ещё " + (real.length - 12) : "";
      warn.querySelector("b").textContent = "Пустые знаки: " + real.slice(0, 12).join(" ") + rest;
    }
  }

  function fixXpvFiles() {
    var box = $("#xpv .xpv-files");
    if (!box) return;
    var names = previewNames(xpvFmt());
    var rows = box.querySelectorAll(".f b");
    for (var i = 0; i < rows.length && i < names.length; i++) {
      if (rows[i].textContent !== names[i]) rows[i].textContent = names[i];
    }
  }

  var xpvBusy = false;
  var xpvSched = 0;
  function tuneXpv() {
    var el = document.getElementById("xpv");
    if (!el || el.hidden) return;
    if (xpvBusy) return;
    xpvBusy = true;
    try {
      fixXpvWarn();
      fixXpvFiles();
    } finally {
      xpvBusy = false;
    }
  }
  function scheduleTuneXpv() {
    clearTimeout(xpvSched);
    xpvSched = setTimeout(tuneXpv, 50);
  }

  function hookPort() {
    var PORT = window.PORT;
    if (!PORT || !PORT.xpvOpen || PORT.xpvOpen.__gtExport) return false;
    var origOpen = PORT.xpvOpen;
    PORT.xpvOpen = function (x, pick) {
      var heavy =
        typeof S !== "undefined" &&
        (S.fontId === "propis" || (FONTS[S.fontId] && FONTS[S.fontId].CHARSET && FONTS[S.fontId].CHARSET.length > 400));
      if (heavy) showLoad("Открываем «Перед скачиванием»…");
      var r = origOpen.call(this, x, pick);
      tuneXpv();
      watchXpv();
      requestAnimationFrame(function () {
        tuneXpv();
        if (!heavy) hideLoad();
      });
      return r;
    };
    PORT.xpvOpen.__gtExport = true;

    if (typeof PORT.xpvGo === "function" && !PORT.xpvGo.__gtExport) {
      var origGo = PORT.xpvGo;
      PORT.xpvGo = function () {
        var id = evS() && S.fontId;
        showLoad(id === "propis" ? "Собираем Пропись…" : "Собираем файл…");
        var r = origGo.apply(this, arguments);
        requestAnimationFrame(function () {
          setTimeout(hideLoad, 300);
        });
        return r;
      };
      PORT.xpvGo.__gtExport = true;
    }

    watchXpv();
    return true;
  }

  var xpvObs = null;
  function watchXpv() {
    var xpvRoot = document.getElementById("xpv");
    if (!xpvRoot || xpvObs) return;
    xpvObs = new MutationObserver(scheduleTuneXpv);
    xpvObs.observe(xpvRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-pressed"],
    });
  }

  var exBusyObs = null;
  function watchExBusy() {
    var b = document.getElementById("ex-menu");
    if (!b || exBusyObs) return;
    exBusyObs = new MutationObserver(function () {
      var busy = b.getAttribute("aria-busy") === "true";
      if (busy) {
        var id = evS() && S.fontId;
        showLoad(id === "propis" ? "Собираем Пропись…" : "Собираем файл…");
      } else hideLoad();
    });
    exBusyObs.observe(b, { attributes: true, attributeFilter: ["aria-busy"] });
  }

  var xpvGoWatch = false;
  function wireXpvGo() {
    if (xpvGoWatch) return true;
    xpvGoWatch = true;
    document.addEventListener(
      "click",
      function (e) {
        var btn = e.target.closest && e.target.closest("#xpv [data-xa=go],#xpv [data-xa='go']");
        if (!btn || btn.disabled) return;
        var id = evS() && S.fontId;
        showLoad(id === "propis" ? "Собираем Пропись…" : "Собираем файл…");
        var n = 0;
        var poll = setInterval(function () {
          n++;
          var busy = false;
          try {
            var b = document.getElementById("ex-menu");
            busy = b && b.getAttribute("aria-busy") === "true";
          } catch (err) {}
          if (!busy || n > 800) {
            clearInterval(poll);
            setTimeout(hideLoad, 280);
          }
        }, 40);
      },
      true
    );
    return true;
  }

  function hookBuildTTF() {
    if (typeof buildTTF !== "function") return false;
    if (buildTTF.__gtExportTick) return true;
    var orig = buildTTF;
    buildTTF = function (styleKey, st, opts) {
      opts = opts || {};
      var id = (st && st.fontId) || (evS() && S.fontId);
      if (id === "propis" && !opts.__gtExLoad) {
        showLoad("Собираем Пропись…");
        opts.__gtExLoad = true;
      }
      if (!opts.tick) {
        var n = 0;
        var prev = opts;
        opts = Object.assign({}, prev, {
          tick: function () {
            n++;
            if (n % 24 === 0) return new Promise(function (r) {
              requestAnimationFrame(r);
            });
          },
        });
      }
      return orig.call(this, styleKey, st, opts);
    };
    buildTTF.__gtExportTick = true;
    return true;
  }

  function labDownload(e) {
    var b = e.target.closest && e.target.closest("#imp-build");
    if (!b || b.disabled) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (typeof impHasInk === "function" && !impHasInk()) return;
    if (typeof iuRegisterNow === "function") iuRegisterNow();
    if (typeof iuClose === "function") iuClose();
    if (evS() && S.fontId !== "imp" && typeof switchFont === "function") switchFont("imp");
    if (evS() && S.family && /[\p{L}\p{N}]/u.test(S.family)) {
      try {
        IMP.family = S.family;
      } catch (err) {}
    }
    if (window.PORT && PORT.xpvWant && PORT.xpvWant("ttf") && PORT.xpvOpen) PORT.xpvOpen("ttf");
    else if (typeof exRun === "function") exRun("ttf");
  }

  function wireDraw() {
    document.addEventListener(
      "click",
      function (e) {
        if (e.target.closest && e.target.closest("#dr-mfo")) window.__gtExportDrawDl = true;
      },
      true
    );
  }

  function hookSetTab() {
    if (typeof setTab !== "function" || setTab.__gtExport) return false;
    var orig = setTab;
    setTab = function (t) {
      var want = window.__gtExportDrawDl;
      if (want) window.__gtExportDrawDl = false;
      var r = orig.apply(this, arguments);
      if (want && t === "edit") {
        setTimeout(function () {
          if (window.PORT && PORT.xpvOpen) PORT.xpvOpen("ttf");
          else if (typeof exRun === "function") exRun("ttf");
        }, 60);
      }
      return r;
    };
    setTab.__gtExport = true;
    return true;
  }

  function drawDialogNote() {
    var mf = document.getElementById("dr-mf");
    if (!mf || mf.dataset.gtExport) return;
    var ctl = mf.querySelector(".dr-ctl");
    if (!ctl || document.getElementById("dr-open-ed")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dr-b";
    btn.id = "dr-open-ed";
    btn.textContent = "Открыть в редакторе";
    ctl.insertBefore(btn, ctl.querySelector("#dr-mfc"));
    var hint = mf.querySelector("#dr-mfi");
    if (hint && hint.textContent.indexOf("Скачать") < 0) {
      hint.textContent = hint.textContent.replace(
        "Он откроется в редакторе",
        "Файл можно скачать сразу или открыть в редакторе"
      );
    }
    var mfo = mf.querySelector("#dr-mfo span");
    if (mfo) mfo.textContent = "Скачать шрифт";
    mf.dataset.gtExport = "1";
  }

  function fixTypos() {
    document.querySelectorAll("#dr-nmh, .fl-err span, .fl-note, p").forEach(function (el) {
      if (!el.textContent || el.dataset.gtTypo) return;
      if (el.textContent.indexOf("31 символов") >= 0) {
        el.textContent = el.textContent.replace(/31 символов/g, "31 символа");
        el.dataset.gtTypo = "1";
      }
    });
  }

  function hookFlow() {
    var GF = window.GT_FLOW;
    if (!GF || !GF.FL || GF.FL.__gtExport) return false;
    var FL = GF.FL;
    FL.__gtExport = true;
    try {
      var o = JSON.parse(localStorage.getItem("gtype-flow-v1") || "null");
      if (o && typeof o === "object") {
        if (typeof o.step === "number" && o.step >= 1 && o.step <= 4) {
          FL.step = o.step;
          FL.max = Math.max(FL.max || 1, o.step, o.max || 1);
        }
        if (typeof o.name === "string" && o.name.trim()) FL.name = o.name;
        if (o.method) FL.method = o.method;
        if (o.started) FL.started = true;
        if (o.fmt) FL.fmt = o.fmt;
      }
    } catch (e) {}
    setInterval(function () {
      if (!GF.FL || !GF.FL.route) return;
      try {
        var data = JSON.parse(localStorage.getItem("gtype-flow-v1") || "{}");
        data.step = FL.step;
        data.max = FL.max;
        data.name = FL.name;
        data.method = FL.method;
        data.started = FL.started;
        data.fmt = FL.fmt;
        data.preset = FL.preset;
        data.custom = FL.custom;
        localStorage.setItem("gtype-flow-v1", JSON.stringify(data));
      } catch (err) {}
    }, 1200);

    var origBuild = GF.build;
    if (typeof origBuild === "function" && !origBuild.__gtExport) {
      GF.build = function () {
        var name =
          (FL.name && typeof cleanName === "function" ? cleanName(FL.name) : FL.name) || FL.name || "Мой шрифт";
        try {
          S.family = name;
          IMP.family = name;
        } catch (e) {}
        return origBuild.apply(this, arguments);
      };
      GF.build.__gtExport = true;
    }
    wireFlowCard(GF, FL);
    return true;
  }

  var flowCardHook = false;
  function flowStoreResume(GF, FL) {
    try {
      var o = JSON.parse(localStorage.getItem("gtype-flow-v1") || "null");
      if (!o || !o.started || typeof o.step !== "number" || o.step < 2 || o.step > 4) return false;
      Object.assign(FL, {
        links: {},
        route: true,
        started: true,
        step: o.step,
        max: Math.max(o.max || o.step, o.step),
        method: o.method || FL.method || "draw",
        tool: "pen",
        name: typeof o.name === "string" && o.name.trim() ? o.name : FL.name,
        sel: null,
        dl: null,
        fmt: o.fmt || "ttf",
        acc: "win",
        nameErr: "",
        gx: { k: 100, dy: 0 },
      });
      if (o.preset) FL.preset = o.preset;
      GF.show(o.step);
      return true;
    } catch (e) {
      return false;
    }
  }
  function wireFlowCard(GF, FL) {
    if (flowCardHook) return;
    flowCardHook = true;
    document.addEventListener(
      "click",
      function (e) {
        var card = e.target.closest && e.target.closest("#flow-card");
        if (!card) return;
        if (flowStoreResume(GF, FL)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      },
      true
    );
  }

  function flowSaltNote() {
    var GF = window.GT_FLOW;
    if (!GF || typeof GF.ST !== "function" || GF.ST() !== 3) return;
    var chk = document.getElementById("fl-chk");
    if (!chk || chk.querySelector("[data-gt-salt]")) return;
    var k = GF.counts();
    if (!k.miss || !k.miss.length) return;
    var li = document.createElement("li");
    li.setAttribute("data-gt-salt", "1");
    li.innerHTML =
      '<span class="ic warn"><i class="ico i-alert" aria-hidden="true"></i></span><span><b>Неполный набор</b><span class="t">' +
      "В файле не будет " +
      k.miss.length +
      " знаков. Для недостающих букв в некоторых программах подставятся запасные формы (OpenType salt) или системный шрифт — дорисуйте знаки, если это важно.</span></span>";
    chk.appendChild(li);
  }

  function flowSample() {
    var GF = window.GT_FLOW;
    if (!GF || typeof GF.ST !== "function" || GF.ST() !== 3) return;
    var k = GF.counts();
    var have = {};
    k.L.forEach(function (ch) {
      if (k.M[ch] === "done" || k.M[ch] === "comp") have[ch] = 1;
    });
    var opts = [
      ["Аватар", "Тавро", "Ёлка", "Йод"],
      ["Том", "дом", "кот"],
      ["Мягких", "булок"],
    ];
    var lines = [];
    opts.forEach(function (words) {
      var ok = words.filter(function (w) {
        return Array.from(w).every(function (c) {
          return have[c];
        });
      });
      if (ok.length) lines.push(ok.join(": "));
    });
    var tx = document.querySelector("#fl-sm-b .tx");
    if (tx && lines.length) tx.textContent = lines.join(" ");
  }

  function keepImpFamily() {
    var GF = window.GT_FLOW;
    if (!GF || !GF.FL || !GF.FL.name) return;
    var n = typeof cleanName === "function" ? cleanName(GF.FL.name) : GF.FL.name;
    if (!n || n === "My Font") return;
    try {
      if (S.fontId === "imp" || (GF.FL.step >= 3 && GF.FL.started)) {
        S.family = n;
        IMP.family = n;
        if (S.lib && S.lib.imp) S.lib.imp.family = n;
      }
    } catch (e) {}
  }

  function wireLab() {
    document.addEventListener("click", labDownload, true);
  }

  function tuneFlow() {
    hookFlow();
    keepImpFamily();
    flowSaltNote();
    flowSample();
    fixTypos();
    drawDialogNote();
  }

  var tries = 0;
  function boot() {
    ensureStyles();
    hookPort();
    watchExBusy();
    wireXpvGo();
    hookBuildTTF();
    hookSetTab();
    wireLab();
    wireDraw();
    tuneFlow();
    tuneXpv();
    var btOk = typeof buildTTF === "function" && buildTTF.__gtExportTick;
    var exObs = !!exBusyObs;
    if ((!window.PORT || !PORT.xpvOpen || !PORT.xpvOpen.__gtExport || !xpvGoWatch || !exObs || !btOk) && tries++ < 120)
      setTimeout(boot, 100);
  }

  var flowSched = 0;
  function scheduleFlow() {
    clearTimeout(flowSched);
    flowSched = setTimeout(function () {
      tuneFlow();
      fixTypos();
    }, 80);
  }

  boot();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  new MutationObserver(scheduleFlow).observe(document.body, { childList: true, subtree: true });
})();