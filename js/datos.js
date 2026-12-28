// LAVADEX: datos guardados en el navegador (localStorage)
const CLAVE = 'lavadex-guia';
const ESTADOS = ['Recibido', 'Lavado', 'Secado', 'Planchado', 'Listo', 'Entregado'];
const LISTO = 4, ENTREGADO = 5;
const ARTE = ['recibido.webp', 'lavado.webp', 'secado.webp', 'planchado.png', 'listo.webp', 'entregado.webp'].map((n) => `img/${n}`);
const CATEGORIAS = ['Ropa diaria', 'Prendas especiales', 'Hogar'];
const LOGO = 'img/percha.webp';

const hoy = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD, hora local
const diaMas = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };

// Las contraseñas se guardan cifradas (SHA-256 con sal)
async function cifrar(clave, sal = crypto.randomUUID()) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + clave));
  return sal + ':' + [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const coincide = async (clave, guardada) => (await cifrar(clave, guardada.split(':')[0])) === guardada;

async function datosIniciales() {
  const serv = [
    ['Lavado', 0, 100, 'lavado'], ['Planchado', 0, 75, 'planchado'], ['Lavado y planchado', 0, 150, 'lavado-planchado'],
    ['Lavado en seco', 0, 250, 'lavado-seco'], ['Terno', 1, 700, 'terno'], ['Vestido de fiesta', 1, 800, 'vestido'],
    ['Zapatos deportivos', 1, 400, 'zapatos'], ['Cobija', 2, 400, 'cobija'], ['Edredón', 2, 600, 'edredon'],
    ['Juego de sábanas', 2, 300, 'sabanas'],
  ].map(([nombre, cat, precio, ico], i) => ({ id: i + 1, nombre, cat, precio, icono: `img/${ico}.png` }));
  // Los precios y totales se guardan en centavos para que las sumas sean exactas
  return {
    version: 2,
    servicios: serv,
    clientes: [{ id: 1, nombre: 'Ana Torres', cedula: '1200000001', telefono: '0981122334', clave: '' }],
    personal: [
      { id: 1, nombre: 'Julia Cedeño', usuario: 'julia', rol: 'administrador', clave: await cifrar('admin123') },
      { id: 2, nombre: 'Marco Vélez', usuario: 'marco', rol: 'empleado', clave: await cifrar('empleado123') },
    ],
    pedidos: [{
      id: 1, cliente: 1, detalles: [{ servicio: 3, nombre: 'Lavado y planchado', precio: 150, cantidad: 6 }],
      total: 900, ingreso: hoy(), entrega: diaMas(1), estado: 0, pagado: false, obs: '', original: '', motivo: '',
    }],
  };
}
