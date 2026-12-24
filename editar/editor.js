const EDITOR = 'https://lunarihcf.cc/calmterror/portafolio/editar/';

const formularioEntrar = document.getElementById('entrar');
const avisoEntrar = formularioEntrar.querySelector('[role=alert]');
const panel = document.getElementById('panel');
const formulario = document.getElementById('contenido');
const estado = document.getElementById('estado');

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

async function pedir(metodo, accion, datos) {
  const respuesta = await fetch(`../api/${accion}`, {
    method: metodo,
    cache: 'no-store',
    headers: datos ? { 'Content-Type': 'application/json' } : {},
    body: datos && JSON.stringify(datos),
  }).catch(() => { throw new Error('No hay conexión con el servidor'); });
  const cuerpo = await respuesta.json().catch(() => ({ error: 'Falta actualizar el Worker en Cloudflare' }));
  if (!respuesta.ok || cuerpo.error) throw Object.assign(new Error(cuerpo.error), { estado: respuesta.status });
  return cuerpo;
}

async function abrir() {
  const contenido = await pedir('GET', 'contenido');
  version = contenido.version;
  raiz = crearGrupo(esquema, contenido.datos);
  formulario.replaceChildren(raiz.nodo);
  formularioEntrar.hidden = true;
  panel.hidden = false;
}

async function salir() {
  try {
    await pedir('POST', 'salir', {});
    location.reload();
  } catch (error) {
    avisar(error.message, true);
  }
}

formularioEntrar.addEventListener('submit', async evento => {
  evento.preventDefault();
  avisoEntrar.textContent = '';
  try {
    await pedir('POST', 'entrar', { usuario: formularioEntrar.usuario.value.trim(), clave: formularioEntrar.clave.value });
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
    version = (await pedir('PUT', 'contenido', { version, datos: raiz.leer() })).version;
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

if (location.hostname.endsWith('.github.io')) {
  location.replace(EDITOR);
} else {
  abrir().catch(error => {
    if (error.estado !== 401) avisoEntrar.textContent = error.message;
  });
}
