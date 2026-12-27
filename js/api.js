// Fase 3: consumo de la API pública JSONPlaceholder con fetch y async/await
const API = 'https://jsonplaceholder.typicode.com/users?_limit=6';
const boton = document.getElementById('cargar');
const tarjetas = document.getElementById('tarjetas');
const estado = document.getElementById('estado');

// Crea una etiqueta con texto (textContent evita insertar HTML ajeno)
const crear = (etiqueta, texto) => {
  const el = document.createElement(etiqueta);
  el.textContent = texto;
  return el;
};

const crearTarjeta = ({ name, email, address }) => {
  const tarjeta = crear('article', '');
  tarjeta.className = 'card';
  tarjeta.append(crear('h3', name), crear('p', email), crear('p', address.city));
  return tarjeta;
};

boton.addEventListener('click', async () => {
  boton.disabled = true;
  estado.textContent = 'Cargando...';
  try {
    const respuesta = await fetch(API);
    if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
    const usuarios = await respuesta.json();
    tarjetas.replaceChildren(...usuarios.map(crearTarjeta));
    estado.textContent = `Se cargaron ${usuarios.length} registros.`;
  } catch (error) {
    estado.textContent = 'No se pudieron cargar los datos. Revisa tu conexión e inténtalo otra vez.';
    console.error(error);
  } finally {
    boton.disabled = false;
  }
});
