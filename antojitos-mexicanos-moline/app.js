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
    return idioma === "en" ? h12 + ":" + z + (h < 12 ? " AM" : " PM") : h12 + ":" + z + (h < 12 ? "\u00a0a.\u00a0m." : "\u00a0p.\u00a0m.");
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
  /* Secciones del menú: marca en cuál vas y deja su nombre a la vista */
  var fila = $(".ataj__r");
  if (fila) {
    var saltos = $$("a", fila), partes = saltos.map(function (a) { return $(a.getAttribute("href")); }), va = -1, fija = 0, dedo = -1;
    var marca = function (i) {
      if (i === va) { return; }
      va = i;
      saltos.forEach(function (a, k) { if (k === i) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); } });
      var a = saltos[i], x = a.offsetLeft - (fila.clientWidth - a.offsetWidth) / 2;
      if (fila.scrollTo) { fila.scrollTo({ left: x, behavior: quieto ? "auto" : "smooth" }); } else { fila.scrollLeft = x; }
    };
    var sigue = function () {
      if (!fila.clientWidth || Date.now() < fija) { return; }
      /* en tableta hay dos columnas: manda la que se tocó mientras siga a la vista; si no, la primera que cruza la línea */
      var y = fila.getBoundingClientRect().bottom + 60, ult = 0, cruza = [];
      partes.forEach(function (p, k) { var c = p.getBoundingClientRect(); if (c.top <= y) { ult = k; if (c.bottom > y) { cruza.push(k); } } });
      if (cruza.indexOf(dedo) < 0) { dedo = -1; }
      marca(dedo >= 0 ? dedo : cruza.length ? cruza[0] : ult);
    };
    var orilla = function () { fila.classList.toggle("fin", fila.scrollLeft + fila.clientWidth > fila.scrollWidth - 6); };
    saltos.forEach(function (a, i) { a.addEventListener("click", function () { dedo = i; marca(i); fija = Date.now() + 900; setTimeout(sigue, 950); }); });
    window.addEventListener("scroll", sigue, { passive: true });
    window.addEventListener("resize", function () { sigue(); orilla(); });
    fila.addEventListener("scroll", orilla, { passive: true });
    sigue(); orilla();
  }
  var cortina = $(".cortina"), abre = $(".nav .nav__menu"), cierra = $(".cortina__x");
  var fondo = $$("body > *").filter(function (e) { return e !== cortina && e.tagName !== "SCRIPT"; });
  function menu(si, sinFoco) {
    if (!cortina) { return; }
    /* el menú abre justo sobre la barra, para que la X caiga donde estaba el botón */
    if (si) { cortina.style.setProperty("--nav-y", Math.max(0, Math.round(nav.getBoundingClientRect().top)) + "px"); cortina.scrollTop = 0; }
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

  /* ---------- Pedido para llevar: se escoge del menú, se dice cuándo y se manda ---------- */
  var f = $("#pedidoForma"), MENU = T.menu || [], POR = {}, lleva = {}, orden = [];
  var lista = $("#pedidoLista"), pista = $("#pedidoPista"), llega = $("#pedidoLlega"), flota = $("#flota"), cel = $(".barra-cel .fuerte");
  var celInicio = cel && { href: cel.getAttribute("href"), txt: $("span", cel) };
  MENU.forEach(function (m) { POR[m.id] = m; });
  function dinero(n) { return "$" + n.toFixed(2); }
  function campo(n) { var e = f && f.elements[n]; return e ? String(e.value || "").trim() : ""; }
  function piezas() { return orden.reduce(function (a, id) { return a + lleva[id]; }, 0); }
  function horasDe(dia) { var h = (T.horarioPedido || T.horario || [])[dia]; return h ? [h[0], h[1] <= h[0] ? h[1] + 1440 : h[1]] : null; }
  /* Horas para recoger ese día, cada media hora; hoy, solo las que faltan */
  function ratos(k) {
    var a = ahoraAlla(), h = horasDe((a.dia + k) % 7), r = [];
    if (!h) { return r; }
    var de = k === 0 ? Math.max(h[0], a.min + 30) : h[0];
    for (var m = Math.ceil(de / 30) * 30; m <= h[1] - 30; m += 30) { r.push(m); }
    return r;
  }
  function nombreDia(k, largo) {
    var en = idioma === "en", dia = (ahoraAlla().dia + k) % 7, n = (en ? DIAS.en : DIAS.es)[dia], num = "";
    if (k < 2) { return (en ? ["Today", "Tomorrow"] : ["Hoy", "Mañana"])[k] + (largo ? ", " + n : ""); }
    try { num = " " + new Intl.DateTimeFormat("en-US", { timeZone: T.zona || "America/Chicago", day: "numeric" }).format(new Date(Date.now() + k * 864e5)); } catch (e) {}
    return n.charAt(0).toUpperCase() + n.slice(1) + num;
  }
  function llena(sel, xs, val) {
    sel.innerHTML = "";
    xs.forEach(function (x) { var o = d.createElement("option"); o.value = x[0]; o.textContent = x[1]; sel.appendChild(o); });
    if (val !== null && xs.some(function (x) { return String(x[0]) === String(val); })) { sel.value = val; }
  }
  /* Hay cosas que solo se hacen ciertos días (los tamales, de viernes a domingo): solo se ofrecen esos */
  function conDias() { return orden.filter(function (id) { return POR[id].dias; }); }
  function llenaDias() {
    var s = f.elements.dia, antes = s.value === "" ? null : s.value, xs = [], a = ahoraAlla().dia, solo = conDias();
    for (var k = 0; k < 8 && xs.length < 7; k++) {
      if (ratos(k).length && solo.every(function (id) { return POR[id].dias.indexOf((a + k) % 7) >= 0; })) { xs.push([k, nombreDia(k)]); }
    }
    llena(s, xs, antes);
  }
  function llenaHoras(conserva) {
    var s = f.elements.hora, k = +f.elements.dia.value || 0, xs = ratos(k), antes = conserva && s.value !== "" ? s.value : null;
    if (antes === null && k > 0 && xs.indexOf(720) >= 0) { antes = 720; }                 /* otro día: propone mediodía */
    llena(s, xs.map(function (m) { return [m, hora(m)]; }), antes);
  }
  function mensaje() {
    var en = idioma === "en", L = [], mas = campo("que"), nom = campo("nombre"), dia = f.elements.dia, h = f.elements.hora;
    L.push(en ? "Hi! I'd like to order to go:" : "Hola, quiero pedir para llevar:");
    orden.forEach(function (id) { L.push(lleva[id] + " × " + POR[id][en ? "en" : "es"]); });
    if (mas) { L.push((en ? "Note: " : "Nota: ") + mas); }
    if (dia.value !== "" && h.value !== "") {
      var cu = nombreDia(+dia.value, true); cu = en ? cu : cu.charAt(0).toLowerCase() + cu.slice(1);
      L.push(((en ? "Pickup: " : "Paso por él: ") + cu + ", " + alas(+h.value) + ".").replace(/\.\.$/, "."));
    }
    if (nom) { L.push((en ? "Name: " : "A nombre de ") + nom + (en ? "" : ".")); }
    return L.join("\n");
  }
  /* La lista se queda guardada medio día en el teléfono: si se recarga o se va a marcar, ahí sigue */
  var LISTA = "pedido-" + (T.slug || "tienda");
  function guarda() { try { if (orden.length) { localStorage.setItem(LISTA, JSON.stringify({ t: Date.now(), l: orden.map(function (id) { return [POR[id].es, lleva[id]]; }) })); } else { localStorage.removeItem(LISTA); } } catch (e) {} }
  function recupera() {
    try {
      var g = JSON.parse(localStorage.getItem(LISTA) || "null");
      if (!g || Date.now() - g.t > 432e5) { return; }
      g.l.forEach(function (x) { var m = MENU.filter(function (q) { return q.es === x[0]; })[0]; if (m && !lleva[m.id] && x[1] > 0) { orden.push(m.id); lleva[m.id] = Math.min(99, +x[1] || 1); } });
    } catch (e) {}
  }
  function pon1(id, n) {
    n = Math.max(0, Math.min(99, n));
    if (n && !lleva[id]) { orden.push(id); }
    if (!n) { orden = orden.filter(function (x) { return x !== id; }); }
    var subio = n > (lleva[id] || 0);
    if (n) { lleva[id] = n; } else { delete lleva[id]; }
    guarda();
    var av = $("#pedidoAviso"), en = idioma === "en";
    if (av) { av.textContent = (subio ? (en ? "Added: " : "Agregado: ") : (en ? "Removed: " : "Quitado: ")) + POR[id][en ? "en" : "es"]; }
    vista();
  }
  function vista() {
    if (!f) { return; }
    var en = idioma === "en", n = piezas(), foco = d.activeElement, enLista = foco && lista.contains(foco) ? [foco.getAttribute("data-suma") ? "data-suma" : "data-resta", foco.getAttribute("data-suma") || foco.getAttribute("data-resta")] : null;
    var diaAntes = f.elements.dia.value; llenaDias(); llenaHoras(f.elements.dia.value === diaAntes);
    /* el menú: cuántos lleva cada cosa */
    $$(".mas").forEach(function (m) {
      var b = $("[data-suma]", m), c = b && lleva[b.getAttribute("data-suma")];
      if (!b) { c = $$(".op", m.parentNode).reduce(function (a, o) { return a + (lleva[o.getAttribute("data-suma")] || 0); }, 0); m.classList.toggle("lleva", !!c); return; }
      m.classList.toggle("lleva", !!c); $(".mas__n", m).textContent = c || 0;
    });
    $$(".op").forEach(function (o) { var c = lleva[o.getAttribute("data-suma")]; o.classList.toggle("lleva", !!c); $("b", o).textContent = c ? "× " + c : ""; });
    /* la lista del pedido */
    lista.innerHTML = "";
    orden.forEach(function (id) {
      var m = POR[id], li = d.createElement("li"), nom = m[en ? "en" : "es"];
      li.innerHTML = '<span class="lin__n"></span><span class="lin__p"></span><div class="mas lleva"><button type="button" class="mas__r" data-resta="' + id + '">&minus;</button><b class="mas__n">' + lleva[id] + '</b><button type="button" class="mas__b" data-suma="' + id + '"><i aria-hidden="true">+</i></button></div>';
      $(".lin__n", li).textContent = nom; $(".lin__p", li).textContent = m.n ? dinero(m.n * lleva[id]) : "";
      $(".mas__r", li).setAttribute("aria-label", (en ? "Remove one: " : "Quitar uno: ") + nom); $(".mas__b", li).setAttribute("aria-label", (en ? "Add one: " : "Agregar otro: ") + nom);
      lista.appendChild(li);
    });
    if (enLista) { var otra = $("[" + enLista[0] + '="' + enLista[1] + '"]', lista) || $("button", lista); if (otra) { otra.focus(); } }
    $("#pedidoVacio").hidden = n > 0; lista.hidden = !n;
    /* total; si algo no trae precio, se suma lo demás y se dice qué falta */
    var tot = $("#pedidoTotal"), todos = n > 0 && orden.every(function (id) { return POR[id].n; });
    var falta = n > 0 && !todos; tot.hidden = !n; tot.classList.toggle("caja__total--sin", falta);
    if (falta) {
      var suma = orden.reduce(function (a, id) { return a + (POR[id].n || 0) * lleva[id]; }, 0);
      var sin = orden.filter(function (id) { return !POR[id].n; }).map(function (id) { return POR[id][en ? "en" : "es"]; }).join(", ");
      if (suma) {
        tot.innerHTML = "<span>" + (en ? "So far, before tax" : "Van, sin impuestos") + "</span><b>" + dinero(suma) + "</b><small></small>";
        $("small", tot).textContent = (en ? "Ask the price when you call: " : "Pregunta el precio al llamar: ") + sin + ".";
      } else { tot.textContent = en ? "The store will confirm the total." : "El total te lo confirma la tienda."; }
    }
    if (todos) { tot.innerHTML = "<span>" + (en ? "Total before tax" : "Total sin impuestos") + "</span><b>" + dinero(orden.reduce(function (a, id) { return a + POR[id].n * lleva[id]; }, 0)) + "</b>"; }
    /* avisos y accesos */
    var solo = conDias()[0];
    if (solo) { var ds = POR[solo].dias, D = en ? DIAS.en : DIAS.es; di(en ? "Weekend food is only ready from " + D[ds[0]] + " to " + D[ds[ds.length - 1]] + "." : "La comida del fin de semana sale solo de " + D[ds[0]] + " a " + D[ds[ds.length - 1]] + "."); }
    else {
      var fecha = "", fv = f.elements.dia.value;
      try { fecha = fv === "" ? "" : new Intl.DateTimeFormat("en-US", { timeZone: T.zona || "America/Chicago", month: "numeric", day: "numeric" }).format(new Date(Date.now() + fv * 864e5)); } catch (e) {}
      if (n && ["12/24", "12/25", "12/31", "1/1", "7/4"].indexOf(fecha) >= 0) { di(en ? "It is a holiday: ask about store hours when you call." : "Es día festivo: pregunta el horario al llamar."); }
      else if (orden.some(function (id) { return POR[id].antes; })) { di(en ? "For trays, ask how many days ahead to order." : "Para las charolas, pregunta con cuántos días hay que pedirlas."); }
      else if (n || campo("que")) { di(""); }
    }
    var cn = $(".cortina__n"); if (cn) { cn.textContent = n; cn.hidden = !n; }
    if (flota) { $("#flotaTxt").textContent = (en ? "Your order · " : "Tu pedido · ") + n; asoma(); }
    if (cel) {
      cel.setAttribute("href", n ? "#pedido" : celInicio.href); cel.classList.toggle("lleva", n > 0);
      celInicio.txt.textContent = n ? (en ? "Your order · " : "Tu pedido · ") + n : celInicio.txt.getAttribute("data-" + idioma);
    }
    var v = $("#pedidoVista"); if (v) { v.textContent = mensaje(); }
  }
  function di(txt) { if (pista) { pista.textContent = txt; pista.hidden = !txt; } }
  /* El aviso flotante se quita cuando ya se está viendo el pedido */
  function asoma() {
    if (!flota || !f) { return; }
    var r = f.getBoundingClientRect(); flota.hidden = !piezas() || (r.top < window.innerHeight * 0.85 && r.bottom > 0);
  }
  if (f) {
    window.addEventListener("scroll", asoma, { passive: true });
    d.addEventListener("click", function (e) {
      var s = e.target.closest("[data-suma]"), r = e.target.closest("[data-resta]"), a = e.target.closest(".mas__abre");
      if (s) { pon1(s.getAttribute("data-suma"), (lleva[s.getAttribute("data-suma")] || 0) + 1); }
      else if (r) { pon1(r.getAttribute("data-resta"), (lleva[r.getAttribute("data-resta")] || 0) - 1); }
      else if (a) { var o = $(".ops", a.closest(".mas").parentNode), si = o.hidden; o.hidden = !si; a.setAttribute("aria-expanded", si ? "true" : "false"); }
    });
    f.elements.dia.addEventListener("change", function () { llenaHoras(false); vista(); });
    f.elements.hora.addEventListener("change", vista); f.addEventListener("input", vista);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!piezas() && !campo("que")) { di(idioma === "en" ? "Add something from the menu first." : "Primero agrega algo del menú."); return; }
      if (!llega) { return; }
      if (T.sms) { location.href = "sms:" + T.sms + "?&body=" + encodeURIComponent(mensaje()); return; }
      vista(); llega.hidden = false; llega.focus({ preventScroll: true });
      llega.scrollIntoView({ block: "center", behavior: quieto ? "auto" : "smooth" });
    });
  }

  /* ---------- Arranque ---------- */
  if (f) { recupera(); }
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
