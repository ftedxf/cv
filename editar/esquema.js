const texto = (nombre, max = 120) => ({ tipo: 'texto', nombre, max });
const parrafo = (nombre, max = 1200) => ({ tipo: 'parrafo', nombre, max });
const url = nombre => ({ tipo: 'url', nombre, max: 400 });
const lista = (nombre, singular, campos) => ({ tipo: 'lista', nombre, singular, campos });

const enlaces = nombre => lista(nombre, 'enlace', { texto: texto('Texto', 40), url: url('Link') });

const esquema = {
  nombre: texto('Nombre', 40),
  intro: parrafo('Presentación'),
  detalle: texto('Edad, país, idioma', 200),
  discord: texto('Usuario de Discord', 60),
  redes: enlaces('Links de arriba'),
  cifras: lista('Números', 'número', { valor: texto('Valor', 20), texto: texto('Qué cuenta', 80) }),
  experiencia: lista('Experiencia', 'año', {
    anio: texto('Año', 12),
    servidores: lista('Servidores', 'servidor', { nombre: texto('Nombre', 60), rol: texto('Rol', 60) }),
    descripcion: parrafo('Qué hiciste'),
  }),
  desarrollo: parrafo('Texto de desarrollo'),
  tecnologias: lista('Tecnologías', 'grupo', { nombre: texto('Grupo', 40), detalle: texto('Cuáles', 200) }),
  codigo: { tipo: 'codigo', nombre: 'Código de ejemplo', max: 6000 },
  habilidades: lista('Habilidades', 'habilidad', { nombre: texto('Nombre', 60), detalle: texto('Detalle', 160) }),
  contacto: enlaces('Links de contacto'),
};
