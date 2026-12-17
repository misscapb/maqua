(function () {
  'use strict';
  var API = (window.MAQUA_API_URL || '').trim();
  var DEMO = !API;
  var lista = [];
  var imagen = ''; // la foto ya reducida, lista para mandar
  function $(id) { return document.getElementById(id); }
  function decir(texto, cls) { var m = $('mensaje'); m.textContent = texto; m.className = cls || ''; }

  function cargar() {
    var url = DEMO ? 'inventario_demo.json' : API + '?vista=inventario';
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      lista = d.inventario || [];
      var sel = $('formulario').apoyo;
      sel.textContent = '';
      var o = document.createElement('option'); o.value = ''; o.textContent = 'Elige uno…'; sel.appendChild(o);
      lista.forEach(function (a, i) {
        var op = document.createElement('option');
        op.value = i;
        op.textContent = a.codigo + ' · ' + a.que + (a.cantidad ? ' · ' + a.cantidad : '') + (a.foto ? ' (ya tiene foto)' : '');
        sel.appendChild(op);
      });
    }).catch(function () { decir('No pudimos cargar la lista. Recarga la página.', 'error'); });
  }

  // Reduce la foto antes de mandarla: pesa menos y se le quitan los datos ocultos (como la ubicación).
  function reducir(archivo) {
    return new Promise(function (ok, mal) {
      var img = new Image();
      img.onload = function () {
        var max = 1280, e = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { mal(new Error('foto')); };
      img.src = URL.createObjectURL(archivo);
    });
  }

  var ERRORES = {
    clave: 'La clave no es correcta.',
    foto: 'No pudimos leer esa foto. Intenta con otra.',
    no_existe: 'Ese apoyo ya no está en la lista. Recarga la página.',
    ocupado: 'Intenta de nuevo en un momento.'
  };

  document.addEventListener('DOMContentLoaded', function () {
    var f = $('formulario');
    $('aviso-demo').hidden = !DEMO;
    f.clave.value = sessionStorage.getItem('maqua_clave') || '';
    f.foto.addEventListener('change', function () {
      imagen = ''; $('vista').hidden = true; decir('');
      if (!f.foto.files[0]) return;
      reducir(f.foto.files[0]).then(function (url) {
        imagen = url; $('vista').src = url; $('vista').hidden = false;
      }).catch(function () { decir(ERRORES.foto, 'error'); });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var a = lista[f.apoyo.value];
      if (!f.clave.value || !a || !imagen) { decir('Falta la clave, elegir el apoyo o la foto.', 'error'); return; }
      $('enviar').disabled = true; decir('Subiendo…');
      var peticion = DEMO
        ? new Promise(function (ok) { setTimeout(function () { ok({ ok: true }); }, 400); })
        : fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ accion: 'foto', clave: f.clave.value, fila: a.fila, codigo: a.codigo, imagen: imagen }) })
            .then(function (r) { return r.json(); });
      peticion.then(function (r) {
        if (!r.ok) { decir(ERRORES[r.error] || 'Algo falló. Intenta de nuevo.', 'error'); return; }
        sessionStorage.setItem('maqua_clave', f.clave.value);
        decir('¡Listo! Foto guardada para ' + a.codigo + ' · ' + a.que + (DEMO ? ' (modo de prueba: no se guardó)' : ''), 'bien');
        f.foto.value = ''; f.apoyo.value = ''; imagen = ''; $('vista').hidden = true;
        if (!DEMO) cargar();
      }).catch(function () { decir('No hay conexión o algo falló. Intenta de nuevo.', 'error'); })
        .then(function () { $('enviar').disabled = false; });
    });
    cargar();
  });
})();
