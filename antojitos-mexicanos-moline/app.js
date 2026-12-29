/* Muestras de tiendas · funciones. Sin librerías. Los datos de cada tienda llegan en window.TIENDA. */
(function () {
  "use strict";
  var T = window.TIENDA || {}, d = document, raiz = d.documentElement;
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }

  /* ---------- Idioma: español o inglés, según el teléfono; se recuerda la elección ---------- */
  var LLAVE = "idioma-" + (T.slug || "tienda"), idioma = "es";
  var textos = $$("[data-en]"), ATR = ["alt", "aria-label", "title", "placeholder", "href"], conAtr = [];
  textos.forEach(function (e) { e.setAttribute("data-es", e.innerHTML); });
  ATR.forEach(function (n) {
    $$("[data-en-" + n + "]").forEach(function (e) { conAtr.push({ e: e, n: n, es: e.getAttribute(n) || "", en: e.getAttribute("data-en-" + n) }); });
  });
  function pon(l, guardar) {
    idioma = l === "en" ? "en" : "es";
    textos.forEach(function (e) { e.innerHTML = e.getAttribute("data-" + idioma); });
    conAtr.forEach(function (x) { x.e.setAttribute(x.n, x[idioma]); });
    raiz.lang = idioma;
    if (T.titulo) { d.title = T.titulo[idioma === "en" ? 1 : 0]; }
    $$(".idioma button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-idioma") === idioma ? "true" : "false"); });
    estado(); vista();
    if (guardar) { try { localStorage.setItem(LLAVE, idioma); } catch (e) {} }
  }
  $$(".idioma button").forEach(function (b) { b.addEventListener("click", function () { pon(b.getAttribute("data-idioma"), true); }); });

  /* ---------- Horario: se calcula con la hora de la tienda, no con la del visitante ---------- */
  function ahoraAlla() {
    try {
      var p = new Intl.DateTimeFormat("en-US", { timeZone: T.zona || "America/Chicago", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
      return { dia: dia, min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) { var n = new Date(); return { dia: n.getDay(), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function hora(m) {
    var h = Math.floor(m / 60) % 24, mm = m % 60, h12 = h % 12 || 12, z = (mm < 10 ? "0" : "") + mm;
    return idioma === "en" ? h12 + ":" + z + (h < 12 ? " AM" : " PM") : h12 + ":" + z + (h < 12 ? " a. m." : " p. m.");
  }
  /* "a las 8:00" pero "a la 1:00" */
  function alas(m) { return idioma === "en" ? "at " + hora(m) : ((Math.floor(m / 60) % 12 || 12) === 1 ? "a la " : "a las ") + hora(m); }
  /* Tramo de un día; si cierra después de medianoche, el cierre pasa de 1440 */
  function tramo(dia) { var h = T.horario && T.horario[dia]; if (!h) { return null; } return [h[0], h[1] <= h[0] ? h[1] + 1440 : h[1]]; }
  var DIAS = { es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };
  function estado() {
    if (!T.horario) { return; }
    var a = ahoraAlla(), en = idioma === "en", hoy = tramo(a.dia), ayer = tramo((a.dia + 6) % 7), cierre = null, txt;
    if (hoy && a.min >= hoy[0] && a.min < hoy[1]) { cierre = hoy[1]; }
    else if (ayer && ayer[1] > 1440 && a.min < ayer[1] - 1440) { cierre = ayer[1]; }
    var abierto = cierre !== null;
    if (abierto) {
      txt = en ? "Open now · closes " + alas(cierre) : "Abierto ahora · cierra " + alas(cierre);
    } else {
      var k = 0, dia = a.dia, sig = null;
      if (hoy && a.min < hoy[0]) { sig = hoy; } else { for (k = 1; k <= 7; k++) { dia = (a.dia + k) % 7; if (tramo(dia)) { sig = tramo(dia); break; } } }
      var cuando = k === 0 ? (en ? "today" : "hoy") : k === 1 ? (en ? "tomorrow" : "mañana") : (en ? DIAS.en[dia] : "el " + DIAS.es[dia]);
      txt = sig ? (en ? "Closed · opens " + cuando + " " + alas(sig[0]) : "Cerrado · abre " + cuando + " " + alas(sig[0])) : (en ? "Closed" : "Cerrado");
    }
    $$(".estado").forEach(function (e) {
      e.classList.toggle("abierto", abierto); e.classList.toggle("cerrado", !abierto);
      var s = $("span", e); if (s) { s.textContent = txt; }
    });
    $$("[data-hoy-h]").forEach(function (e) {
      var h = (e.getAttribute("data-hoy-h") === "2" ? T.horario2 : T.horario) || [], x = h[a.dia];
      /* "8 a. m." en vez de "8:00 a. m.", y cada hora en su propio renglón si no cabe */
      var corta = function (m) { return hora(m).replace(":00", ""); };
      e.textContent = "";
      if (!x) { e.textContent = en ? "closed today" : "hoy cerrado"; return; }
      [corta(x[0]) + " –", corta(x[1])].forEach(function (t, i) {
        var sp = d.createElement("span"); sp.className = "nq"; sp.textContent = t; e.appendChild(sp);
        if (!i) { e.appendChild(d.createTextNode(" ")); }
      });
    });
    $$(".horas--vivas tr").forEach(function (f) {
      var es = +f.getAttribute("data-dia") === a.dia; f.classList.toggle("hoy", es);
      if (es && f.cells[0]) { f.cells[0].setAttribute("data-hoy", abierto ? (en ? "Open" : "Abierto") : (en ? "Today" : "Hoy")); }
    });
  }

  /* ---------- Menú ---------- */
  var nav = $(".nav");
  function alBajar() { if (nav) { nav.classList.toggle("solida", window.scrollY > 30); } }
  window.addEventListener("scroll", alBajar, { passive: true }); alBajar();
  var cortina = $(".cortina"), abre = $(".nav .nav__menu"), cierra = $(".cortina__x");
  var fondo = $$("body > *").filter(function (e) { return e !== cortina && e.tagName !== "SCRIPT"; });
  function menu(si, sinFoco) {
    if (!cortina) { return; }
    cortina.classList.toggle("abierta", si); d.body.style.overflow = si ? "hidden" : "";
    fondo.forEach(function (e) { if (si) { e.setAttribute("inert", ""); } else { e.removeAttribute("inert"); } });
    if (abre) { abre.setAttribute("aria-expanded", si ? "true" : "false"); }
    if (sinFoco) { return; }
    if (si && cierra) { cierra.focus(); } else if (abre) { abre.focus(); }
  }
  if (abre) { abre.addEventListener("click", function () { menu(true); }); }
  if (cierra) { cierra.addEventListener("click", function () { menu(false); }); }
  $$(".cortina a").forEach(function (a) { a.addEventListener("click", function () { menu(false, true); }); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && cortina && cortina.classList.contains("abierta")) { menu(false); } });
  var ancho = window.matchMedia("(min-width: 981px)");
  function alEnsanchar() { if (ancho.matches && cortina && cortina.classList.contains("abierta")) { menu(false, true); } }
  if (ancho.addEventListener) { ancho.addEventListener("change", alEnsanchar); }

  /* ---------- Aparecer al bajar ---------- */
  function muestra(e) { e.classList.add("ya"); }
  var porVer = $$("[data-ver]");
  /* Se revisa con el desplazamiento (y con el observador si existe), para que nada se quede sin verse. */
  function revisa() {
    var alto = window.innerHeight || raiz.clientHeight;
    porVer = porVer.filter(function (e) { if (e.getBoundingClientRect().top < alto * 0.94) { muestra(e); return false; } return true; });
  }
  if (quieto) { porVer.forEach(muestra); porVer = []; }
  else {
    window.addEventListener("scroll", revisa, { passive: true }); window.addEventListener("resize", revisa);
    if ("IntersectionObserver" in window) {
      var ojo = new IntersectionObserver(function (xs) { xs.forEach(function (x) { if (x.isIntersecting) { muestra(x.target); ojo.unobserve(x.target); } }); }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      porVer.forEach(function (e) { ojo.observe(e); });
    }
    revisa();
    /* Respaldo: hay navegadores en segundo plano que no avisan del desplazamiento. */
    var reloj = setInterval(function () { revisa(); if (!porVer.length) { clearInterval(reloj); } }, 450);
    setTimeout(function () { if (d.hidden) { porVer.forEach(muestra); porVer = []; } }, 1200);
  }

  /* ---------- Mapa o fachada (vista de calle) ---------- */
  $$(".mapa__tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      var caja = b.closest(".mapa"), marco = $("iframe", caja);
      $$(".mapa__tabs button", caja).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      if (marco && marco.getAttribute("src") !== b.getAttribute("data-src")) { marco.setAttribute("src", b.getAttribute("data-src")); }
    });
  });

  /* ---------- Galería ---------- */
  var gal = $(".gal");
  $$(".gal__bot button").forEach(function (b) {
    b.addEventListener("click", function () { if (gal) { gal.scrollBy({ left: (b.getAttribute("data-dir") === "-1" ? -1 : 1) * gal.clientWidth * 0.7, behavior: quieto ? "auto" : "smooth" }); } });
  });

  /* ---------- Pedido para recoger: arma el mensaje, no lo manda solo ---------- */
  var f = $("#pedidoForma"), salida = $("#pedidoVista"), sms = $("#pedidoSms"), cop = $("#pedidoCopiar"), pista = $("#pedidoPista");
  function campo(n) { var e = f && f.elements[n]; return e ? String(e.value || "").trim() : ""; }
  function minutos(v) { var p = v.split(":"); return p.length === 2 ? (+p[0]) * 60 + (+p[1]) : null; }
  function mensaje() {
    var en = idioma === "en", que = campo("que"), dia = f.elements.dia, cuando = dia.options[dia.selectedIndex].text.toLowerCase(), m = minutos(campo("hora")), nom = campo("nombre"), L = [];
    L.push(en ? "Hi, I'd like to place a pickup order at " + T.nombre + "." : "Hola, quiero hacer un pedido para recoger en " + T.nombre + ".");
    L.push((en ? "Order: " : "Pedido: ") + (que || (en ? "(write what you need)" : "(escribe qué vas a llevar)")));
    L.push((en ? "Pickup: " : "Paso por él: ") + cuando + (m === null ? "" : " " + alas(m)));
    if (nom) { L.push((en ? "Name: " : "Nombre: ") + nom); }
    return L.join("\n");
  }
  /* Avisa si a esa hora la tienda está cerrada */
  function revisaHora() {
    if (!pista) { return; }
    var m = minutos(campo("hora")), en = idioma === "en", txt = "";
    if (m !== null && T.horario) {
      var dia = (ahoraAlla().dia + (+f.elements.dia.value || 0)) % 7, t = tramo(dia), nombre = (en ? DIAS.en : DIAS.es)[dia];
      if (!t) { txt = en ? "The store is closed on " + nombre + "." : "El " + nombre + " la tienda no abre."; }
      else if (m < t[0] || m >= t[1]) { txt = en ? "The store is closed at that time. That day it is open " + hora(t[0]) + " to " + hora(t[1]) + "." : "A esa hora la tienda está cerrada. Ese día abre de " + hora(t[0]) + " a " + hora(t[1]) + "."; }
    }
    pista.textContent = txt; pista.hidden = !txt;
  }
  function vista() {
    if (!f || !salida) { return; }
    var m = mensaje(), vacio = !campo("que");
    salida.textContent = m; revisaHora();
    if (sms) { sms.setAttribute("href", "sms:" + (T.sms || "") + "?&body=" + encodeURIComponent(m)); sms.classList.toggle("apagado", vacio); sms.setAttribute("aria-disabled", vacio ? "true" : "false"); }
    if (cop) { cop.classList.toggle("apagado", vacio); cop.setAttribute("aria-disabled", vacio ? "true" : "false"); }
  }
  function falta(e) { if (!campo("que")) { e.preventDefault(); f.elements.que.focus(); return true; } return false; }
  if (f) {
    f.addEventListener("input", vista); f.addEventListener("change", vista); f.addEventListener("submit", function (e) { e.preventDefault(); });
    $$(".pica button", f).forEach(function (b) {
      b.addEventListener("click", function () {
        var t = f.elements.que, v = t.value.trim(), x = b.textContent.trim();
        t.value = v ? v + ", " + x.toLowerCase() : x; vista(); t.focus();
      });
    });
    if (sms) { sms.addEventListener("click", falta); }
    if (cop) {
      cop.addEventListener("click", function (e) {
        if (falta(e)) { return; }
        var m = mensaje(), listo = function () { var a = cop.textContent; cop.textContent = idioma === "en" ? "Copied" : "Copiado"; setTimeout(function () { cop.textContent = a; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(m).then(listo, function () {}); }
      });
    }
  }

  /* ---------- Arranque ---------- */
  var guardado = null; try { guardado = localStorage.getItem(LLAVE); } catch (e) {}
  var pedido = (location.search.match(/[?&]idioma=(es|en)/) || [])[1];
  pon(pedido || guardado || ((navigator.language || "es").toLowerCase().indexOf("es") === 0 ? "es" : "en"), false);
  setInterval(estado, 60000);

  /* ---------- Fachada en vivo de la portada: se carga cuando la página ya tiene su tamaño ---------- */
  var svs = $$("iframe[data-sv]");
  if (svs.length) {
    var carga = function () {
      svs.forEach(function (f, i) { setTimeout(function () { f.setAttribute("src", f.getAttribute("data-sv")); }, 60 + i * 1400); });
    };
    if (document.readyState === "complete") { carga(); } else { window.addEventListener("load", carga); }
  }
})();
