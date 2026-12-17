(function () {
  'use strict';
  // La contraseña NO está en esta página: la revisa el Apps Script (Codigo.gs), que es privado.
  var API = (window.MAQUA_API_URL || '').trim();
  var DEMO = !API;
  var sesion = null;
  var DEMO_LISTA = [
    { fila: 2, fecha: '17 dic', codigo: 'MQA-001', articulo: 'Chocolates', cantidad: '100 piezas', nombre: 'Persona de ejemplo 1', whatsapp: '', forma: 'A casa (dulces)', recordatorio: 'no', estado: 'Recibido' },
    { fila: 3, fecha: '17 dic', codigo: 'MQA-002', articulo: 'Patrocinio de sillas o mesas', cantidad: '20 sillas', nombre: 'Persona de ejemplo 2', whatsapp: '5500000000', forma: 'Directo a la posada, 10 AM', recordatorio: 'si', voluntario: 'si', estado: 'Registrado' },
    { fila: 4, fecha: '18 dic', codigo: 'MQA-003', articulo: 'Bolillos', cantidad: '60 piezas', nombre: 'Persona de ejemplo 3', whatsapp: '', forma: 'Directo a la posada', recordatorio: 'no', estado: 'Registrado' }
  ];
  var ERRORES = {
    clave: 'Usuario o contraseña incorrectos.',
    bloqueado: 'Demasiados intentos fallidos. Espera 10 minutos e intenta de nuevo.',
    no_existe: 'Ese registro ya no está. Actualiza la lista.',
    ocupado: 'Intenta de nuevo en un momento.'
  };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
  function decir(t, cls) { $('mensaje').textContent = t || ''; $('mensaje').className = cls || ''; }

  function pedir(accion, extra) {
    if (DEMO) {
      return new Promise(function (ok) {
        setTimeout(function () {
          if (accion === 'admin_cancelar') DEMO_LISTA = DEMO_LISTA.filter(function (r) { return r.fila !== extra.fila; });
          ok({ ok: true, lista: DEMO_LISTA });
        }, 300);
      });
    }
    var datos = { accion: accion, usuario: sesion.usuario, clave: sesion.clave };
    Object.keys(extra || {}).forEach(function (k) { datos[k] = extra[k]; });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json(); });
  }

  function pintar(lista) {
    $('entrada').hidden = true; $('panel').hidden = false;
    $('total').textContent = lista.length;
    var vol = {}; lista.forEach(function (r) { if (r.voluntario === 'si') vol[r.nombre + '|' + r.codigo] = 1; });
    $('voluntarios').textContent = Object.keys(vol).length;
    var cont = $('lista'); cont.textContent = '';
    if (!lista.length) cont.appendChild(el('p', null, 'Todavía no hay nadie apuntado.'));
    lista.forEach(function (r) {
      var d = el('div', 'fila');
      d.appendChild(el('h3', null, r.codigo + ' · ' + r.articulo));
      d.appendChild(el('p', null, 'Cantidad: ' + (r.cantidad || '—') + ' · Se apuntó: ' + (r.fecha || '—')));
      d.appendChild(el('p', null, 'Nombre: ' + r.nombre + (r.whatsapp ? ' · WhatsApp: ' + r.whatsapp : '') + (r.recordatorio === 'si' ? ' · Pidió recordatorio' : '')));
      if (r.voluntario === 'si') d.appendChild(el('p', 'voluntario', '🙋 Voluntario el día del evento'));
      d.appendChild(el('p', null, 'Entrega: ' + r.forma));
      var pie = el('div', 'pie');
      pie.appendChild(el('span', 'estado', r.estado));
      var b = el('button', 'borrar', 'Borrar y liberar lugar'); b.type = 'button';
      b.addEventListener('click', function () {
        if (!confirm('¿Borrar a ' + r.codigo + ' de "' + r.articulo + '"? Su lugar quedará libre.')) return;
        b.disabled = true; decir('Borrando…');
        pedir('admin_cancelar', { fila: r.fila, codigo: r.codigo }).then(function (x) {
          if (!x.ok) { decir(ERRORES[x.error] || 'Algo falló.', 'error'); b.disabled = false; return; }
          decir('Listo: se borró ' + r.codigo + ' · ' + r.articulo + ' y su lugar quedó libre.');
          pintar(x.lista);
        }).catch(function () { decir('No hay conexión o algo falló.', 'error'); b.disabled = false; });
      });
      pie.appendChild(b); d.appendChild(pie); cont.appendChild(d);
    });
  }

  function entrar() {
    decir('Cargando…');
    return pedir('admin_lista').then(function (x) {
      if (!x.ok) { sesion = null; sessionStorage.removeItem('maqua_admin'); decir(ERRORES[x.error] || 'Algo falló.', 'error'); return; }
      sessionStorage.setItem('maqua_admin', JSON.stringify(sesion));
      decir(''); pintar(x.lista);
    }).catch(function () { decir('No hay conexión o algo falló.', 'error'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('aviso-demo').hidden = !DEMO;
    $('entrada').addEventListener('submit', function (ev) {
      ev.preventDefault();
      sesion = { usuario: this.usuario.value.trim(), clave: this.clave.value };
      entrar();
    });
    $('recargar').addEventListener('click', entrar);
    $('salir').addEventListener('click', function () { sessionStorage.removeItem('maqua_admin'); location.reload(); });
    try { sesion = JSON.parse(sessionStorage.getItem('maqua_admin')); } catch (e) { sesion = null; }
    if (sesion && sesion.usuario) entrar();
  });
})();
