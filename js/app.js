// LAVADEX: pantallas y reglas
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const dinero = (c) => '$' + (c / 100).toFixed(2);
const fecha = (f) => f.split('-').reverse().join('/');
const codigo = (n) => String(n).padStart(3, '0');
const sig = (lista) => Math.max(0, ...lista.map((x) => x.id)) + 1;
const buscar = (lista, id) => lista.find((x) => x.id === Number(id));
const limpio = (s) => s.trim().replace(/\s+/g, ' ');
const mismoNombre = (a, b) => limpio(a).toLowerCase() === limpio(b).toLowerCase();
const esTelefono = (t) => /^[0-9]{7,15}$/.test(t);
const url = new URLSearchParams(location.search);
const vista = document.body.dataset.vista;
const esCedula = (c) => /^[0-9]{10}$/.test(c);
const sinTildes = (s) => limpio(String(s)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const CEDULA_MAL = 'La cédula lleva 10 números.';
const OTRA_CEDULA = 'Esa cédula o ese teléfono ya están registrados con otros datos. Revisa o corrígelos en Clientes.';

const OTRA_PERSONA = 'Este teléfono ya está registrado a nombre de otra persona.';
const DATOS_MAL = 'Los datos no son correctos. Revisa e intenta de nuevo.';
const SOLO_NUMEROS = 'El teléfono lleva solo números, de 7 a 15 dígitos.';

let db;
const leer = () => JSON.parse(localStorage.getItem(CLAVE) || 'null');
const guardar = () => localStorage.setItem(CLAVE, JSON.stringify(db));

// ---------- Sesión y permisos ----------
const sesion = () => JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
function yo() {
  const s = sesion();
  if (!s) return null;
  if (s.tipo === 'cliente') {
    const c = buscar(db.clientes, s.id);
    return c && c.clave ? { ...c, rol: 'cliente' } : null;
  }
  return buscar(db.personal, s.id) || null;
}
const PERSONAL = ['empleado', 'administrador'];
const PERMISOS = {
  'mi-cuenta': ['cliente'], 'hacer-pedido': ['cliente'], pedidos: PERSONAL, 'nuevo-pedido': PERSONAL, 'pedido-guardado': PERSONAL,
  clientes: PERSONAL, servicios: ['administrador'], personal: ['administrador'], reportes: ['administrador'],
};
const inicioDe = (rol) => (rol === 'cliente' ? 'mi-cuenta.html' : 'pedidos.html');
function abrirSesion(tipo, id, destino) {
  sessionStorage.setItem(CLAVE, JSON.stringify({ tipo, id }));
  location.href = destino;
}

// Mensaje que se muestra en la página siguiente
function irCon(destino, texto) {
  sessionStorage.setItem(CLAVE + '-aviso', texto);
  location.href = destino;
}
function avisar(texto, error = true) {
  $('#aviso').innerHTML = `<p class="mensaje ${error ? 'error' : ''}" role="alert">${esc(texto)}</p>`;
  $('#aviso').scrollIntoView({ block: 'nearest' });
}

// ---------- Piezas de pantalla ----------
const campo = (etiqueta, nombre, valor = '', extra = 'required') =>
  `<label for="c-${nombre}">${etiqueta}</label><input id="c-${nombre}" name="${nombre}" value="${esc(valor)}" ${extra}>`;
const lista = (etiqueta, nombre, opciones, actual) =>
  `<label for="c-${nombre}">${etiqueta}</label><select id="c-${nombre}" name="${nombre}">${opciones.map(([v, t]) => `<option value="${v}" ${String(v) === String(actual) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const area = (etiqueta, nombre, valor = '') => `<label for="c-${nombre}">${etiqueta}</label><textarea id="c-${nombre}" name="${nombre}" rows="2">${esc(valor)}</textarea>`;
const formulario = (tipo, campos, boton, extra = '') => `<form data-form="${tipo}">${campos}<button class="btn">${boton}</button> ${extra}</form>`;
const tabla = (titulos, filas, vacio, clase = '') =>
  `<div class="box"><table class="${clase}"><thead><tr>${titulos.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => `<td data-t="${titulos[i]}">${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${titulos.length}">${vacio}</td></tr>`}</tbody></table></div>`;
const METODOS = [['local', 'Retiro en el local'], ['domicilio', 'Entrega a domicilio']];
const DIRECCION_MAL = 'Para entregar a domicilio escribe la dirección.';
const mapa = (u) => (u ? ` <a href="https://www.google.com/maps?q=${encodeURIComponent(u)}" target="_blank" rel="noopener">Ver en el mapa</a>` : '');
const entregaDe = (p) => (p.metodo === 'domicilio' ? `A domicilio: ${esc(p.direccion)}${mapa(p.ubicacion)}` : p.metodo ? 'Retira en el local' : p.estado === LISTO ? 'Por elegir' : '—');
// Campos de entrega: la dirección solo aparece si es a domicilio
function camposEntrega(p) {
  const casa = p.metodo === 'domicilio';
  return `<label for="m-${p.id}">¿Cómo se entrega?</label><select id="m-${p.id}" name="metodo">${METODOS.map(([v, t]) => `<option value="${v}" ${v === p.metodo ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <div class="domicilio" ${casa ? '' : 'hidden'}><label for="d-${p.id}">Dirección y referencia</label><input id="d-${p.id}" name="direccion" value="${esc(p.direccion)}" maxlength="160" ${casa ? 'required' : ''}>
    <input type="hidden" name="ubicacion" value="${esc(p.ubicacion)}"><button type="button" class="btn claro" data-accion="ubicar">Guardar ubicación actual (opcional)</button>
    <p class="ayuda ubicado" aria-live="polite">${p.ubicacion ? 'Ubicación guardada.' + mapa(p.ubicacion) : 'Úsalo solo si estás en el lugar de entrega.'}</p></div>`;
}
const datosEntrega = (v) => (v.metodo === 'domicilio'
  ? { metodo: 'domicilio', direccion: limpio(v.direccion), ubicacion: v.ubicacion }
  : { metodo: 'local', direccion: '', ubicacion: '' });
const faltaDireccion = (v) => v.metodo === 'domicilio' && !limpio(v.direccion);
// Fases de cada pedido: solo planchado no pasa por lavado ni secado
function ruta(p) {
  const plancha = p.detalles.some((d) => /planchado/i.test(d.nombre));
  const lava = p.detalles.some((d) => !/^planchado/i.test(d.nombre));
  return [0, ...(lava ? [1, 2] : []), ...(plancha ? [3] : []), LISTO, ENTREGADO];
}
// Cada servicio del pedido avanza por separado
const rutaDe = (d) => ruta({ detalles: [d] });
const hasta = (d, estado) => Math.max(...rutaDe(d).filter((i) => i <= Math.min(estado, LISTO)));
const estadoPrenda = (d, p) => d.estado ?? hasta(d, p.estado);
const tag = (e) => `<span class="tag e${e}">${ESTADOS[e]}</span>`;
const estadoDe = (p) => {
  if (p.porConfirmar) return '<span class="tag e1">Por confirmar</span>';
  const empezado = p.estado < LISTO && p.detalles.some((d) => estadoPrenda(d, p) > 0);
  return empezado ? '<span class="tag e1">En proceso</span>' : tag(p.estado);
};
const enLocal = () => db.pedidos.filter((p) => !p.porConfirmar);
const cambio = (p) => (p.original && p.original !== p.entrega ? (p.entrega > p.original ? 'Atrasado' : 'Adelantado') : '');
const marca = (p) => (cambio(p) ? ` <span class="tag ${cambio(p)}">${cambio(p)}</span>` : '');
const pago = (p) => (p.pagado ? 'Pagado' : 'Por pagar');
const PAGOS = [['no', 'Por pagar'], ['si', 'Pagado']];
const tarjeta = (s, extra = '') => `<div class="card servicio" data-id="${s.id}" data-nombre="${esc(s.nombre)}"><img src="${s.icono || LOGO}" alt=""><b>${esc(s.nombre)}</b><p>${dinero(s.precio)} por prenda</p>${extra}</div>`;
const renglones = (p) => `<ul class="prendas">${p.detalles.map((d) => `<li><span>${esc(d.nombre)} × ${d.cantidad}</span><b>${dinero(d.precio * d.cantidad)}</b></li>`).join('')}</ul>`;
const pasos = (p) => p.detalles.map((d) => {
  const actual = p.estado === ENTREGADO ? ENTREGADO : estadoPrenda(d, p);
  return `<h3 class="prenda">${esc(d.nombre)} × ${d.cantidad}: ${ESTADOS[actual]}</h3><div class="steps">${rutaDe(d).map((i) => `<div class="${i <= actual ? 'ok' : ''}"><img src="${ARTE[i]}" alt="">${ESTADOS[i]}</div>`).join('')}</div>`;
}).join('');
const tarjetasEstado = (clase = '') => `<div class="stats">${ESTADOS.map((n, i) => `<div class="st ${clase} e${i}"><img src="${ARTE[i]}" alt=""><div><b>${enLocal().filter((p) => p.estado === i).length}</b>${n}</div></div>`).join('')}</div>`;

// El cliente elige cómo recibirlo solo cuando el pedido está listo
function entregaCliente(p, propio) {
  if (p.estado === LISTO && propio) return `<div class="elegir"><h3>Tu pedido está listo</h3><p>${p.metodo ? entregaDe(p) : 'Elige cómo quieres recibirlo.'}</p>${formulario('entrega', `<input type="hidden" name="id" value="${p.id}">` + camposEntrega(p), p.metodo ? 'Cambiar entrega' : 'Confirmar entrega')}</div>`;
  if (p.estado === LISTO && !p.metodo) return '<p class="mensaje">Está listo. Retíralo en el local o entra a tu cuenta para pedir entrega a domicilio. Sin cuenta, avisa al local.</p>';
  if (!p.metodo) return '';
  return `<p>${propio ? entregaDe(p) : METODOS[p.metodo === 'domicilio' ? 1 : 0][1]}</p>`;
}
function pedidoCliente(p, propio) {
  const aviso = cambio(p) && p.estado < ENTREGADO ? `<div class="cambio ${cambio(p)}"><b>Tu pedido se ${cambio(p) === 'Atrasado' ? 'atrasó' : 'adelantó'}.</b> Antes: ${fecha(p.original)}. Nueva fecha de entrega: ${fecha(p.entrega)}.${p.motivo ? ' Motivo: ' + esc(p.motivo) : ''}</div>` : '';
  const texto = sinTildes([codigo(p.id), p.porConfirmar ? 'por confirmar' : ESTADOS[p.estado], fecha(p.entrega), ...p.detalles.map((d) => d.nombre)].join(' '));
  const espera = p.porConfirmar ? '<p class="mensaje">Lleva tu ropa al local con este código para confirmar el pedido.</p>' : '';
  return `<article class="box pedido" data-buscar="${esc(texto)}"><div class="top"><h2>Pedido ${codigo(p.id)}</h2>${estadoDe(p)}</div>${p.estado < ENTREGADO && !p.porConfirmar ? pasos(p) : ''}${espera}${aviso}
    <div class="datos">${[['Fecha de entrega', fecha(p.entrega)], ['Total', dinero(p.total)], ['Pago', pago(p)]].map(([t, v]) => `<div class="dato"><small>${t}</small><b>${v}</b></div>`).join('')}</div>${entregaCliente(p, propio)}${renglones(p)}</article>`;
}

// ---------- Pantallas ----------
const acceso = (titulo, cuerpo) => `<section class="box acceso"><h1>${titulo}</h1>${cuerpo}</section>`;
const formIngreso = () => formulario('ingresar', campo('Nombre de usuario', 'usuario', '', 'autocomplete="username" required') + campo('Contraseña', 'clave', '', 'type="password" required'), 'Entrar') + '<p>¿Aún no tienes cuenta? <a href="registro.html">Crea tu cuenta</a></p>';

const VISTAS = {
  index: () => `<section class="hero"><div><h1>Tu ropa limpia, sin complicaciones</h1><p>Lavamos, secamos y planchamos. Mira desde tu cuenta cómo va tu pedido.</p><a class="btn" href="#consulta">Consultar mi pedido</a></div><img class="banner" src="img/banner.webp" alt="Lavadora y toallas dobladas"></section>
    <section class="box" id="consulta"><h2>Consulta tu pedido</h2>${formulario('consultar', campo('Código del pedido. Si lo perdiste, tu cédula o nombre completo', 'dato', '', 'maxlength="100" autocomplete="off" required'), 'Buscar')}</section>
    <div id="resultado" aria-live="polite"></div>
    <section id="servicios"><h2>Lo que ofrecemos</h2><div class="cards">${db.servicios.map((s) => tarjeta(s)).join('')}</div></section>
    <section><h2>¿Cómo funciona?</h2><div class="cards info">${[['recibido', '1. Deja tu ropa', 'Tráela al local, o pide antes desde tu cuenta, y recibe tu código.'], ['lavado', '2. La procesamos', 'Lavamos, secamos y planchamos según tu pedido.'], ['listo', '3. Está lista', 'Consúltalo en esta página o en tu cuenta.'], ['entregado', '4. Recíbela', 'Retírala en el local o recíbela en tu domicilio.']].map(([i, t, x]) => `<article class="card"><img src="img/${i}.webp" alt=""><h3>${t}</h3><p>${x}</p></article>`).join('')}</div></section>
    <section class="box"><h2>Preguntas frecuentes</h2>${[['¿Necesito una cuenta?', 'No. En el local registramos tu pedido y lo consultas aquí. Con cuenta puedes hacer pedidos desde la web.'], ['¿Puedo pedir en línea o a domicilio?', 'Con una cuenta puedes hacer el pedido en línea. Cuando esté lista, puedes retirarla en el local o pedir entrega a domicilio.'], ['¿Dónde pago?', 'En el local. No se cobra en línea.'], ['¿Puede cambiar la fecha de entrega?', 'Sí, puede atrasarse o adelantarse. Verás la fecha nueva al consultar tu pedido.']].map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}</section>
    ${yo() ? '' : '<p style="text-align:center"><a href="login.html">Acceso del personal</a></p>'}`,

  ingresar: () => acceso('Mi cuenta', formIngreso()),
  login: () => acceso('Acceso del personal', formulario('login', campo('Usuario', 'usuario') + campo('Contraseña', 'clave', '', 'type="password" required'), 'Entrar')),
  registro: () => acceso('Crea tu cuenta', formulario('registro', campo('Nombre completo', 'nombre') + campo('Cédula (10 dígitos)', 'cedula', '', 'inputmode="numeric" pattern="[0-9]{10}" maxlength="10" required') + campo('Teléfono', 'telefono', '', 'type="tel" pattern="[0-9]{7,15}" maxlength="15" required') + campo('Correo electrónico', 'correo', '', 'type="email" autocomplete="email" required') + campo('Fecha de nacimiento', 'nacimiento', '', 'type="date" required') + campo('Nombre de usuario', 'usuario', '', 'autocomplete="username" maxlength="30" required') + campo('Contraseña (mínimo 6 caracteres)', 'clave', '', 'type="password" minlength="6" required') + '<label class="acepto"><input type="checkbox" name="acepto" required> Acepto que LAVADEX guarde mis datos</label>', 'Crear cuenta') + '<p>¿Ya tienes cuenta? <a href="ingresar.html">Entra aquí</a></p>'),

  'mi-cuenta': () => {
    const u = yo();
    const mios = db.pedidos.filter((p) => p.cliente === u.id).reverse(); // solo los suyos
    const camino = mios.filter((p) => p.estado < ENTREGADO), antes = mios.filter((p) => p.estado === ENTREGADO);
    return `<div class="top"><div><h1>Hola, ${esc(u.nombre)}</h1><p>Tienes ${mios.length} pedido${mios.length === 1 ? '' : 's'}.</p></div><a class="btn" href="hacer-pedido.html">+ Hacer pedido</a></div>
      ${mios.length ? '<label for="mis-buscar" class="oculto">Buscar en mis pedidos</label><input id="mis-buscar" class="buscador" type="search" placeholder="Buscar por código, servicio, estado o fecha"><p id="sin-resultados" class="box" hidden>Ningún pedido coincide.</p>' : ''}
      ${camino.map((p) => pedidoCliente(p, true)).join('') || `<div class="box">${mios.length ? 'No tienes pedidos en camino.' : 'Todavía no hay pedidos.'}</div>`}
      ${antes.length ? '<h3 class="sub">Pedidos anteriores</h3>' + antes.map((p) => pedidoCliente(p, true)).join('') : ''}
      <section class="box datos-mios" id="datos"><h2>Mis datos</h2>${formulario('mis-datos', campo('Nombre', 'nombre', u.nombre) + campo('Cédula', 'cedula', u.cedula, 'inputmode="numeric" maxlength="10" required') + campo('Teléfono', 'telefono', u.telefono) + campo('Contraseña nueva (opcional)', 'clave', '', 'type="password" minlength="6"'), 'Guardar')}</section>`;
  },

  pedidos: () => {
    const p = buscar(db.pedidos, url.get('editar'));
    const editor = p ? `<section class="box"><h2>Editar pedido ${codigo(p.id)}</h2><p>${esc(buscar(db.clientes, p.cliente).nombre)}</p>${formulario('editar-pedido',
      lista('Estado', 'estado', ruta(p).map((i) => [i, ESTADOS[i]]), p.estado) + campo('Fecha de entrega', 'entrega', p.entrega, `type="date" min="${p.ingreso}" required`) + (p.estado >= LISTO ? camposEntrega(p) : '') + campo('Total ($)', 'total', (p.total / 100).toFixed(2), 'type="number" min="0" step="0.01" required') + lista('Pago', 'pago', PAGOS, p.pagado ? 'si' : 'no') + area('Observaciones', 'obs', p.obs) + campo('Motivo si cambia la fecha (lo verá el cliente)', 'motivo', p.motivo, 'maxlength="120"'),
      'Guardar', '<a class="btn claro" href="pedidos.html">Cancelar</a>')}<p><button type="button" class="btn red" data-accion="eliminar-pedido" data-id="${p.id}">Eliminar pedido</button></p></section>` : '';
    const nuevos = db.pedidos.filter((x) => x.porConfirmar).length;
    return `<div class="top"><h1>Pedidos</h1><a class="btn" href="nuevo-pedido.html">+ Nuevo pedido</a></div>${tarjetasEstado()}${nuevos ? `<p class="mensaje">Pedidos en línea por confirmar: ${nuevos}</p>` : ''}
      <label for="filtro" class="oculto">Buscar pedido</label><input id="filtro" placeholder="Buscar por cliente, cédula o código"><br><br><div class="${p ? 'lado' : ''}"><div id="lista">${listaPedidos('')}</div>${editor}</div>`;
  },

  'nuevo-pedido': () => `<h1>Nuevo pedido</h1><div class="lado mitades">${catalogo()}
    <div class="box"><h2>Canasta</h2><ul class="prendas" id="canasta"></ul><p class="total">Total <b id="total"></b></p>${formulario('pedido',
      `<label for="registrado">Cliente ya registrado (opcional)</label><select id="registrado"><option value="">Cliente nuevo</option>${db.clientes.map((c) => `<option value="${c.id}">${esc(c.nombre)}, ${esc(c.cedula || c.telefono)}${c.usuario ? ' (con cuenta)' : ''}</option>`).join('')}</select>` +
      campo('Cliente', 'nombre', '', 'maxlength="100" required') + campo('Cédula', 'cedula', '', 'inputmode="numeric" maxlength="10" required') + campo('Teléfono', 'telefono', '', 'inputmode="numeric" required') + campo('Fecha de entrega', 'entrega', '', `type="date" min="${hoy()}" required`) + lista('Pago', 'pago', PAGOS, 'no') + area('Observaciones', 'obs'), 'Guardar pedido')}</div></div>`,


  'hacer-pedido': () => `<h1>Hacer pedido</h1><div class="lado mitades">${catalogo()}
    <div class="box"><h2>Canasta</h2><ul class="prendas" id="canasta"></ul><p class="total">Total <b id="total"></b></p>${formulario('pedido-web',
      campo('¿Para cuándo lo necesitas?', 'entrega', '', `type="date" min="${diaMas(1)}" required`) + area('Observaciones', 'obs'), 'Enviar pedido')}<p class="ayuda">El local confirma el pedido cuando entregas tu ropa. Se paga en el local.</p></div></div>`,

  'pedido-guardado': () => {
    const p = buscar(db.pedidos, url.get('id'));
    if (!p) return acceso('Pedido no encontrado', '<a class="btn" href="pedidos.html">Ver pedidos</a>');
    return `<section class="box acceso guardado"><img class="big" src="img/guardado.png" alt=""><h1>Pedido guardado</h1><p>Entrega este código al cliente:</p><p class="codigo">${codigo(p.id)}</p>${renglones(p)}<p class="total">Total <b>${dinero(p.total)}</b></p><a class="btn" href="pedidos.html">Ver pedidos</a> <a class="btn claro" href="nuevo-pedido.html">Registrar otro</a></section>`;
  },

  clientes: () => {
    const c = buscar(db.clientes, url.get('editar'));
    return `<h1>Clientes</h1><div class="lado"><div><div class="filtros"><label for="cli-buscar" class="oculto">Buscar cliente</label><input id="cli-buscar" type="search" placeholder="Buscar por nombre, cédula o teléfono"><label for="cli-tipo" class="oculto">Mostrar</label><select id="cli-tipo"><option value="">Todos</option><option value="web">Registrados en la web</option><option value="local">Sin cuenta</option></select></div><div id="cli-lista">${listaClientes('', '')}</div></div>
      <section class="box"><h2>${c ? 'Editar cliente' : 'Nuevo cliente'}</h2>${formulario('cliente', campo('Nombre', 'nombre', c?.nombre, 'maxlength="100" required') + campo('Cédula', 'cedula', c?.cedula, 'inputmode="numeric" maxlength="10" required') + campo('Teléfono', 'telefono', c?.telefono, 'inputmode="numeric" required'), 'Guardar', c ? '<a class="btn claro" href="clientes.html">Cancelar</a>' : '')}
      ${c ? `<button type="button" class="btn red" data-accion="eliminar-cliente" data-id="${c.id}">Eliminar cliente</button>` : ''}</section></div>`;
  },

  servicios: () => {
    const s = buscar(db.servicios, url.get('editar'));
    return `<h1>Servicios y precios</h1><div class="lado">${tabla(['Ícono', 'Nombre', 'Categoría', 'Precio', ''], db.servicios.map((x) => [`<img class="mini-ico" src="${x.icono || LOGO}" alt="">`, esc(x.nombre), CATEGORIAS[x.cat], dinero(x.precio), `<a class="btn claro" href="servicios.html?editar=${x.id}">Editar</a>`]), 'Todavía no hay servicios.')}
      <section class="box"><h2>${s ? 'Editar servicio' : 'Nuevo servicio'}</h2>${s ? `<img class="big" src="${s.icono || LOGO}" alt="Ícono actual">` : ''}${formulario('servicio', campo('Nombre', 'nombre', s?.nombre, 'maxlength="60" required') + lista('Categoría', 'cat', CATEGORIAS.map((n, i) => [i, n]), s?.cat) + campo('Precio por prenda ($)', 'precio', s ? (s.precio / 100).toFixed(2) : '', 'type="number" min="0" step="0.01" required') + campo('Ícono (PNG, opcional)', 'icono', '', 'type="file" accept="image/png"'), 'Guardar', s ? '<a class="btn claro" href="servicios.html">Cancelar</a>' : '')}
      ${s ? `<button type="button" class="btn red" data-accion="eliminar-servicio" data-id="${s.id}">Eliminar servicio</button>` : ''}</section></div>`;
  },

  personal: () => {
    const u = buscar(db.personal, url.get('editar'));
    return `<h1>Personal</h1><div class="lado">${tabla(['Nombre', 'Usuario', 'Rol', ''], db.personal.map((x) => [esc(x.nombre), esc(x.usuario), x.rol === 'administrador' ? 'Administrador' : 'Empleado', `<a class="btn claro" href="personal.html?editar=${x.id}">Editar</a>`]), '')}
      <section class="box"><h2>${u ? 'Editar cuenta' : 'Nueva cuenta'}</h2>${formulario('cuenta', campo('Nombre', 'nombre', u?.nombre) + campo('Usuario', 'usuario', u?.usuario) + campo(u ? 'Contraseña nueva (opcional)' : 'Contraseña', 'clave', '', `type="password" minlength="6" ${u ? '' : 'required'}`) + lista('Rol', 'rol', [['empleado', 'Empleado'], ['administrador', 'Administrador']], u?.rol), 'Guardar', u ? '<a class="btn claro" href="personal.html">Cancelar</a>' : '')}</section></div>`;
  },

  reportes: () => {
    const suma = (l) => l.reduce((a, p) => a + p.total, 0), firmes = enLocal();
    const dineros = [['Cobrado', suma(firmes.filter((p) => p.pagado)), 4], ['Por cobrar', suma(firmes.filter((p) => !p.pagado)), 1], ['Total en pedidos', suma(firmes), 0]];
    return `<div class="top"><div><h1>Reportes</h1><p>Ingresos y estado de los pedidos</p></div></div><h3 class="sub">Ingresos</h3><div class="stats">${dineros.map(([t, v, c]) => `<div class="st e${c}"><div><b>${dinero(v)}</b>${t}</div></div>`).join('')}</div><h3 class="sub">Pedidos por estado</h3>${tarjetasEstado('col')}`;
  },
};

const catalogo = () => `<section><label for="buscar" class="oculto">Buscar servicio</label><input id="buscar" placeholder="Buscar servicio">
    <div class="cards">${db.servicios.map((s) => tarjeta(s, `<button type="button" class="btn" data-accion="agregar" data-id="${s.id}">Agregar</button>`)).join('') || '<p>No hay servicios.</p>'}</div></section>`;

function listaClientes(q, tipo) {
  q = sinTildes(q);
  const filas = db.clientes
    .filter((c) => (!tipo || (tipo === 'web') === Boolean(c.usuario)) && sinTildes(`${c.nombre} ${c.cedula || ''} ${c.telefono}`).includes(q))
    .map((c) => [esc(c.nombre), esc(c.cedula || 'Falta'), esc(c.telefono), c.usuario ? 'Sí: ' + esc(c.usuario) : 'No', db.pedidos.filter((p) => p.cliente === c.id).length, `<a class="btn claro" href="clientes.html?editar=${c.id}">Editar</a>`]);
  return tabla(['Nombre', 'Cédula', 'Teléfono', 'Cuenta web', 'Pedidos', ''], filas, 'Ningún cliente coincide.', 'apilada');
}

function listaPedidos(q) {
  q = q.trim().toLowerCase();
  const filas = [...db.pedidos].reverse()
    .map((p) => ({ p, c: buscar(db.clientes, p.cliente) }))
    .filter(({ p, c }) => !q || sinTildes(c.nombre).includes(sinTildes(q)) || (c.cedula || '').includes(q) || (/^\d+$/.test(q) && p.id === Number(q)))
    .map(({ p, c }) => [codigo(p.id), esc(c.nombre), p.detalles.map((d, i) => {
      const actual = estadoPrenda(d, p), sigue = rutaDe(d)[rutaDe(d).indexOf(actual) + 1];
      const boton = !p.porConfirmar && p.estado < LISTO && actual < LISTO ? ` <button type="button" class="btn" data-accion="prenda" data-id="${p.id}" data-i="${i}" data-desde="${actual}">Marcar ${ESTADOS[sigue].toLowerCase()}</button>` : '';
      return `${esc(d.nombre)} × ${d.cantidad}${p.estado < LISTO ? ` (${ESTADOS[actual].toLowerCase()})` : ''}${boton}`;
    }).join('<br>'), fecha(p.entrega) + marca(p), entregaDe(p), dinero(p.total), estadoDe(p), pago(p),
      (p.porConfirmar ? `<button type="button" class="btn" data-accion="confirmar" data-id="${p.id}">Confirmar recepción</button> ` : p.estado === LISTO ? `<button type="button" class="btn" data-accion="avanzar" data-id="${p.id}" data-desde="${p.estado}">Marcar entregado</button> ` : '') + (p.estado === LISTO ? `<a class="btn" href="pedidos.html?editar=${p.id}">Registrar entrega</a> ` : '') + `<a class="btn claro" href="pedidos.html?editar=${p.id}">Editar</a>`]);
  return tabla(['Código', 'Cliente', 'Servicios', 'Fecha', 'Entrega', 'Total', 'Estado', 'Pago', 'Acciones'], filas, q ? 'Ningún pedido coincide con la búsqueda.' : 'Todavía no hay pedidos.', 'apilada');
}

// ---------- Menú ----------
function menu() {
  const u = yo();
  const item = (archivo, texto, icono) => `<li><a href="${archivo}.html" class="${archivo === vista ? 'on' : ''}"><img class="ni" src="img/icono-${icono}.webp" alt="">${texto}</a></li>`;
  document.body.dataset.pagina = u ? 'interna' : 'publica';
  if (!u) {
    $('#marco').innerHTML = `<header class="barra"><div class="marca"><img src="${LOGO}" alt="" width="48"><span>LAVADEX</span></div><nav aria-label="Principal"><ul><li><a href="index.html">Inicio</a></li><li><a href="index.html#servicios">Servicios</a></li><li><a href="index.html#consulta">Consultar pedido</a></li><li><a href="ingresar.html">Mi cuenta</a></li>${vista === 'ingresar' ? '' : '<li><a href="registro.html">Crea tu cuenta</a></li>'}</ul></nav></header>`;
    return;
  }
  let items = u.rol === 'cliente' ? item('mi-cuenta', 'Mis pedidos', 'pedidos') + item('hacer-pedido', 'Hacer pedido', 'procesos') + '<li><a href="mi-cuenta.html#datos"><img class="ni" src="img/icono-clientes.webp" alt="">Mis datos</a></li>'
    : item('pedidos', 'Pedidos', 'pedidos') + item('nuevo-pedido', 'Nuevo pedido', 'procesos') + item('clientes', 'Clientes', 'clientes');
  if (u.rol === 'administrador') items += item('servicios', 'Servicios', 'servicios') + item('personal', 'Personal', 'configuracion') + item('reportes', 'Reportes', 'reportes');
  $('#marco').innerHTML = `<aside><div class="marca"><img src="${LOGO}" alt="" width="64"><span>LAVADEX</span></div><nav aria-label="Principal"><ul>${items}<li><button type="button" data-accion="salir"><img class="ni" src="img/icono-salir.webp" alt="">Salir</button></li></ul></nav></aside>`;
  $('#quien').hidden = false;
  $('#quien').innerHTML = `<strong>${esc(u.nombre)}${u.rol === 'cliente' ? '' : ' · ' + (u.rol === 'administrador' ? 'Administrador' : 'Empleado')}</strong>`;
}

// ---------- Canasta ----------
const canasta = new Map();
const totalCanasta = () => [...canasta].reduce((a, [id, n]) => a + buscar(db.servicios, id).precio * n, 0);
function pintarCanasta() {
  if (!$('#canasta')) return;
  const boton = (texto, id, n, nombre) => `<button type="button" class="mini" data-accion="cantidad" data-id="${id}" data-n="${n}"${texto === nombre ? '' : ` aria-label="${nombre}"`}>${texto}</button>`;
  $('#canasta').innerHTML = [...canasta].map(([id, n]) => {
    const s = buscar(db.servicios, id);
    return `<li><span>${esc(s.nombre)}</span><span class="cantidad">${boton('−', id, n - 1, 'Disminuir')}<b>${n}</b>${boton('+', id, n + 1, 'Aumentar')}${boton('Quitar', id, 0, 'Quitar')}</span><b>${dinero(s.precio * n)}</b></li>`;
  }).join('') || '<li>Agrega al menos un servicio.</li>';
  $('#total').textContent = dinero(totalCanasta());
}

// ---------- Botones ----------
function pintar() {
  menu();
  $('#vista').innerHTML = VISTAS[vista]();
  pintarCanasta();
}
const ACCIONES = {
  salir: () => { sessionStorage.removeItem(CLAVE); location.href = 'index.html'; },
  agregar: ({ id }) => { canasta.set(Number(id), Math.min((canasta.get(Number(id)) || 0) + 1, 100)); pintarCanasta(); },
  cantidad: ({ id, n }) => { if (+n < 1) canasta.delete(+id); else canasta.set(+id, Math.min(+n, 100)); pintarCanasta(); },
  prenda: ({ id, i, desde }) => {
    const p = buscar(db.pedidos, id), d = p?.detalles[i];
    if (!d || p.porConfirmar || p.estado >= LISTO || estadoPrenda(d, p) !== +desde || +desde >= LISTO) return pintar();
    p.detalles.forEach((x) => (x.estado = estadoPrenda(x, p)));
    d.estado = rutaDe(d)[rutaDe(d).indexOf(d.estado) + 1];
    // El pedido va al ritmo del servicio más atrasado
    p.estado = Math.min(...p.detalles.map((x) => x.estado));
    guardar();
    $('#aviso').innerHTML = '';
    pintar();
  },
  avanzar: ({ id }) => {
    const p = buscar(db.pedidos, id);
    if (!p || p.estado !== LISTO) return pintar();
    if (!p.pagado) return avisar('Primero marca el pedido como pagado.');
    p.estado = ENTREGADO;
    if (!p.metodo) p.metodo = 'local';
    guardar();
    $('#aviso').innerHTML = '';
    pintar();
  },
  ubicar: (_, boton) => {
    const form = boton.closest('form'), nota = form.querySelector('.ubicado');
    const fallo = () => (nota.textContent = 'No se pudo obtener la ubicación. Basta con la dirección.');
    if (!navigator.geolocation) return fallo();
    nota.textContent = 'Buscando ubicación…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const u = `${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`;
      form.querySelector('[name="ubicacion"]').value = u;
      nota.innerHTML = 'Ubicación guardada.' + mapa(u);
    }, fallo, { enableHighAccuracy: true, timeout: 10000 });
  },
  confirmar: ({ id }) => {
    const p = buscar(db.pedidos, id);
    if (!p || !p.porConfirmar) return pintar();
    Object.assign(p, { porConfirmar: false, ingreso: hoy(), entrega: p.entrega < hoy() ? hoy() : p.entrega });
    guardar();
    pintar();
  },
  'eliminar-pedido': ({ id }) => {
    if (!confirm(`¿Eliminar el pedido ${codigo(id)}? No se puede deshacer.`)) return;
    db.pedidos = db.pedidos.filter((p) => p.id !== +id);
    guardar();
    irCon('pedidos.html', `Pedido ${codigo(id)} eliminado.`);
  },
  'eliminar-cliente': ({ id }) => {
    if (db.pedidos.some((p) => p.cliente === +id)) return avisar('Este cliente tiene pedidos, por eso no se puede eliminar.');
    if (!confirm('¿Eliminar este cliente? No se puede deshacer.')) return;
    db.clientes = db.clientes.filter((c) => c.id !== +id);
    guardar();
    irCon('clientes.html', 'Cliente eliminado.');
  },
  'eliminar-servicio': ({ id }) => {
    if (db.pedidos.some((p) => p.detalles.some((d) => d.servicio === +id))) return avisar('Este servicio tiene pedidos, por eso no se puede eliminar.');
    if (!confirm('¿Eliminar este servicio? No se puede deshacer.')) return;
    db.servicios = db.servicios.filter((s) => s.id !== +id);
    guardar();
    irCon('servicios.html', 'Servicio eliminado.');
  },
};

// ---------- Formularios ----------
const leerPNG = (archivo) => new Promise((listo, mal) => {
  const r = new FileReader();
  r.onload = () => (r.result.startsWith('data:image/png') ? listo(r.result) : mal());
  r.onerror = mal;
  r.readAsDataURL(archivo);
});

// Busca al cliente por cédula o teléfono; devuelve false si los datos se contradicen
function fichaDe(ced, tel) {
  const porCedula = db.clientes.find((x) => x.cedula === ced), porTel = db.clientes.find((x) => x.telefono === tel);
  if (porCedula && porTel && porCedula !== porTel) return false;
  const c = porCedula || porTel;
  return c && c.cedula && c.cedula !== ced ? false : c;
}
// Cada pedido guarda el precio del día
function nuevoPedido(cliente, v, extra) {
  const detalles = [...canasta].map(([id, cantidad]) => { const s = buscar(db.servicios, id); return { servicio: id, nombre: s.nombre, precio: s.precio, cantidad }; });
  const p = { id: sig(db.pedidos), cliente, detalles, total: totalCanasta(), ingreso: hoy(), entrega: v.entrega, estado: 0, obs: v.obs, original: '', motivo: '', ...extra };
  db.pedidos.push(p);
  guardar();
  return p;
}

const ENVIAR = {
  async ingresar(v) {
    const c = db.clientes.find((x) => x.usuario === v.usuario.trim().toLowerCase() && x.clave);
    if (!c || !(await coincide(v.clave, c.clave))) return avisar(DATOS_MAL);
    abrirSesion('cliente', c.id, 'mi-cuenta.html');
  },
  async login(v) {
    const u = db.personal.find((x) => x.usuario === v.usuario.trim().toLowerCase());
    if (!u || !(await coincide(v.clave, u.clave))) return avisar(DATOS_MAL);
    abrirSesion('personal', u.id, inicioDe(u.rol));
  },
  async registro(v) {
    const tel = v.telefono.trim(), ced = v.cedula.trim(), usuario = v.usuario.trim().toLowerCase(), nombre = limpio(v.nombre);
    if (!nombre) return avisar('Escribe tu nombre.');
    if (!esCedula(ced)) return avisar(CEDULA_MAL);
    if (!esTelefono(tel)) return avisar(SOLO_NUMEROS);
    if (!/^[a-z0-9._]{3,30}$/.test(usuario)) return avisar('El usuario lleva de 3 a 30 letras, números, punto o guion bajo, sin espacios.');
    if (db.clientes.some((x) => x.usuario === usuario)) return avisar('Ese usuario ya existe. Elige otro.');
    // Si el local ya lo registró con esa cédula o teléfono, la cuenta se une a sus pedidos
    let c = fichaDe(ced, tel);
    if (c === false) return avisar(OTRA_CEDULA);
    if (c && c.usuario && c.clave) return avisar('Ya tienes una cuenta. Entra con tu usuario y contraseña.');
    if (c && !mismoNombre(c.nombre, nombre)) return avisar(OTRA_PERSONA);
    const clave = await cifrar(v.clave);
    if (!c) db.clientes.push((c = { id: sig(db.clientes), nombre, telefono: tel }));
    Object.assign(c, { usuario, clave, cedula: ced, telefono: tel, correo: v.correo.trim(), nacimiento: v.nacimiento });
    guardar();
    abrirSesion('cliente', c.id, 'mi-cuenta.html');
  },
  async 'mis-datos'(v) {
    const c = buscar(db.clientes, yo().id), tel = v.telefono.trim(), ced = v.cedula.trim();
    if (!esCedula(ced)) return avisar(CEDULA_MAL);
    if (db.clientes.some((x) => x.id !== c.id && x.cedula === ced)) return avisar(OTRA_CEDULA);
    if (!esTelefono(tel)) return avisar(SOLO_NUMEROS);
    if (db.clientes.some((x) => x.id !== c.id && x.telefono === tel)) return avisar(OTRA_PERSONA);
    Object.assign(c, { nombre: limpio(v.nombre), cedula: ced, telefono: tel });
    if (v.clave) c.clave = await cifrar(v.clave);
    guardar();
    irCon('mi-cuenta.html', 'Tus datos se guardaron.');
  },
  entrega(v) {
    const p = buscar(db.pedidos, v.id);
    if (!p || p.cliente !== yo()?.id || p.estado !== LISTO) return pintar();
    if (faltaDireccion(v)) return avisar(DIRECCION_MAL);
    Object.assign(p, datosEntrega(v));
    guardar();
    irCon('mi-cuenta.html', `Entrega registrada para el pedido ${codigo(p.id)}.`);
  },
  consultar(v) {
    const q = v.dato.trim(), numero = /^[0-9]+$/.test(q);
    // El nombre debe ir completo, para que no salgan pedidos ajenos con pocas letras
    const de = (f) => { const ids = db.clientes.filter(f).map((c) => c.id); return db.pedidos.filter((p) => ids.includes(p.cliente)); };
    const hallados = !numero ? de((c) => sinTildes(c.nombre) === sinTildes(q))
      : esCedula(q) ? de((c) => c.cedula === q) : db.pedidos.filter((p) => p.id === Number(q));
    $('#aviso').innerHTML = '';
    $('#resultado').innerHTML = [...hallados].reverse().map((p) => pedidoCliente(p)).join('') || '<p class="mensaje error">No encontramos pedidos. Revisa el código, la cédula o el nombre completo.</p>';
  },
  'pedido-web'(v) {
    if (!canasta.size) return avisar('Agrega al menos un servicio.');
    if (v.entrega <= hoy()) return avisar('Elige una fecha a partir de mañana.');
    const p = nuevoPedido(yo().id, v, { pagado: false, porConfirmar: true });
    irCon('mi-cuenta.html', `Pedido enviado. Tu código es ${codigo(p.id)}.`);
  },
  pedido(v) {
    const tel = v.telefono.trim(), ced = v.cedula.trim();
    if (!canasta.size) return avisar('Agrega al menos un servicio.');
    if (!limpio(v.nombre)) return avisar('Escribe el nombre del cliente.');
    if (!esCedula(ced)) return avisar(CEDULA_MAL);
    if (!esTelefono(tel)) return avisar(SOLO_NUMEROS);
    if (v.entrega < hoy()) return avisar('La fecha de entrega no puede ser anterior a hoy.');
    let c = fichaDe(ced, tel);
    if (c === false) return avisar(OTRA_CEDULA);
    if (c && !mismoNombre(c.nombre, v.nombre)) return avisar(OTRA_PERSONA);
    if (!c) db.clientes.push((c = { id: sig(db.clientes), nombre: limpio(v.nombre), clave: '' }));
    Object.assign(c, { cedula: ced, telefono: tel });
    const p = nuevoPedido(c.id, v, { pagado: v.pago === 'si' });
    location.href = `pedido-guardado.html?id=${p.id}`;
  },
  'editar-pedido'(v) {
    const p = buscar(db.pedidos, url.get('editar'));
    if (p.porConfirmar && +v.estado > 0) return avisar('Primero confirma que llegó la ropa.');
    if (+v.estado === ENTREGADO && v.pago !== 'si') return avisar('Primero marca el pedido como pagado.');
    if (faltaDireccion(v)) return avisar(DIRECCION_MAL);
    if (v.entrega < p.ingreso) return avisar('La fecha de entrega no puede ser anterior al día del registro.');
    if (v.entrega !== p.entrega) p.original = p.original || p.entrega;
    if (+v.estado !== p.estado) p.detalles.forEach((d) => (d.estado = hasta(d, +v.estado)));
    Object.assign(p, { estado: +v.estado, entrega: v.entrega, total: Math.round(v.total * 100), pagado: v.pago === 'si', obs: v.obs, motivo: v.motivo.trim() });
    if (p.estado < LISTO) Object.assign(p, { metodo: '', direccion: '', ubicacion: '' });
    else if (v.metodo) Object.assign(p, datosEntrega(v));
    if (p.original === p.entrega) Object.assign(p, { original: '', motivo: '' });
    guardar();
    irCon('pedidos.html', `Pedido ${codigo(p.id)} actualizado.`);
  },
  cliente(v) {
    const actual = buscar(db.clientes, url.get('editar')), tel = v.telefono.trim(), ced = v.cedula.trim();
    if (!esCedula(ced)) return avisar(CEDULA_MAL);
    if (db.clientes.some((x) => x !== actual && x.cedula === ced)) return avisar(OTRA_CEDULA);
    if (!limpio(v.nombre)) return avisar('Escribe el nombre del cliente.');
    if (!esTelefono(tel)) return avisar(SOLO_NUMEROS);
    if (db.clientes.some((x) => x !== actual && x.telefono === tel)) return avisar(OTRA_PERSONA);
    const datos = { nombre: limpio(v.nombre), cedula: ced, telefono: tel };
    if (actual) Object.assign(actual, datos);
    else db.clientes.push({ id: sig(db.clientes), ...datos, clave: '' });
    guardar();
    irCon('clientes.html', 'Cliente guardado.');
  },
  async servicio(v) {
    const actual = buscar(db.servicios, url.get('editar')), nombre = limpio(v.nombre);
    if (!nombre) return avisar('Escribe el nombre del servicio.');
    if (db.servicios.some((x) => x !== actual && mismoNombre(x.nombre, nombre))) return avisar('Ese servicio ya existe.');
    let icono = actual?.icono || '';
    if (v.icono.size) {
      if (v.icono.size > 300000) return avisar('El ícono debe pesar menos de 300 KB.');
      try { icono = await leerPNG(v.icono); } catch { return avisar('El ícono debe ser una imagen PNG.'); }
    }
    const datos = { nombre, cat: +v.cat, precio: Math.round(v.precio * 100), icono };
    if (actual) Object.assign(actual, datos);
    else db.servicios.push({ id: sig(db.servicios), ...datos });
    guardar();
    irCon('servicios.html', 'Servicio guardado.');
  },
  async cuenta(v) {
    const actual = buscar(db.personal, url.get('editar')), usuario = v.usuario.trim().toLowerCase();
    if (!/[a-z]/.test(usuario)) return avisar('El usuario del personal debe llevar letras.');
    if (db.personal.some((x) => x !== actual && x.usuario === usuario)) return avisar('Ese usuario ya existe.');
    if (actual && actual.id === yo().id && v.rol !== 'administrador') return avisar('No puedes quitarte a ti mismo el rol de administrador.');
    const datos = { nombre: limpio(v.nombre), usuario, rol: v.rol };
    if (v.clave) datos.clave = await cifrar(v.clave);
    if (actual) Object.assign(actual, datos);
    else db.personal.push({ id: sig(db.personal), ...datos });
    guardar();
    irCon('personal.html', 'Cuenta guardada.');
  },
};

// ---------- Arranque ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-accion]');
  if (!b) return;
  db = leer(); // por si cambió en otra pestaña
  ACCIONES[b.dataset.accion](b.dataset, b);
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  db = leer();
  await ENVIAR[ev.target.dataset.form](Object.fromEntries(new FormData(ev.target)));
});
document.addEventListener('input', (ev) => {
  const q = ev.target.value.toLowerCase();
  if (ev.target.id === 'filtro') $('#lista').innerHTML = listaPedidos(q);
  if (ev.target.id === 'mis-buscar') {
    const pedidos = [...document.querySelectorAll('[data-buscar]')];
    pedidos.forEach((t) => (t.hidden = !t.dataset.buscar.includes(sinTildes(q))));
    $('#sin-resultados').hidden = pedidos.some((t) => !t.hidden);
  }
  if (['cli-buscar', 'cli-tipo'].includes(ev.target.id)) $('#cli-lista').innerHTML = listaClientes($('#cli-buscar').value, $('#cli-tipo').value);
  if (ev.target.id === 'registrado') {
    const c = buscar(db.clientes, ev.target.value);
    ['nombre', 'cedula', 'telefono'].forEach((n) => ($('#c-' + n).value = c?.[n] || ''));
  }
  if (ev.target.name === 'metodo') {
    const casa = ev.target.value === 'domicilio', caja = ev.target.form.querySelector('.domicilio');
    caja.hidden = !casa;
    caja.querySelector('[name="direccion"]').required = casa;
  }
  if (ev.target.id === 'buscar') document.querySelectorAll('.servicio').forEach((t) => (t.hidden = !t.dataset.nombre.toLowerCase().includes(q)));
});

(async () => {
  db = leer();
  if (!db) { db = await datosIniciales(); guardar(); }
  // Convierte los pedidos guardados con las 4 fases anteriores
  if (db.version !== 2) {
    db.pedidos.forEach((p) => {
      p.estado = [0, ruta(p)[1], LISTO, ENTREGADO][p.estado];
      if (p.estado < LISTO) Object.assign(p, { metodo: '', direccion: '', ubicacion: '' });
    });
    db.version = 2;
    guardar();
  }
  // Agrega la cédula al cliente de ejemplo guardado con la versión anterior
  const ana = db.clientes.find((c) => c.telefono === '0981122334' && c.nombre === 'Ana Torres');
  if (ana && !ana.cedula) { ana.cedula = '1200000001'; guardar(); }
  // Cada página revisa el rol antes de mostrarse
  const roles = PERMISOS[vista];
  if (roles && !roles.includes(yo()?.rol)) {
    const u = yo();
    location.replace(u ? inicioDe(u.rol) : vista === 'mi-cuenta' ? 'ingresar.html' : 'login.html');
    return;
  }
  pintar();
  if (location.hash) $(location.hash)?.scrollIntoView();
  const texto = sessionStorage.getItem(CLAVE + '-aviso');
  if (texto) { sessionStorage.removeItem(CLAVE + '-aviso'); avisar(texto, false); }
})();
