const REPO = 'ftedxf/cv';
const RAMA = 'main';
const ARCHIVO = `https://api.github.com/repos/${REPO}/contents/contenido.json`;

const formularioEntrar = document.getElementById('entrar');
const avisoEntrar = formularioEntrar.querySelector('[role=alert]');
const panel = document.getElementById('panel');
const formulario = document.getElementById('contenido');
const estado = document.getElementById('estado');

let token = sessionStorage.getItem('token') || '';
let version;
let raiz;
let pendiente = false;

function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades);
  elemento.append(...hijos);
  return elemento;
}

function avisar(texto, error = false) {
  estado.textContent = texto;
  estado.classList.toggle('error', error);
}

function marcar() {
  pendiente = true;
  avisar('Cambios sin guardar');
}

const valorVacio = campos => Object.fromEntries(
  Object.entries(campos).map(([id, campo]) => [id, campo.tipo === 'lista' ? [] : ''])
);

function crearEntrada(campo, valor) {
  const corta = campo.tipo === 'texto' || campo.tipo === 'url';
  const entrada = crear(corta ? 'input' : 'textarea', { value: valor, maxLength: campo.max });
  if (campo.tipo === 'url') Object.assign(entrada, { type: 'url', required: true, placeholder: 'https://' });
  if (!corta) entrada.rows = campo.tipo === 'codigo' ? 10 : 3;
  if (campo.tipo === 'codigo') entrada.spellcheck = false;
  return { nodo: crear('label', { className: campo.tipo }, campo.nombre, entrada), leer: () => entrada.value };
}

function crearLista(campo, valores) {
  const items = crear('div', { className: 'items' });
  const lectores = new WeakMap();

  const agregar = (valor, alPrincipio = false) => {
    const grupo = crearGrupo(campo.campos, valor);
    const accion = (texto, hacer) => crear('button', { type: 'button', textContent: texto, onclick: () => { hacer(); marcar(); } });
    const item = crear('div', { className: 'item' }, grupo.nodo, crear('div', { className: 'controles' },
      accion('Subir', () => item.previousElementSibling?.before(item)),
      accion('Bajar', () => item.nextElementSibling?.after(item)),
      accion('Borrar', () => item.remove())
    ));
    lectores.set(item, grupo.leer);
    if (alPrincipio) items.prepend(item);
    else items.append(item);
    return item;
  };

  valores.forEach(valor => agregar(valor));
  const boton = crear('button', {
    type: 'button',
    className: 'agregar',
    textContent: `Agregar ${campo.singular}`,
    onclick: () => {
      agregar(valorVacio(campo.campos), campo.singular === 'año').querySelector('input, textarea').focus();
      marcar();
    },
  });
  return {
    nodo: crear('fieldset', {}, crear('legend', { textContent: campo.nombre }), boton, items),
    leer: () => [...items.children].map(item => lectores.get(item)()),
  };
}

function crearGrupo(campos, valores) {
  const partes = Object.entries(campos).map(([id, campo]) => {
    const hacer = campo.tipo === 'lista' ? crearLista : crearEntrada;
    return [id, hacer(campo, valores[id])];
  });
  return {
    nodo: crear('div', { className: 'grupo' }, ...partes.map(([, parte]) => parte.nodo)),
    leer: () => Object.fromEntries(partes.map(([id, parte]) => [id, parte.leer()])),
  };
}

const ERRORES = {
  401: 'GitHub no aceptó el token. Revisá que esté completo y que no haya vencido',
  403: `El token no tiene permiso de escritura (Contents) en ${REPO}`,
  404: `El token no tiene acceso a ${REPO}, o falta contenido.json`,
  409: 'El contenido cambió desde que abriste el editor. Copiá lo que escribiste y recargá',
};

async function pedir(opciones = {}) {
  const direccion = opciones.method ? ARCHIVO : `${ARCHIVO}?ref=${RAMA}`;
  const respuesta = await fetch(direccion, {
    ...opciones,
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
  }).catch(() => { throw new Error('No hay conexión con GitHub'); });
  if (!respuesta.ok) throw new Error(ERRORES[respuesta.status] || `GitHub respondió con el error ${respuesta.status}`);
  return respuesta.json();
}

function aBase64(texto) {
  let binario = '';
  for (const byte of new TextEncoder().encode(texto)) binario += String.fromCharCode(byte);
  return btoa(binario);
}

function deBase64(datos) {
  const bytes = Uint8Array.from(atob(datos.replace(/\s/g, '')), c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function abrir() {
  const archivo = await pedir();
  version = archivo.sha;
  raiz = crearGrupo(esquema, JSON.parse(deBase64(archivo.content)));
  formulario.replaceChildren(raiz.nodo);
  sessionStorage.setItem('token', token);
  formularioEntrar.hidden = true;
  panel.hidden = false;
}

function salir() {
  sessionStorage.removeItem('token');
  location.reload();
}

formularioEntrar.addEventListener('submit', async evento => {
  evento.preventDefault();
  avisoEntrar.textContent = '';
  token = formularioEntrar.token.value.trim();
  try {
    await abrir();
    formularioEntrar.reset();
  } catch (error) {
    avisoEntrar.textContent = error.message;
  }
});

formulario.addEventListener('input', marcar);

formulario.addEventListener('submit', async evento => {
  evento.preventDefault();
  const boton = document.getElementById('guardar');
  boton.disabled = true;
  avisar('Guardando');
  pendiente = false;
  try {
    const respuesta = await pedir({
      method: 'PUT',
      body: JSON.stringify({
        message: 'Actualizar contenido',
        content: aBase64(`${JSON.stringify(raiz.leer(), null, 2)}\n`),
        sha: version,
        branch: RAMA,
      }),
    });
    version = respuesta.content.sha;
    avisar(pendiente ? 'Cambios sin guardar' : 'Guardado. Se ve en la página en 1 o 2 minutos');
  } catch (error) {
    pendiente = true;
    avisar(error.message, true);
  } finally {
    boton.disabled = false;
  }
});

document.getElementById('salir').addEventListener('click', salir);

addEventListener('beforeunload', evento => {
  if (pendiente) evento.preventDefault();
});

if (token) abrir().catch(error => { avisoEntrar.textContent = error.message; });
