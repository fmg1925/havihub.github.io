/* Havi Hub website: the language and the screenshot viewer. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function $(sel, from) { return (from || document).querySelector(sel); }
  function $$(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }
  function lang() { return root.lang === "en" ? "en" : "es"; }

  /* ------------------------------------------------------------ language */
  // The page is written in both languages (data-l); which one shows is set in
  // <head>.
  // Attributes keep their English text in data-en-<attribute>.
  var ATTRS = ["alt", "aria-label", "content"];
  var esTitle = document.title;

  function translate(scope) {
    var l = lang();
    ATTRS.forEach(function (attr) {
      $$("[data-en-" + attr + "]", scope).forEach(function (el) {
        if (!el.hasAttribute("data-es-" + attr)) el.setAttribute("data-es-" + attr, el.getAttribute(attr) || "");
        el.setAttribute(attr, el.getAttribute("data-" + l + "-" + attr));
      });
    });
  }

  // every screenshot exists in both languages
  function translateShots() {
    $$("img[data-shot]").forEach(function (img) {
      var src = img.getAttribute("src").replace(/\/(es|en)\//, "/" + lang() + "/");
      if (src === img.getAttribute("src")) return;
      img.setAttribute("src", src);
      var link = img.closest("a[data-lb]");
      if (link) link.setAttribute("href", src);
    });
  }

  function applyView() {
    translate(document);
    translateShots();
    var enTitle = root.getAttribute("data-en-doc-title");
    document.title = lang() === "en" && enTitle ? enTitle : esTitle;
    $$("[data-lang-pick]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-lang-pick") === lang() ? "true" : "false"); });
    if (viewer) viewer.refresh();
  }

  var switching = false;
  function switchTo(l) {
    if (switching) return;
    var swap = function () {
      root.lang = l;
      applyView();
    };
    if (!document.startViewTransition || reduced.matches) return swap();
    switching = true;
    document.startViewTransition(swap).finished.finally(function () { switching = false; });
  }

  function forget(param) {
    var q = new URLSearchParams(location.search);
    if (!q.has(param)) return;
    q.delete(param);
    var rest = q.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
  }

  function pickLang(next) {
    if (next === lang()) return;
    try { sessionStorage.setItem("havihub-lang", next); } catch (e) { /* private mode */ }
    forget("lang");
    switchTo(next);
  }

  $$("[data-lang-pick]").forEach(function (button) {
    button.addEventListener("click", function () { pickLang(button.getAttribute("data-lang-pick")); });
  });

  // The "Language" button: a small menu that closes when a language
  // is picked, on a click anywhere else and with Escape.
  $$(".lang-menu").forEach(function (menu) {
    var btn = $(".lang-btn", menu);
    var items = $$("[data-lang-pick]", menu);
    var isOpen = function () { return btn.getAttribute("aria-expanded") === "true"; };
    var setOpen = function (open, focusBack) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) (items.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || items[0]).focus();
      else if (focusBack) btn.focus();
    };
    btn.addEventListener("click", function () { setOpen(!isOpen(), false); });
    items.forEach(function (b, i) {
      b.addEventListener("click", function () { setOpen(false, true); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
        }
      });
    });
    menu.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) setOpen(false, true); });
    document.addEventListener("click", function (e) { if (!menu.contains(e.target) && isOpen()) setOpen(false, false); });
    menu.addEventListener("focusout", function (e) { if (e.relatedTarget && !menu.contains(e.relatedTarget)) setOpen(false, false); });
  });

  /* ------------------------------------------------------------ screenshot viewer */
  // The screenshots on the page open here, and from there every screenshot in
  // the current language can be seen: zoom with the wheel, a pinch, the buttons
  // or a double click; drag to move around; arrows, keys or a swipe to go to
  // the next one.

  // name of the file, what it shows in Spanish and English and, for some, the
  // title and text under it in each language
  var SHOTS = [
    ["home", "La página de inicio de Havi Hub", "The Havi Hub home page"],
    ["new-instance", "La ventana para crear una instancia", "The window for creating an instance",
      "Crear una instancia.", "Elige la versión de Minecraft y el cargador de mods: Fabric, Quilt, Forge o NeoForge.",
      "Creating an instance.", "Choose the Minecraft version and the mod loader: Fabric, Quilt, Forge or NeoForge."],
    ["browse", "Una lista de proyectos con filtros", "A list of projects with filters",
      "Explorar.", "Mods y modpacks filtrados por versión del juego, cargador y categoría.",
      "Browse.", "Mods and modpacks filtered by game version, mod loader and category."],
    ["servers", "El buscador de servidores", "The server browser",
      "Servidores.", "Los servidores más conocidos y la lista de Modrinth en un solo buscador, con su ping y un botón para entrar a jugar.",
      "Servers.", "The best-known servers and Modrinth's list in one browser, with each server's ping and a button to join and play."],
    ["gallery", "La página de capturas de Havi Hub", "The Havi Hub screenshots page",
      "Capturas.", "Las capturas de todos tus perfiles, ordenadas por día y con filtros por perfil, grupo, versión y fecha.",
      "Screenshots.", "The screenshots from all your profiles, sorted by day, with filters for profile, group, version and date."],
    ["skins", "El visor de skins de Havi Hub", "The Havi Hub skin viewer",
      "Skins.", "Tu skin en un mundo de Minecraft, con las animaciones del juego.",
      "Skins.", "Your skin in a Minecraft world, with the game's own animations."],
    ["import", "La ventana para importar perfiles desde otro launcher", "The window for importing profiles from another launcher",
      "Importar perfiles.", "Trae tus perfiles desde CurseForge, Modrinth y Prism Launcher, de uno o de los tres a la vez.",
      "Importing profiles.", "Bring your profiles over from CurseForge, Modrinth and Prism Launcher, from one of them or all three at once."],
    ["season-halloween", "Havi Hub con el tema de Halloween", "Havi Hub with the Halloween theme",
      "Halloween.", "Del 25 de octubre al 1 de noviembre: calabazas y murciélagos de Minecraft, la luna del juego y sustos que se pueden desactivar.",
      "Halloween.", "From October 25 to November 1: Minecraft pumpkins and bats, the game's moon and scares that can be turned off."],
    ["season-christmas", "Havi Hub con el tema de Navidad", "Havi Hub with the Christmas theme",
      "Navidad.", "Del 1 al 26 de diciembre: la nevada de Minecraft, luces y un trineo con renos.",
      "Christmas.", "From December 1 to 26: Minecraft's snowfall, lights and a reindeer sleigh."],
    ["season-newyear", "Havi Hub con el tema de Año Nuevo", "Havi Hub with the New Year theme",
      "Año Nuevo.", "Del 27 de diciembre al 2 de enero: una cuenta regresiva y los fuegos artificiales del juego a las 00:00.",
      "New Year.", "From December 27 to January 2: a countdown and the game's fireworks at midnight."]
  ];
  // each one in both layouts of the app, one after the other
  var slides = [];
  SHOTS.forEach(function (shot) {
    [["cf", "CurseForge"], ["mr", "Modrinth"]].forEach(function (style) {
      slides.push({
        name: shot[0], style: style[0],
        es: { alt: shot[1] + ", estilo " + style[1], title: shot[3], text: shot[4] },
        en: { alt: shot[2] + ", " + style[1] + " style", title: shot[5], text: shot[6] }
      });
    });
  });
  var viewer = null;
  var lb = $("#lb");
  var triggers = $$("a[data-lb]");
  if (lb && triggers.length && typeof lb.showModal === "function") viewer = makeViewer();

  function makeViewer() {
    var img = $(".lb-img", lb);
    var stage = $(".lb-stage", lb);
    var count = $(".lb-count", lb);
    var caption = $(".lb-cap", lb);
    var zoomLabel = $("[data-lb-fit]", lb);
    var zoomIn = $("[data-lb-in]", lb);
    var zoomOut = $("[data-lb-out]", lb);
    var MAX = 3; // set again for each screenshot: enough to read its smallest text
    var index = 0;
    var opener = null; // the link that opened the viewer
    var fit = { w: 0, h: 0, cx: 0, cy: 0, W: 0, H: 0 };
    var cur = { x: 0, y: 0, s: 1 };
    var goal = { x: 0, y: 0, s: 1 };
    var raf = 0, last = 0;
    var pointers = new Map();
    var gesture = null, lastTap = null, busy = false, closing = false, pushed = false;

    function inside(x, y) {
      var r = img.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }
    function tf(x, y, s) { return "translate3d(" + x + "px," + y + "px,0) scale(" + s + ")"; }
    function source(i) { return "assets/shots/" + slides[i].style + "/" + lang() + "/" + slides[i].name + ".webp"; }
    // the link on the page that shows this screenshot, if there is one
    function linkTo(i) { return triggers.filter(function (a) { return a.getAttribute("href") === source(i); })[0]; }
    // where the screenshot on the page is, to grow out of it or shrink back
    function thumbRect(i) { var a = linkTo(i); return a ? $("img", a).getBoundingClientRect() : null; }
    var SIZE = { w: 1600, h: 900 }; // every screenshot has this size

    // where the screenshot sits when it fits the screen
    function layout() {
      var W = lb.clientWidth || window.innerWidth, H = lb.clientHeight || window.innerHeight;
      var narrow = W < 700;
      var side = narrow ? 10 : 92, top = narrow ? 64 : 76;
      // never less than the caption takes, plus some air
      var bottom = Math.max(narrow ? 84 : 96, caption.offsetHeight ? caption.offsetHeight + (narrow ? 88 : 38) : 0);
      var aw = W - side * 2, ah = H - top - bottom;
      var r = SIZE.w / SIZE.h;
      var w = Math.max(80, Math.min(aw, ah * r)), h = w / r;
      fit = { w: w, h: h, cx: W / 2, cy: top + ah / 2, W: W, H: H };
      MAX = Math.max(3, (2 * SIZE.w) / w);
      img.style.width = w + "px";
      img.style.height = h + "px";
      img.style.left = (fit.cx - w / 2) + "px";
      img.style.top = (fit.cy - h / 2) + "px";
    }

    // how far the screenshot may move at a zoom: while it is smaller than
    // the screen it stays put; once bigger, its edges can reach the screen's
    function limit(v, size, center, view) {
      if (size <= view) return 0;
      var lo = view - center - size / 2, hi = size / 2 - center;
      return Math.min(Math.max(v, lo), hi);
    }
    function limitX(x, s) { return limit(x, fit.w * s, fit.cx, fit.W); }
    function limitY(y, s) { return limit(y, fit.h * s, fit.cy, fit.H); }
    function stretch(v, lo, hi) { return v < lo ? lo - (lo - v) * 0.35 : v > hi ? hi + (v - hi) * 0.35 : v; }
    function range(size, center, view) {
      if (size <= view) return [0, 0];
      return [view - center - size / 2, size / 2 - center];
    }

    function apply() {
      img.style.transform = tf(cur.x, cur.y, cur.s);
      var percent = Math.round(goal.s * 100) + "%";
      zoomLabel.textContent = percent;
      // the accessible name starts with what the button shows
      zoomLabel.setAttribute("aria-label", percent + (lang() === "en" ? ", fit to screen" : ", ajustar a la pantalla"));
      zoomOut.setAttribute("aria-disabled", String(goal.s <= 1.001));
      zoomIn.setAttribute("aria-disabled", String(goal.s >= MAX - 0.001));
      lb.classList.toggle("is-zoomed", goal.s > 1.001);
    }

    // eases the screenshot towards its goal; x and y follow the scale at the
    // same pace, so the point being zoomed stays under the pointer
    function animate() {
      if (reduced.matches) { cur.x = goal.x; cur.y = goal.y; cur.s = goal.s; apply(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    }
    function step(t) {
      var dt = Math.min(64, t - last);
      last = t;
      var k = 1 - Math.pow(0.78, dt / 16.7);
      cur.x += (goal.x - cur.x) * k;
      cur.y += (goal.y - cur.y) * k;
      cur.s += (goal.s - cur.s) * k;
      var done = Math.abs(goal.x - cur.x) < 0.3 && Math.abs(goal.y - cur.y) < 0.3 && Math.abs(goal.s - cur.s) < 0.002;
      if (done) { cur.x = goal.x; cur.y = goal.y; cur.s = goal.s; }
      apply();
      raf = done ? 0 : requestAnimationFrame(step);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      goal.x = cur.x; goal.y = cur.y; goal.s = cur.s;
    }

    function zoomTo(s, px, py) {
      s = Math.min(MAX, Math.max(1, s));
      if (px == null) { px = fit.cx; py = fit.cy; }
      var k = s / goal.s;
      var x = px - fit.cx - (px - fit.cx - goal.x) * k;
      var y = py - fit.cy - (py - fit.cy - goal.y) * k;
      goal.s = s;
      goal.x = limitX(x, s);
      goal.y = limitY(y, s);
      animate();
    }
    function toggleZoom(px, py) {
      // in to the screenshot's own size (at least 2.2×), or back out to fit
      if (goal.s > 1.001) zoomTo(1); else zoomTo(Math.max(2.2, SIZE.w / fit.w), px, py);
    }

    // the arrow keys, once zoomed in: look further that way
    function pan(dx, dy) {
      goal.x = limitX(goal.x - dx * fit.W * 0.15, goal.s);
      goal.y = limitY(goal.y - dy * fit.H * 0.15, goal.s);
      animate();
    }

    function preload(i) {
      var n = slides.length;
      [i - 1, i + 1].forEach(function (j) { new Image().src = source((j + n) % n); });
    }

    function describe() {
      count.textContent = (index + 1) + " / " + slides.length;
      var about = slides[index][lang()];
      img.alt = about.alt;
      caption.textContent = "";
      if (about.title) {
        var title = document.createElement("strong");
        title.textContent = about.title;
        caption.append(title, " " + about.text);
      }
    }

    function reset() {
      stop();
      cur = { x: 0, y: 0, s: 1 };
      goal = { x: 0, y: 0, s: 1 };
    }

    function open(link) {
      opener = link;
      var i = index = Math.max(0, slides.map(function (_, j) { return source(j); }).indexOf(link.getAttribute("href")));
      reset();
      img.src = source(i);
      describe();
      lb.showModal();
      root.classList.add("lb-lock");
      try { history.pushState({ havihubViewer: true }, ""); pushed = true; } catch (e) { pushed = false; }
      layout();
      apply();
      lb.focus({ preventScroll: true });
      lb.getBoundingClientRect(); // so the fade-in starts from transparent
      lb.classList.add("is-open");
      preload(i);
      if (reduced.matches) return;
      // grow out of the thumbnail that was clicked
      var r = thumbRect(i);
      if (r && r.width) {
        var k = r.width / fit.w;
        img.animate(
          [{ transform: tf(r.left + r.width / 2 - fit.cx, r.top + r.height / 2 - fit.cy, k) }, { transform: tf(0, 0, 1) }],
          { duration: 440, easing: "cubic-bezier(0.2, 0.75, 0.15, 1)" }
        );
      }
    }

    function close() {
      if (!lb.open || closing) return;
      closing = true;
      stop();
      if (pushed) { pushed = false; history.back(); }
      var finish = function () {
        lb.close();
        (linkTo(index) || opener).focus({ preventScroll: true });
      };
      lb.classList.remove("is-open");
      if (reduced.matches) return finish();
      // shrink back into the thumbnail of the screenshot on screen, if it can be seen
      var r = thumbRect(index);
      var seen = r && r.width && r.bottom > 0 && r.top < window.innerHeight;
      var anim = seen
        ? img.animate(
            [{ transform: tf(cur.x, cur.y, cur.s) }, { transform: tf(r.left + r.width / 2 - fit.cx, r.top + r.height / 2 - fit.cy, r.width / fit.w) }],
            { duration: 360, easing: "cubic-bezier(0.3, 0.6, 0.2, 1)", fill: "forwards" }
          )
        : img.animate(
            [{ opacity: 1, transform: tf(cur.x, cur.y, cur.s) }, { opacity: 0, transform: tf(cur.x, cur.y, cur.s * 0.94) }],
            { duration: 220, easing: "ease-in", fill: "forwards" }
          );
      anim.onfinish = function () { finish(); anim.cancel(); };
    }

    // to the next (dir 1) or previous (dir -1) screenshot, sliding sideways
    function go(dir, fromX) {
      var n = slides.length;
      if (busy || n < 2) { goal.x = 0; animate(); return; }
      busy = true;
      stop();
      var next = (index + dir + n) % n;
      var d = Math.min(140, window.innerWidth * 0.1);
      var x0 = fromX || cur.x;
      var out = null;
      if (!reduced.matches) {
        var now = getComputedStyle(img);
        var from = { transform: now.transform === "none" ? tf(x0, cur.y, cur.s) : now.transform, opacity: now.opacity };
        img.getAnimations().forEach(function (a) { a.cancel(); });
        out = img.animate(
          [from, { transform: tf(x0 - dir * d, cur.y, cur.s), opacity: 0 }],
          { duration: 170, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
        );
      }
      var swap = function () {
        index = next;
        reset();
        img.src = source(index);
        describe(); // first: the layout depends on the caption's height
        layout();
        apply();
        var shown = function () {
          if (out) out.cancel();
          if (!reduced.matches) {
            img.animate([{ transform: tf(dir * d, 0, 1), opacity: 0 }, { transform: tf(0, 0, 1), opacity: 1 }], { duration: 300, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
          }
          busy = false;
          preload(index);
        };
        if (img.decode) img.decode().then(shown, shown); else shown();
      };
      if (out) out.onfinish = swap; else swap();
    }

    /* pointer: drag to move (or swipe), two fingers to pinch, tap outside to close */
    function velocity(hist) {
      if (hist.length < 2) return { x: 0, y: 0 };
      var a = hist[0], b = hist[hist.length - 1];
      var dt = Math.max(1, b.t - a.t);
      return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
    }
    function pair() {
      var p = Array.from(pointers.values());
      return { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
    }

    stage.addEventListener("pointerdown", function (e) {
      if (busy || closing || (e.pointerType === "mouse" && e.button !== 0)) return;
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stop();
      if (pointers.size === 1) {
        gesture = { kind: "drag", sx: e.clientX, sy: e.clientY, x0: cur.x, y0: cur.y, moved: false, onImage: inside(e.clientX, e.clientY), hist: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }] };
      } else if (pointers.size === 2) {
        var p = pair();
        gesture = { kind: "pinch", d0: p.d, s0: cur.s, mx: p.x, my: p.y, x0: cur.x, y0: cur.y, lx: p.x, ly: p.y };
        lb.classList.add("is-dragging");
      }
    });

    stage.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId) || !gesture) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture.kind === "pinch") {
        if (pointers.size < 2) return;
        var p = pair(), g = gesture;
        var s = Math.min(MAX * 1.25, Math.max(0.75, g.s0 * p.d / g.d0));
        var k = s / g.s0;
        cur.x = goal.x = p.x - fit.cx - (g.mx - fit.cx - g.x0) * k;
        cur.y = goal.y = p.y - fit.cy - (g.my - fit.cy - g.y0) * k;
        cur.s = goal.s = s;
        g.lx = p.x; g.ly = p.y;
        apply();
        return;
      }
      var dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
      if (!gesture.moved && Math.hypot(dx, dy) > 5) { gesture.moved = true; lb.classList.add("is-dragging"); }
      if (!gesture.moved) return;
      gesture.hist.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      while (gesture.hist.length > 2 && e.timeStamp - gesture.hist[0].t > 90) gesture.hist.shift();
      if (cur.s > 1.001) {
        var rx = range(fit.w * cur.s, fit.cx, fit.W), ry = range(fit.h * cur.s, fit.cy, fit.H);
        cur.x = goal.x = stretch(gesture.x0 + dx, rx[0], rx[1]);
        cur.y = goal.y = stretch(gesture.y0 + dy, ry[0], ry[1]);
      } else {
        cur.x = goal.x = dx;
        cur.y = goal.y = 0;
      }
      apply();
    });

    function release(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      var g = gesture;
      if (!g) return;
      if (g.kind === "pinch") {
        if (pointers.size === 1) {
          // one finger stays down: carry on moving with it
          var p = pointers.values().next().value;
          gesture = { kind: "drag", sx: p.x, sy: p.y, x0: cur.x, y0: cur.y, moved: true, hist: [] };
        } else if (pointers.size === 0) {
          gesture = null;
          lb.classList.remove("is-dragging");
          zoomTo(goal.s, g.lx, g.ly); // back within the limits
        }
        return;
      }
      gesture = null;
      lb.classList.remove("is-dragging");
      if (!g.moved) return tap(e, g);
      // after a pinch past the limits, ease back to the nearest allowed zoom
      if (cur.s < 0.999 || cur.s > MAX + 0.001) { zoomTo(cur.s, e.clientX, e.clientY); return; }
      var v = velocity(g.hist);
      if (cur.s > 1.001) {
        goal.x = limitX(cur.x + v.x * 220, cur.s);
        goal.y = limitY(cur.y + v.y * 220, cur.s);
        animate();
      } else if (Math.abs(cur.x) > 90 || Math.abs(v.x) > 0.6) {
        go(cur.x < 0 ? 1 : -1, cur.x);
      } else {
        goal.x = 0;
        animate();
      }
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);

    function tap(e, g) {
      var now = e.timeStamp;
      if (e.pointerType !== "mouse" && lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        lastTap = null;
        toggleZoom(e.clientX, e.clientY);
        return;
      }
      lastTap = { t: now, x: e.clientX, y: e.clientY };
      if (g.onImage || goal.s > 1.001) return;
      // outside the screenshot: close (on touch, after making sure it isn't a double tap)
      if (e.pointerType === "mouse") close();
      else setTimeout(function () { if (lastTap && lastTap.t === now) close(); }, 330);
    }

    stage.addEventListener("dblclick", function (e) { if (inside(e.clientX, e.clientY)) toggleZoom(e.clientX, e.clientY); });

    stage.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (busy) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      zoomTo(goal.s * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX, e.clientY);
    }, { passive: false });

    /* buttons and keys */
    zoomIn.addEventListener("click", function () { zoomTo(goal.s * 1.5); });
    zoomOut.addEventListener("click", function () { zoomTo(goal.s / 1.5); });
    zoomLabel.addEventListener("click", function () { zoomTo(1); });
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", function () { go(-1); });
    $("[data-lb-next]", lb).addEventListener("click", function () { go(1); });
    lb.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    // however it was closed (the browser may close it on a second Escape)
    lb.addEventListener("close", function () {
      stop();
      root.classList.remove("lb-lock");
      lb.classList.remove("is-open", "is-zoomed", "is-dragging");
      pointers.clear();
      gesture = null;
      busy = false;
      closing = false;
      if (pushed) { pushed = false; history.back(); }
    });
    window.addEventListener("popstate", function () {
      if (lb.open && pushed) { pushed = false; close(); }
    });
    lb.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var key = e.key;
      var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      if (way && goal.s > 1.001) pan(way[0], way[1]);
      else if (key === "ArrowRight") go(1);
      else if (key === "ArrowLeft") go(-1);
      else if (key === "+" || key === "=") zoomTo(goal.s * 1.5);
      else if (key === "-" || key === "_") zoomTo(goal.s / 1.5);
      else if (key === "0") zoomTo(1);
      else return;
      e.preventDefault();
    });

    window.addEventListener("resize", function () {
      if (!lb.open) return;
      stop();
      layout();
      goal.x = cur.x = limitX(cur.x, cur.s);
      goal.y = cur.y = limitY(cur.y, cur.s);
      apply();
    });

    triggers.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return; // a new tab, as asked
        e.preventDefault();
        open(a);
      });
    });

    return {
      refresh: function () {
        if (!lb.open) return;
        describe();
        apply();
      }
    };
  }

  /* ------------------------------------------------------------ downloads */
  // The buttons start out pointing at the releases page; once the latest
  // release is read from the GitHub API they point straight at its files.
  var LATEST = "https://api.github.com/repos/havihub/HaviHub/releases/latest";
  var PREFER = {
    windows: [/setup.*\.exe$/i, /\.msi$/i, /\.exe$/i, /win.*\.zip$/i],
    linux: [/\.appimage$/i, /\.deb$/i, /\.rpm$/i, /linux.*\.(tar\.gz|tgz|zip)$/i]
  };

  function pick(assets, os) {
    var list = PREFER[os];
    for (var i = 0; i < list.length; i++) {
      for (var j = 0; j < assets.length; j++) {
        if (list[i].test(assets[j].name) && !/\.(sig|asc|sha256|blockmap)$/i.test(assets[j].name)) return assets[j];
      }
    }
    return null;
  }

  function linkDownloads() {
    var links = $$("a[data-dl]");
    if (!links.length || !window.fetch) return;
    fetch(LATEST, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rel) {
        var assets = rel.assets || [];
        links.forEach(function (a) {
          var asset = pick(assets, a.getAttribute("data-dl"));
          if (asset) a.setAttribute("href", asset.browser_download_url);
          else if (rel.html_url) a.setAttribute("href", rel.html_url);
        });
      })
      .catch(function () { /* the releases page stays as the link */ });
  }

  applyView();
  linkDownloads();
})();
