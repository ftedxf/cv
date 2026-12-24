const raiz = document.documentElement;
const canvas = document.getElementById('mundo');
const ctx = canvas.getContext('2d');
const botonCielo = document.getElementById('cielo');

const FILAS = 10;
const COLORES = {
  tierra: ['#7a5233', '#6d482c', '#875d3c'],
  pasto: ['#5fa03a', '#548f33', '#6db045'],
  piedra: ['#777b80', '#6b6f74', '#858a8f'],
  tronco: ['#5c4126', '#4e361f', '#694b2d'],
  hojas: ['#3f7d2e', '#356b26', '#4a8f37'],
  madera: ['#b98d55', '#a87e4a', '#c59a62'],
  techo: ['#8c3b2e', '#7c3327', '#9b4637'],
  vidrio: ['#cfeaf5', '#bfe0ee', '#e0f4fb'],
};

const NUBES = [[0.58, 70, 6], [0.68, 160, 5], [0.93, 50, 4]];

let bloques = [];
let columnas = 0;
let lado = 32;

const azar = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const alturaEn = x => Math.round(3.6 + Math.sin(x * 0.32) + Math.sin(x * 0.13 + 2) * 0.8);

function poner(x, y, tipo) {
  if (x >= 0 && x < columnas && y >= 0 && y < FILAS) bloques[y][x] = tipo;
}

function plantarArbol(x) {
  const suelo = alturaEn(x);
  for (let y = 2; y <= 4; y++) {
    const radio = y === 4 ? 1 : 2;
    for (let dx = -radio; dx <= radio; dx++) poner(x + dx, suelo + y, 'hojas');
  }
  for (let y = 0; y < 3; y++) poner(x, suelo + y, 'tronco');
}

function construirCasa(x) {
  const suelo = alturaEn(x + 2);
  for (let dx = 0; dx < 5; dx++) {
    for (let y = 0; y < suelo; y++) poner(x + dx, y, y === suelo - 1 ? 'pasto' : 'tierra');
    for (let y = suelo; y < FILAS; y++) poner(x + dx, y, null);
    for (let y = 0; y < 3; y++) poner(x + dx, suelo + y, dx % 4 ? 'madera' : 'tronco');
  }
  for (let dx = -1; dx < 6; dx++) poner(x + dx, suelo + 3, 'techo');
  for (let dx = 1; dx < 4; dx++) poner(x + dx, suelo + 4, 'techo');
  poner(x + 1, suelo, null);
  poner(x + 1, suelo + 1, null);
  poner(x + 3, suelo + 1, 'vidrio');
}

function generarMundo() {
  bloques = Array.from({ length: FILAS }, () => Array(columnas).fill(null));
  for (let x = 0; x < columnas; x++) {
    const altura = alturaEn(x);
    for (let y = 0; y < altura; y++) {
      const piedra = y > 0 && y < altura - 2 && azar(x, y) > 0.6;
      poner(x, y, y === altura - 1 ? 'pasto' : piedra ? 'piedra' : 'tierra');
    }
  }
  if (columnas > 24) {
    plantarArbol(Math.floor(columnas * 0.12));
    plantarArbol(Math.floor(columnas * 0.45));
    plantarArbol(Math.floor(columnas * 0.92));
  } else {
    plantarArbol(3);
  }
  construirCasa(Math.floor(columnas * 0.66) - 1);
}

function dibujarBloque(x, y, tipo, alto, noche) {
  const px = x * lado;
  const py = alto - (y + 1) * lado;
  const punto = lado / 8;
  for (let i = 0; i < 64; i++) {
    const col = i % 8;
    const fila = Math.floor(i / 8);
    const valor = azar(x * 8 + col, y * 8 + fila);
    const material = tipo === 'pasto' && fila > 2 + (azar(x * 8 + col, 5) > 0.5) ? 'tierra' : tipo;
    ctx.fillStyle = COLORES[material][valor < 0.6 ? 0 : valor < 0.8 ? 1 : 2];
    ctx.fillRect(px + col * punto, py + fila * punto, punto, punto);
  }
  if (!noche) return;
  ctx.fillStyle = tipo === 'vidrio' ? '#ffc94d' : 'rgba(11, 16, 48, 0.4)';
  ctx.fillRect(px, py, lado, lado);
}

