(function () {
  'use strict';
  var API = (window.MAQUA_API_URL || '').trim();
  var DEMO = !API;
  function $(id) { return document.getElementById(id); }
  function celda(tr, texto, cls) {
    var td = document.createElement('td');
    if (cls) td.className = cls;
    td.textContent = texto || '—';
    tr.appendChild(td);
  }
  document.addEventListener('DOMContentLoaded', function () {
    $('aviso-demo').hidden = !DEMO;
    var url = DEMO ? 'inventario_demo.json' : API + '?vista=inventario';
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error('inventario');
      var cuerpo = $('apuntados');
      cuerpo.textContent = '';
      d.inventario.forEach(function (a) {
        var tr = document.createElement('tr');
        celda(tr, a.codigo);
        celda(tr, a.que);
        celda(tr, a.cantidad);
        celda(tr, a.recibido);
        celda(tr, a.estado, 'estado');
        cuerpo.appendChild(tr);
      });
      var fotos = $('fotos');
      fotos.textContent = '';
      d.inventario.forEach(function (a) {
        // Solo se aceptan fotos guardadas en el Drive del proyecto.
        if (!a.foto || a.foto.indexOf('https://drive.google.com/') !== 0) return;
        var fig = document.createElement('figure');
        var img = document.createElement('img');
        img.src = a.foto; img.loading = 'lazy'; img.alt = a.que + ' del código ' + a.codigo;
        var pie = document.createElement('figcaption');
        pie.textContent = a.codigo + ' · ' + a.que;
        fig.appendChild(img); fig.appendChild(pie); fotos.appendChild(fig);
      });
      $('sin-fotos').hidden = fotos.children.length > 0;
      $('cargando').textContent = d.inventario.length ? '' : 'Todavía no hay nadie apuntado. ¡Sé la primera persona!';
      $('cargando').hidden = d.inventario.length > 0;
    }).catch(function () {
      $('cargando').textContent = 'No pudimos cargar la lista. Intenta recargar la página.';
    });
  });
})();
