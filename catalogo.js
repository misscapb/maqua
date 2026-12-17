(function () {
  'use strict';
  var API = (window.MAQUA_API_URL || '').trim();
  var DEMO = !API;
  var catalogo = [];
  var actual = null;
  var textoCopiar = '';
  var WA_BREN = 'https://wa.me/528180200726'; // WhatsApp público de Bren para dudas

  var F = {
    llevo_dulces_a_casa: 'Lo llevo a casa de Blanquis (col. Las Puentes, enfrente de la Prepa 7) a más tardar el 25 de diciembre a las 17 h. Te damos la dirección exacta al apuntarte',
    llevo_a_casa: 'Lo llevo a casa de Blanquis (col. Las Puentes, enfrente de la Prepa 7), cualquier día del 17 al 25 de diciembre. Te damos la dirección exacta al apuntarte',
    llevo_a_casa_dia_antes: 'Lo llevo a casa de Blanquis (col. Las Puentes, enfrente de la Prepa 7) el 25 de diciembre antes de las 5 PM. Te damos la dirección exacta al apuntarte',
    llevo_al_evento_10am: 'Lo llevo directo al lugar de la posada el 26 de diciembre a las 10 AM, para acomodar',
    llevo_al_evento: 'Lo llevo directo a la posada el 26 de diciembre a las 11 AM',
    pasen_a_recoger: 'Prefiero que pasen a recogerlo (tú nos dices dónde y cuándo)'
  };
  var TIPOS = {
    dulces: { etiqueta: 'A más tardar el 25 dic, 17 h', formas: ['llevo_dulces_a_casa', 'pasen_a_recoger'] },
    comida: { etiqueta: 'Comida', formas: ['llevo_al_evento', 'llevo_a_casa_dia_antes', 'pasen_a_recoger'] },
    no_comida: { etiqueta: 'Puedes entregarlo desde ya', formas: ['llevo_a_casa', 'llevo_al_evento', 'pasen_a_recoger'] },
    solo_evento: { etiqueta: 'Directo a la posada', formas: ['llevo_al_evento'] },
    casa_25: { etiqueta: 'A más tardar el 25 dic, 5 PM', formas: ['llevo_a_casa_dia_antes', 'pasen_a_recoger'] },
    montaje: { etiqueta: 'Directo a la posada, 10 AM', formas: ['llevo_al_evento_10am'] },
    libre: { etiqueta: 'Tú eliges', formas: ['llevo_a_casa', 'llevo_al_evento', 'pasen_a_recoger'] }
  };
  // Solo para el modo de prueba: la dirección real la manda el servidor al apuntarse.
  var DEMO_INSTR = {
    llevo_dulces_a_casa: 'Llévalo a más tardar el 25 de diciembre a las 17 h a la dirección que te mostramos aquí.',
    llevo_a_casa: 'Llévalo cualquier día del 17 al 25 de diciembre a la dirección que te mostramos aquí.',
    llevo_a_casa_dia_antes: 'Llévalo el 25 de diciembre antes de las 5 PM a la dirección que te mostramos aquí.',
    llevo_al_evento_10am: 'Llévalo directo al lugar de la posada el 26 de diciembre a las 10 AM para acomodar.',
    llevo_al_evento: 'Llévalo directo a la posada el 26 de diciembre a las 11 AM.',
    pasen_a_recoger: 'Te escribimos por WhatsApp para confirmar el día y la hora en que pasamos a recogerlo.'
  };
  var INVITA = ' ¿Quieres ayudar a armar las bolsitas? Te esperamos el 25 de diciembre en la casa después de las 17 h.';
  var ERRORES = {
    faltan_datos: 'Revisa tu nombre y cómo nos lo haces llegar.',
    agotado: 'Alguien acaba de apartar el último lugar de esto. Elige otra cosa, por favor.',
    no_existe: 'Este artículo ya no está en el catálogo.',
    ocupado: 'Hay mucha gente apuntándose. Intenta de nuevo en un momento.'
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function linea(etiqueta, valor) {
    var p = el('p', 'meta');
    p.appendChild(el('b', null, etiqueta + ': '));
    p.appendChild(document.createTextNode(valor));
    return p;
  }
  function ligaSegura(url) {
    try { var u = new URL(url); return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : ''; }
    catch (e) { return ''; }
  }

  // Algunos artículos piden que el padrino escriba algo (qué aporta, cuántas sillas, cuántas latas).
  function pregunta(a) { return a.pregunta || (a.tipo === 'libre' ? '¿Qué quieres aportar?' : ''); }

  function cargar() {
    var url = DEMO ? 'catalogo_demo.json' : API;
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error('catalogo');
      catalogo = d.catalogo;
      pintar();
    }).catch(function () {
      $('cargando').textContent = 'No pudimos cargar el catálogo. Intenta recargar la página.';
    });
  }

  function pintar() {
    $('cargando').hidden = true;
    $('aviso-demo').hidden = !DEMO;
    var cont = $('catalogo');
    cont.textContent = '';
    var secciones = [];
    catalogo.forEach(function (a) { if (secciones.indexOf(a.seccion) < 0) secciones.push(a.seccion); });
    var nav = el('nav', 'indice');
    secciones.forEach(function (s, i) {
      var a = el('a', null, s); a.href = '#cat-' + (i + 1); nav.appendChild(a);
    });
    cont.appendChild(nav);
    secciones.forEach(function (s, i) {
      var h2 = el('h2', 'seccion-titulo', s); h2.id = 'cat-' + (i + 1);
      cont.appendChild(h2);
      if (catalogo.some(function (a) { return a.seccion === s && a.tipo === 'dulces'; }))
        cont.appendChild(el('p', 'nota-seccion', 'Los dulces se entregan a más tardar el 25 de diciembre a las 17 h, que es cuando armamos las bolsitas. ¿Quieres ayudar a armarlas? Te esperamos el 25 de diciembre en la casa después de las 17 h.'));
      var grid = el('div', 'tarjetas');
      catalogo.filter(function (a) { return a.seccion === s; }).forEach(function (a) {
        var t = el('article', 'tarjeta' + (a.quedan > 0 ? '' : ' agotado'));
        var tipo = TIPOS[a.tipo] || TIPOS.no_comida;
        t.appendChild(el('span', 'etiqueta t-' + a.tipo, tipo.etiqueta));
        var h = el('h3', null, a.articulo + ' ');
        h.appendChild(el('span', 'cant', '· ' + a.cantidad));
        t.appendChild(h);
        if (a.ejemplos) t.appendChild(linea('Ejemplos', a.ejemplos));
        if (a.donde_comprar) {
          var p = linea('Dónde comprarlo', a.donde_comprar);
          var liga = ligaSegura(a.liga_compra);
          if (liga) {
            p.appendChild(document.createTextNode(' · '));
            var aa = el('a', null, 'Comprar en línea');
            aa.href = liga; aa.target = '_blank'; aa.rel = 'noopener';
            p.appendChild(aa);
          }
          t.appendChild(p);
        }
        if (a.entrega) t.appendChild(linea('Entrega', a.entrega));
        var pie = el('div', 'pie');
        pie.appendChild(el('span', 'lugares', a.quedan > 0
          ? (a.quedan === 1 ? 'Queda 1 lugar' : 'Quedan ' + a.quedan + ' lugares') + ' de ' + a.lugares
          : '¡Ya está cubierto, gracias!'));
        var b = el('button', 'boton-chico', a.quedan > 0 ? 'Me apunto' : 'Cubierto');
        b.type = 'button';
        b.disabled = a.quedan <= 0;
        b.addEventListener('click', function () { abrir(a); });
        pie.appendChild(b);
        t.appendChild(pie);
        grid.appendChild(t);
      });
      cont.appendChild(grid);
    });
  }

  function abrir(a) {
    actual = a;
    var f = $('formulario');
    f.reset();
    f.hidden = false; $('exito').hidden = true;
    $('d-error').textContent = '';
    $('d-titulo').textContent = a.articulo + ' · ' + a.cantidad;
    $('d-detalle').textContent = a.ejemplos || '';
    var fs = $('d-formas');
    while (fs.children.length > 1) fs.removeChild(fs.lastChild);
    (TIPOS[a.tipo] || TIPOS.no_comida).formas.forEach(function (op, i) {
      var l = el('label', 'opcion');
      var r = document.createElement('input');
      r.type = 'radio'; r.name = 'forma_entrega'; r.value = op; r.checked = i === 0;
      r.addEventListener('change', revisarRecoger);
      l.appendChild(r); l.appendChild(el('span', null, F[op]));
      fs.appendChild(l);
    });
    $('d-pregunta').textContent = pregunta(a);
    $('d-libre').hidden = !pregunta(a);
    f.que_aporta.placeholder = a.tipo === 'libre' ? 'Ej. 2 piñatas, 20 tamales, ayudar a servir' : '';
    revisarRecoger();
    $('dialogo').showModal();
  }

  function revisarRecoger() {
    var sel = document.querySelector('input[name=forma_entrega]:checked');
    var recoger = !!(sel && sel.value === 'pasen_a_recoger');
    $('d-recoger').hidden = !recoger;
    // El WhatsApp solo se pide si quieren recordatorio o si hay que pasar a recogerlo.
    var f = $('formulario');
    var obligatorio = recoger || f.recordatorio.checked;
    // Si solo se apunta como voluntario, el WhatsApp se ofrece pero es opcional.
    $('d-whatsapp').hidden = !(obligatorio || f.voluntario.checked);
    $('d-whatsapp-texto').textContent = obligatorio ? 'Tu WhatsApp (10 dígitos)' : 'Tu WhatsApp (opcional, para avisarte a qué hora llegar)';
  }

  function enviar(ev) {
    ev.preventDefault();
    var f = $('formulario');
    var forma = document.querySelector('input[name=forma_entrega]:checked');
    var datos = {
      id_articulo: actual.id,
      nombre: f.nombre.value.trim(),
      forma_entrega: forma ? forma.value : '',
      colonia_calle: f.colonia_calle.value.trim(),
      fecha_recoleccion: f.fecha_recoleccion.value.trim(),
      recordatorio: f.recordatorio.checked,
      voluntario: f.voluntario.checked,
      sitio_web: f.sitio_web.value,
      que_aporta: pregunta(actual) ? f.que_aporta.value.trim() : ''
    };
    var pideWa = datos.recordatorio || datos.forma_entrega === 'pasen_a_recoger';
    datos.whatsapp = (pideWa || datos.voluntario) ? f.whatsapp.value.replace(/\D/g, '').slice(-10) : '';
    if (pregunta(actual) && !datos.que_aporta) {
      $('d-error').textContent = 'Falta responder: ' + pregunta(actual);
      return;
    }
    if (!pideWa && datos.whatsapp && datos.whatsapp.length !== 10) {
      $('d-error').textContent = 'El WhatsApp debe tener 10 dígitos (o déjalo vacío).';
      return;
    }
    if (pideWa && datos.whatsapp.length !== 10) {
      $('d-error').textContent = datos.recordatorio
        ? 'Para mandarte el recordatorio necesitamos tu WhatsApp de 10 dígitos.'
        : 'Para pasar a recogerlo necesitamos tu WhatsApp de 10 dígitos.';
      return;
    }
    if (!datos.nombre ||
        (datos.forma_entrega === 'pasen_a_recoger' && (!datos.colonia_calle || !datos.fecha_recoleccion))) {
      $('d-error').textContent = ERRORES.faltan_datos + (datos.forma_entrega === 'pasen_a_recoger' ? ' Para recogerlo necesitamos la dirección y el día.' : '');
      return;
    }
    $('d-enviar').disabled = true;
    $('d-error').textContent = '';
    var peticion = DEMO
      ? new Promise(function (ok) { setTimeout(function () { ok({ ok: true, codigo: 'MQA-000', entrega: DEMO_INSTR[datos.forma_entrega] + (actual.tipo === 'dulces' ? INVITA : '') }); }, 400); })
      : fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })
          .then(function (r) { return r.json(); });
    peticion.then(function (r) {
      if (!r.ok) {
        $('d-error').textContent = ERRORES[r.error] || 'Algo falló. Intenta de nuevo.';
        if (r.error === 'agotado') cargar();
        return;
      }
      if (DEMO) actual.quedan = Math.max(0, actual.quedan - 1);
      f.hidden = true; $('exito').hidden = false;
      $('e-codigo').textContent = r.codigo;
      $('e-whatsapp').href = WA_BREN + '?text=' + encodeURIComponent('Hola, soy padrino de la posada. Mi código es ' + r.codigo + '.');
      var conQue = actual.articulo + (datos.que_aporta ? ': ' + datos.que_aporta : ' (' + actual.cantidad + ')');
      $('e-texto').textContent = 'Te apuntaste con: ' + conQue + '. ' + (r.entrega || '');
      // Copiar: la confirmación completa, para que el padrino la guarde.
      textoCopiar = 'Posada Navideña de Manos que Alimentan (26 de diciembre de 2026)\nMi código de padrino: ' + r.codigo + '\n' + $('e-texto').textContent;
      // Compartir: solo qué y el código. Sin las instrucciones, para que la dirección de entrega no ande circulando.
      $('e-compartir').href = 'https://wa.me/?text=' + encodeURIComponent('¡Ya me apunté a la Posada Navideña de Manos que Alimentan! Voy a llevar: ' + conQue + '. Mi código de padrino es ' + r.codigo + '. Tú también puedes sumarte: https://maqua.org/catalogo.html');
      $('e-copiado').textContent = '';
      if (DEMO) pintar(); else cargar();
    }).catch(function () {
      $('d-error').textContent = 'No hay conexión o algo falló. Intenta de nuevo.';
    }).then(function () { $('d-enviar').disabled = false; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('formulario').addEventListener('submit', enviar);
    $('formulario').recordatorio.addEventListener('change', revisarRecoger);
    $('formulario').voluntario.addEventListener('change', revisarRecoger);
    $('d-cancelar').addEventListener('click', function () { $('dialogo').close(); });
    $('e-cerrar').addEventListener('click', function () { $('dialogo').close(); });
    $('e-copiar').addEventListener('click', function () {
      var listo = function () { $('e-copiado').textContent = 'Copiado. Ya lo puedes pegar donde quieras.'; };
      var respaldo = function () {
        var t = document.createElement('textarea');
        t.value = textoCopiar; $('exito').appendChild(t); t.select();
        try { document.execCommand('copy'); listo(); } catch (e) { $('e-copiado').textContent = 'No se pudo copiar. Selecciona el texto y cópialo a mano.'; }
        $('exito').removeChild(t);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(textoCopiar).then(listo, respaldo);
      else respaldo();
    });
    cargar();
  });
})();