function dibujarCielo(ancho, alto, noche) {
  const angosto = ancho < 760;
  if (noche) {
    ctx.fillStyle = angosto ? 'rgba(223, 230, 255, 0.25)' : '#dfe6ff';
    const desde = angosto ? 0 : 0.6;
    for (let i = 0; i < 70; i++) {
      const tamano = azar(i, 3) > 0.8 ? 4 : 2;
      ctx.fillRect(Math.round((desde + azar(i, 1) * (1 - desde)) * ancho), Math.round(azar(i, 2) * alto * 0.7), tamano, tamano);
    }
  }
  const astro = lado * (angosto ? 2 : 2.5);
  ctx.fillStyle = noche ? '#e9edf7' : '#ffe27a';
  ctx.fillRect(angosto ? ancho - astro - 20 : ancho * 0.84, angosto ? 64 : alto * 0.24, astro, astro);
  if (noche || angosto) return;
  ctx.fillStyle = '#f4fbff';
  for (const [x, y, largo] of NUBES) {
    ctx.fillRect(ancho * x, y + 24, largo * 24, 24);
    ctx.fillRect(ancho * x + 24, y, (largo - 2) * 24, 24);
  }
}

function dibujar() {
  const { clientWidth: ancho, clientHeight: alto } = canvas;
  const noche = raiz.dataset.cielo === 'noche';
  const escala = window.devicePixelRatio || 1;
  canvas.width = ancho * escala;
  canvas.height = alto * escala;
  ctx.scale(escala, escala);
  dibujarCielo(ancho, alto, noche);
  bloques.forEach((fila, y) => fila.forEach((tipo, x) => {
    if (tipo) dibujarBloque(x, y, tipo, alto, noche);
  }));
}

function ajustar() {
  lado = canvas.clientWidth < 760 ? 24 : 32;
  const nuevas = Math.ceil(canvas.clientWidth / lado);
  if (nuevas !== columnas) {
    columnas = nuevas;
    generarMundo();
  }
  dibujar();
}

function cambiarCielo(noche) {
  if (noche) raiz.dataset.cielo = 'noche';
  else delete raiz.dataset.cielo;
  botonCielo.textContent = noche ? 'Hacer de día' : 'Hacer de noche';
  dibujar();
}

function leerCielo() {
  try {
    return localStorage.getItem('cielo');
  } catch {
    return null;
  }
}

function guardarCielo(valor) {
  try {
    localStorage.setItem('cielo', valor);
  } catch {
    return;
  }
}

async function copiar(boton) {
  const original = boton.dataset.texto ??= boton.textContent;
  try {
    await navigator.clipboard.writeText(boton.dataset.copiar);
    boton.textContent = 'Discord copiado';
  } catch {
    boton.textContent = boton.dataset.copiar;
  }
  clearTimeout(boton.espera);
  boton.espera = setTimeout(() => { boton.textContent = original; }, 2000);
}

canvas.addEventListener('click', evento => {
  const x = Math.floor(evento.offsetX / lado);
  const y = Math.floor((canvas.clientHeight - evento.offsetY) / lado);
  if (y < 0 || y >= FILAS || x >= columnas) return;
  const tocaAlgo = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => bloques[y + dy]?.[x + dx]);
  if (bloques[y][x]) bloques[y][x] = null;
  else if (tocaAlgo) bloques[y][x] = 'madera';
  dibujar();
});

botonCielo.addEventListener('click', () => {
  const noche = raiz.dataset.cielo !== 'noche';
  cambiarCielo(noche);
  guardarCielo(noche ? 'noche' : 'dia');
});

document.addEventListener('click', evento => {
  const boton = evento.target.closest('[data-copiar]');
  if (boton) copiar(boton);
});

new ResizeObserver(ajustar).observe(canvas);
ajustar();
cambiarCielo(leerCielo() === 'noche');
