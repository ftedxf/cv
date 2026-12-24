const CAPAS = ['tierra', 'piedra', 'pizarra', 'roca'];
const JAVA = /("(?:[^"\\\n]|\\.)*")|(@\w+|\b(?:public|private|protected|static|final|class|interface|enum|extends|implements|void|new|this|return|if|else|for|while|try|catch|import|package|int|boolean|null|true|false)\b)/g;

const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = texto => String(texto).replace(/[&<>"']/g, c => entidades[c]);
const unir = (items, plantilla) => items.map(plantilla).join('\n');

const capaDe = i => (i < CAPAS.length ? CAPAS[i] : CAPAS[2 + (i % 2)]);

function colorear(codigo) {
  let salida = '';
  let desde = 0;
  for (const m of codigo.matchAll(JAVA)) {
    const etiqueta = m[1] ? 'b' : 'i';
    salida += `${esc(codigo.slice(desde, m.index))}<${etiqueta}>${esc(m[0])}</${etiqueta}>`;
    desde = m.index + m[0].length;
  }
  return salida + esc(codigo.slice(desde));
}

const boton = e => `<a class="boton" href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.texto)}</a>`;
const copiarDiscord = d => (d.discord ? `<button type="button" class="boton" data-copiar="${esc(d.discord)}">Copiar Discord</button>` : '');

function anio(entrada, i, cabecera) {
  const servidores = unir(entrada.servidores, s => `<li><h4>${esc(s.nombre)} <span>${esc(s.rol)}</span></h4></li>`);
  return `<div class="capa ${capaDe(i)}${i ? ` bajo-${capaDe(i - 1)}` : ''}">
  <div class="wrap">
    ${i ? '' : cabecera}
    <div class="anio">
      <h3>${esc(entrada.anio)}</h3>
      <div>
        <ul class="servidores${entrada.servidores.length < 2 ? ' uno' : ''}">${servidores}</ul>
        <p>${esc(entrada.descripcion)}</p>
      </div>
    </div>
  </div>
</div>`;
}

const escribir = (id, contenido) => { document.getElementById(id).innerHTML = contenido; };

function mostrar(d) {
  const cabecera = `<div class="titulo">
      <h2>Experiencia</h2>
      <ul class="cifras">${unir(d.cifras, c => `<li><b>${esc(c.valor)}</b> ${esc(c.texto)}</li>`)}</ul>
    </div>`;

  document.title = d.nombre;
  escribir('presentacion', `<h1>${esc(d.nombre)}</h1>
    <p class="intro">${esc(d.intro)}</p>
    <p class="datos">${esc(d.detalle)}</p>
    <div class="acciones">${copiarDiscord(d)}${unir(d.redes, boton)}</div>`);

  escribir('experiencia', d.experiencia.length
    ? unir(d.experiencia, (e, i) => anio(e, i, cabecera))
    : `<div class="capa tierra"><div class="wrap">${cabecera}</div></div>`);

  document.getElementById('desarrollo').className = `capa fondo bajo-${capaDe(Math.max(d.experiencia.length - 1, 0))}`;
  escribir('desarrollo', `<div class="wrap columnas${d.codigo ? '' : ' sola'}">
      <div>
        <h2>Desarrollo</h2>
        <p>${esc(d.desarrollo)}</p>
        <dl>${unir(d.tecnologias, t => `<dt>${esc(t.nombre)}</dt><dd>${esc(t.detalle)}</dd>`)}</dl>
      </div>
      ${d.codigo ? `<pre tabindex="0" aria-label="Código de ejemplo"><code>${colorear(d.codigo)}</code></pre>` : ''}
    </div>
    ${d.habilidades.length ? `<div class="wrap">
      <h2>Habilidades</h2>
      <ul class="habilidades">${unir(d.habilidades, h => `<li><h4>${esc(h.nombre)}</h4><p>${esc(h.detalle)}</p></li>`)}</ul>
    </div>` : ''}`);

  escribir('contacto', `<div class="wrap">
    <h2>Contacto</h2>
    ${d.discord ? `<p>Lo más rápido es Discord: <strong>${esc(d.discord)}</strong></p>` : ''}
    <div class="acciones">${copiarDiscord(d)}${unir(d.contacto, boton)}<a class="boton" href="#inicio">Volver a la superficie</a></div>
  </div>`);
}

async function cargarPagina() {
  const respuesta = await fetch('contenido.json', { cache: 'no-cache' });
  if (!respuesta.ok) throw new Error(`contenido.json: ${respuesta.status}`);
  mostrar(await respuesta.json());
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

cargarPagina().catch(error => {
  console.error(error);
  escribir('presentacion', '<h1>CalmTerror</h1><p class="intro">No se pudo cargar el contenido. Recargá la página.</p>');
});
