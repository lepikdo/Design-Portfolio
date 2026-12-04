import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WORKS } from './works.js';

/* ------------------------------------------------------------------
   CONFIGURACION: aqui es donde ajustas casi todo
------------------------------------------------------------------- */
const CONFIG = {
  // Nombres de tus 4 archivos GLB (dentro de la carpeta "models").
  // El ORDEN importa: el 1º es la sección 1 (la que queda al frente al abrir la página);
  // al avanzar se pasa al 2º, luego al 3º y al 4º. Debe coincidir con CÓMO están
  // colocadas tus piezas: la que está al frente es la 1ª, la de su derecha es la 2ª,
  // la de atrás es la 3ª y la de la izquierda es la 4ª.
  // (Con tu modelo de prueba, el orden correcto resultó ser: pieza3, pieza2, pieza1, pieza4.)
  files: [
    'models/pieza3.glb',
    'models/pieza2.glb',
    'models/pieza1.glb',
    'models/pieza4.glb',
  ],

  // Nombres de las secciones (cambialos cuando quieras)
  sections: ['Proyectos', 'Sobre mí', 'Proceso', 'Contacto'],

  // Como estan modeladas tus piezas:
  //  'in-place' -> cada pieza ya esta en su cuadrante dentro de la escena
  //                original (todas comparten el mismo centro/origen).
  //  'rotate'   -> todas las piezas estan modeladas en la MISMA posicion
  //                (como si fueran la pieza frontal) y el codigo las gira
  //                90 grados cada una para armar el circulo.
  assembly: 'in-place',

  // Si al cargar las secciones quedan "cortadas" hacia la camara (la linea
  // de union entre dos cuadrantes apunta al frente), prueba con:
  //   Math.PI / 4   o   -Math.PI / 4
  angleOffset: 0,

  swipeThreshold: 60,   // pixeles que hay que deslizar para cambiar de seccion
  dragFollow: 0.004,    // cuanto "sigue" el modelo al dedo mientras arrastras
  smoothing: 7,         // mayor = giro mas rapido/seco, menor = mas suave
  wheelCooldown: 700,   // ms de espera entre giros con la rueda del mouse

  debugAxes: false,     // true muestra ejes de colores en el centro (para depurar)

  // Look retro: tamaño de cada "pixel" en pantalla.
  //   1 = resolución normal (efecto apagado)
  //   3 = píxeles pequeños, 4 = píxeles notorios, 6-8 = muy toscos
  pixelSize: 1.2,

  // Mientras ajustas: con las teclas [ y ] cambias pixelSize en vivo.
  // Cuando encuentres el valor que te guste, ponlo arriba y apaga esto.
  pixelKeys: true,

  /* ----------------------------------------------------------------
     TRABAJOS INTERACTIVOS
     Cualquier objeto de Blender cuyo nombre empiece con este prefijo
     se vuelve clicable. Su informacion se escribe en works.js.
  ----------------------------------------------------------------- */
  workPrefix: 'trabajo_',
  showPins: false,       // puntos pulsantes sobre cada trabajo (ayudan mucho en celular)
  hoverScale: 1.1,      // cuanto "crece" un trabajo al pasar el mouse / al abrirlo

  // Zoom al tocar la seccion enfocada
  zoom: {
    distance: 0.6,      // distancia de la camara al punto de enfoque (menor = mas cerca)
    height: 0.4,       // altura de la camara en el zoom (mayor = vista mas desde arriba)
    focusZ: 0.3,        // hacia donde apunta: 0 = centro de la base, 1 = borde frontal
    focusY: -0.1,          // sube (+) o baja (-) el punto de enfoque
    smoothing: 5,       // velocidad del zoom
    tilt: 12,           // grados extra de elevación en el zoom (vista más desde arriba). 0 = sin cambio
  },

  // Movimiento sutil de cámara que sigue al cursor (solo con mouse).
  // Los valores son una fracción del tamaño del modelo: 0 = apagado.
  parallax: {
    zoomed: 0.03,       // intensidad en la vista de zoom
    overview: 0.05,        // intensidad en la vista carrusel inicial (prueba 0.02 para activarlo)
    smoothing: 20,       // mayor = sigue al cursor más rápido; menor = más "flotante"
  },

  // Al hacer zoom, las demás secciones se alejan en su propia dirección
  spread: {
    distance: 0.8,      // cuánto se alejan (fracción del tamaño del modelo). 0 = no se mueven
    drop: 0.05,         // cuánto bajan además (0 = nada)
    smoothing: 10,       // velocidad del movimiento
  },

  // Al abrir el panel de un trabajo, el modelo en foco se corre para dejarle espacio
  // (a la izquierda en computadora; hacia arriba en celular, donde el panel sube desde abajo)
  panelShift: {
    amount: 0.8,        // 0 = no se mueve; 1 = queda centrado en el espacio libre que deja el panel
    smoothing: 5,       // velocidad del movimiento
  },

  // Animaciones guardadas en los GLB (hechas en Blender). Se reproducen en bucle.
  animations: {
    enabled: true,          // false = se ignoran todas las animaciones
    speed: 1,               // 1 = velocidad original; 0.5 = mitad; 2 = el doble
    pauseOutOfFocus: false, // true = solo se mueve la sección que está al frente
  },

  // Tipo de cámara
  projection: {
    mode: 'isometric',   // 'isometric' = vista isométrica (sin perspectiva) · 'perspective' = la de antes
    elevation: 35.264,   // ángulo de la cámara sobre el horizonte: 35.264 = isométrico clásico;
                         // 30 = estilo videojuego; 45 = más desde arriba; 20 = más de frente
    zoomIn: 2.0,         // cuánto se acerca al tocar el diorama (1 = nada). Reemplaza a zoom.distance
    margin: 1.5,        // aire alrededor del diorama en la vista general (mayor = se ve más pequeño)
  },
};

const STEP = Math.PI / 2; // 90 grados por seccion
const TAP_TOLERANCE = 8;  // pixeles: menos que esto cuenta como "toque", no como arrastre

/* ------------------------------------------------------------------
   ESCENA BASICA
------------------------------------------------------------------- */
const canvas = document.getElementById('scene');
// Con el efecto retro el suavizado de bordes (antialias) sobra
const renderer = new THREE.WebGLRenderer({ canvas, antialias: CONFIG.pixelSize === 1 });
let pixelSize = CONFIG.pixelSize;

const scene = new THREE.Scene();
// El fondo de la escena 3D usa el mismo color --bg que define index.html (en :root)
const cssBg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
scene.background = new THREE.Color(cssBg || '#14161a');

// Isométrica = cámara ortográfica (los objetos no se ven más pequeños con la distancia)
const ISO = CONFIG.projection.mode === 'isometric';
const camera = ISO
  ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  : new THREE.PerspectiveCamera(40, 1, 0.1, 100);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444455, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(3, 6, 4);
scene.add(sun);

// Grupo que gira: contiene las 4 piezas
const carousel = new THREE.Group();
scene.add(carousel);

if (CONFIG.debugAxes) scene.add(new THREE.AxesHelper(2));

/* ------------------------------------------------------------------
   INTERFAZ (titulo, botones, panel)
------------------------------------------------------------------- */
const labelEl = document.getElementById('label');
const counterEl = document.getElementById('counter');
const navEl = document.getElementById('nav');
const hintEl = document.getElementById('hint');
const backEl = document.getElementById('back');
const pinsEl = document.getElementById('pins');
const loadingEl = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');

const panelEl = document.getElementById('panel');
const panelMeta = document.getElementById('panelMeta');
const panelTitle = document.getElementById('panelTitle');
const panelText = document.getElementById('panelText');
const panelImages = document.getElementById('panelImages');
const panelTags = document.getElementById('panelTags');
const panelLink = document.getElementById('panelLink');

const navButtons = CONFIG.sections.map((name, i) => {
  const b = document.createElement('button');
  b.textContent = name;
  b.addEventListener('click', () => goToSection(i));
  navEl.appendChild(b);
  return b;
});

backEl.addEventListener('click', () => setZoom(false));
document.getElementById('panelClose').addEventListener('click', () => closeWork());

/* ------------------------------------------------------------------
   ESTADO DEL CARRUSEL
   "index" es un entero que puede crecer sin limite (0, 1, 2, 3, 4, 5...)
   para que el giro siempre siga en la misma direccion. La seccion visible
   es index modulo 4.
------------------------------------------------------------------- */
let index = 0;
let zoomed = false;   // true = vista de detalle de la seccion enfocada
let zoomT = 0;        // 0 = vista general, 1 = zoom completo (animado)
let panelT = 0;       // 0 = panel cerrado, 1 = panel abierto (animado)

const mod = (n, m) => ((n % m) + m) % m;
const currentSection = () => mod(index, CONFIG.sections.length);

function sectionHotspots(s) {
  return hotspots.filter((h) => h.section === s);
}

function updateHint() {
  if (!zoomed) {
    hintEl.textContent = 'Desliza para girar · toca el diorama para explorarlo';
  } else if (sectionHotspots(currentSection()).length === 0) {
    hintEl.textContent = 'Esta sección todavía no tiene trabajos';
  } else {
    hintEl.textContent = 'Toca los puntos para ver cada trabajo';
  }
}

function updateUI() {
  const s = currentSection();
  labelEl.style.opacity = 0;
  setTimeout(() => {
    labelEl.textContent = CONFIG.sections[s];
    labelEl.style.opacity = 1;
  }, 150);
  counterEl.textContent = `${s + 1} / ${CONFIG.sections.length}`;
  navButtons.forEach((b, i) => b.classList.toggle('active', i === s));
  updateHint();
}

function goTo(newIndex) {
  if (zoomed) setZoom(false);
  index = newIndex;
  updateUI();
}

// Ir a una seccion concreta por el camino mas corto
function goToSection(target) {
  const n = CONFIG.sections.length;
  let diff = mod(target - currentSection(), n);
  if (diff > n / 2) diff -= n;
  goTo(index + diff);
}

function setZoom(value) {
  if (zoomed === value) return;
  zoomed = value;
  if (!value) {
    closeWork();
    hovered = null;
    pendingHover = null;
    canvas.style.cursor = '';
  }
  document.body.classList.toggle('zoomed', value);
  updateHint();
}

/* ------------------------------------------------------------------
   TRABAJOS INTERACTIVOS (hotspots)
   Un "hotspot" es el objeto mas externo cuyo nombre empieza con
   CONFIG.workPrefix. Se busca en cada pieza al cargarla.
------------------------------------------------------------------- */
const hotspots = [];
const hotspotByObject = new Map();
let hovered = null;
let activeWork = null;
let pendingHover = null;

const worksLC = {};
for (const [key, value] of Object.entries(WORKS)) worksLC[key.toLowerCase()] = value;

function collectHotspots(piece, section, actions = []) {
  const prefix = CONFIG.workPrefix.toLowerCase();
  piece.traverse((o) => {
    if (!o.name.toLowerCase().startsWith(prefix)) return;
    // Si ya esta dentro de otro trabajo (p.ej. las partes de un objeto con
    // varios materiales), solo cuenta el mas externo.
    for (let p = o.parent; p && p !== carousel; p = p.parent) {
      if (hotspotByObject.has(p)) return;
    }
    const h = {
      id: o.name,
      object: o,
      section,
      data: worksLC[o.name.toLowerCase()] || null,
      baseScale: o.scale.clone(),
      // ¿La animación del GLB mueve / escala este trabajo? (entonces el "crecer" se suma a ella)
      animMoves: actions.some((a) => a.getClip().tracks.some((t) => t.name.startsWith(o.name + '.'))),
      animScale: null, // si la animación escala este trabajo: { interp, action } para leer su escala
      k: 1,
      anchor: new THREE.Vector3(),
      pin: null,
    };
    // Si la animación del GLB escala este trabajo, leemos esa escala directamente de la pista:
    // three.js solo reescribe la escala cuando cambia, así que no podemos multiplicar sobre ella.
    for (const a of actions) {
      const track = a.getClip().tracks.find((t) => t.name === o.name + '.scale');
      if (track) {
        h.animScale = { interp: track.createInterpolant(), action: a };
        break;
      }
    }
    hotspots.push(h);
    hotspotByObject.set(o, h);
  });
}

function workFromObject(obj) {
  let found = null;
  for (let o = obj; o && o !== carousel; o = o.parent) {
    const h = hotspotByObject.get(o);
    if (h) found = h; // seguimos subiendo: nos quedamos con el mas externo
  }
  return found;
}

function setupHotspots() {
  // Punto de anclaje de cada pin: centro superior del trabajo, en coordenadas del carrusel
  carousel.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const h of hotspots) {
    box.setFromObject(h.object);
    const top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    h.anchor.copy(carousel.worldToLocal(top));

    const title = h.data ? h.data.title : h.id;
    const pin = document.createElement('button');
    pin.className = 'pin';
    pin.setAttribute('aria-label', title);
    const label = document.createElement('span');
    label.className = 'pin-label';
    label.textContent = title;
    pin.appendChild(label);
    pin.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openWork(h);
    });
    pinsEl.appendChild(pin);
    h.pin = pin;
  }

  // Resumen en la consola (F12) para comprobar que todo se detectó bien
  console.groupCollapsed(`Trabajos detectados: ${hotspots.length}`);
  CONFIG.sections.forEach((name, s) => {
    const names = sectionHotspots(s).map((h) => h.id);
    console.log(`${s + 1}. ${name}:`, names.length ? names.join(', ') : '(ninguno)');
  });
  console.groupEnd();
  for (const h of hotspots) {
    if (!h.data) console.warn(`"${h.id}" existe en el modelo pero no tiene entrada en works.js`);
  }
  const found = new Set(hotspots.map((h) => h.id.toLowerCase()));
  for (const key of Object.keys(WORKS)) {
    if (!found.has(key.toLowerCase())) {
      console.warn(`"${key}" está en works.js pero no se encontró ningún objeto con ese nombre en los GLB`);
    }
  }
}

function openWork(h) {
  activeWork = h;
  const d = h.data;

  panelTitle.textContent = d ? d.title : h.id;
  panelMeta.textContent = d ? [d.year, d.category].filter(Boolean).join(' · ') : '';
  panelText.textContent = d
    ? d.description || ''
    : `Este objeto ("${h.id}") todavía no tiene información. Agrégala en works.js con ese mismo nombre.`;

  panelTags.replaceChildren();
  (d && d.tags ? d.tags : []).forEach((t) => {
    const s = document.createElement('span');
    s.textContent = t;
    panelTags.appendChild(s);
  });

  panelImages.replaceChildren();
  (d && d.images ? d.images : []).forEach((src) => {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = d.title || '';
    img.src = src;
    img.onerror = () => img.remove();
    panelImages.appendChild(img);
  });

  if (d && d.link) {
    panelLink.href = d.link;
    panelLink.textContent = d.linkText || 'Ver más';
    panelLink.style.display = '';
  } else {
    panelLink.style.display = 'none';
  }

  panelEl.scrollTop = 0;
  panelEl.classList.add('open');
  panelEl.setAttribute('aria-hidden', 'false');
  document.body.classList.add('panel-open');
  hotspots.forEach((x) => x.pin && x.pin.classList.toggle('active', x === h));
}

function closeWork() {
  activeWork = null;
  panelEl.classList.remove('open');
  panelEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('panel-open');
  hotspots.forEach((x) => x.pin && x.pin.classList.remove('active'));
}

/* ------------------------------------------------------------------
   RAYCASTING: saber que objeto hay bajo el mouse / dedo
------------------------------------------------------------------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function castRay(x, y) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObject(carousel, true);
}

// Trabajo de la seccion enfocada que esta justo bajo el puntero (o null)
function pickWork(x, y) {
  const hit = castRay(x, y)[0]; // solo el objeto mas cercano: si algo lo tapa, no cuenta
  if (!hit) return null;
  const h = workFromObject(hit.object);
  return h && h.section === currentSection() ? h : null;
}

/* ------------------------------------------------------------------
   CONTROLES: swipe (mouse y dedo), toque, rueda del mouse y teclado
------------------------------------------------------------------- */
let dragging = false;
let moved = false;
let startX = 0;
let startY = 0;
let dragDX = 0;

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  moved = false;
  startX = e.clientX;
  startY = e.clientY;
  dragDX = 0;
  canvas.setPointerCapture(e.pointerId);
  if (!zoomed) canvas.classList.add('dragging');
});

canvas.addEventListener('pointermove', (e) => {
  if (dragging) {
    dragDX = e.clientX - startX;
    if (Math.hypot(dragDX, e.clientY - startY) > TAP_TOLERANCE) moved = true;
    return;
  }
  if (zoomed && e.pointerType === 'mouse') pendingHover = { x: e.clientX, y: e.clientY };
});

function handleTap(x, y) {
  if (!zoomed) {
    if (castRay(x, y).length) setZoom(true); // tocar el diorama -> zoom
    return;
  }
  const h = pickWork(x, y);
  if (h) openWork(h);
  else if (activeWork) closeWork();
  else setZoom(false); // tocar el fondo -> salir del zoom
}

function endDrag(e, cancelled) {
  if (!dragging) return;
  dragging = false;
  canvas.classList.remove('dragging');
  const dx = dragDX;
  dragDX = 0;
  if (cancelled) return;
  if (!moved) {
    handleTap(e.clientX, e.clientY);
    return;
  }
  if (!zoomed && Math.abs(dx) > CONFIG.swipeThreshold) {
    goTo(index + (dx < 0 ? 1 : -1)); // deslizar a la izquierda = siguiente
  }
}
canvas.addEventListener('pointerup', (e) => endDrag(e, false));
canvas.addEventListener('pointercancel', (e) => endDrag(e, true));

let lastWheel = 0;
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (zoomed) return;
    const now = performance.now();
    if (now - lastWheel < CONFIG.wheelCooldown) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 5) return;
    lastWheel = now;
    goTo(index + (delta > 0 ? 1 : -1));
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (activeWork) closeWork();
    else setZoom(false);
    return;
  }
  if (zoomed) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goTo(index + 1);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goTo(index - 1);
});

// Ajuste en vivo del tamaño de pixel: [ = más fino, ] = más tosco
window.addEventListener('keydown', (e) => {
  if (!CONFIG.pixelKeys) return;
  if (e.key === '[') pixelSize = Math.max(1, pixelSize - 1);
  else if (e.key === ']') pixelSize = Math.min(16, pixelSize + 1);
  else return;
  console.log('pixelSize =', pixelSize);
  resize();
});

/* ------------------------------------------------------------------
   CARGA DE LAS 4 PIEZAS
------------------------------------------------------------------- */
const manager = new THREE.LoadingManager();
manager.onProgress = (_url, loaded, total) => {
  loadingText.textContent = `Cargando modelo... ${loaded} / ${total}`;
};
const loader = new GLTFLoader(manager);

// Una entrada por pieza: su grupo, su posición original y la dirección en la que se aleja
const pieces = [];
const mixers = []; // reproductores de animación (uno por pieza que tenga animaciones)

async function loadPieces() {
  const results = await Promise.allSettled(CONFIG.files.map((f) => loader.loadAsync(f)));

  const failed = [];
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      failed.push(CONFIG.files[i]);
      console.error('No se pudo cargar', CONFIG.files[i], r.reason);
      return;
    }
    const piece = r.value.scene;
    piece.name = `seccion_${i + 1}`;
    if (CONFIG.assembly === 'rotate') piece.rotation.y = i * STEP;
    carousel.add(piece);

    // Animaciones del GLB: se reproducen todas en bucle
    const clips = CONFIG.animations.enabled ? r.value.animations || [] : [];
    let actions = [];
    if (clips.length) {
      const mixer = new THREE.AnimationMixer(piece);
      actions = clips.map((clip) => mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play());
      mixer.update(0); // deja la pieza en el primer cuadro de la animación
      mixers.push({ mixer, piece: i });
      console.log(`Animaciones en ${CONFIG.files[i]}:`, clips.map((c) => `${c.name} (${c.duration.toFixed(1)} s)`).join(', '));
    }

    collectHotspots(piece, i, actions);

    // Dirección (en coordenadas del carrusel) hacia la que se aleja esta pieza:
    // pieza 1 = frente, 2 = derecha, 3 = atrás, 4 = izquierda
    const phi = i * STEP - CONFIG.angleOffset;
    pieces.push({
      group: piece,
      base: piece.position.clone(),
      dir: new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi)),
      k: 0,
    });
  });

  if (failed.length) {
    loadingEl.classList.add('error');
    loadingText.innerHTML =
      'No se pudieron cargar estos archivos:<br><br>' +
      failed.join('<br>') +
      '<br><br>Revisa los nombres y que estén dentro de la carpeta "models".<br>' +
      'Tampoco funciona abriendo el HTML con doble clic: usa un servidor local.';
    return false;
  }
  return true;
}

// La dirección en que se aleja cada pieza se calcula a partir de su posición REAL en el
// modelo (el centro de la pieza respecto al centro de la base), no de un orden supuesto.
function setupPieces() {
  carousel.updateMatrixWorld(true);
  const maxDim = Math.max(...new THREE.Box3().setFromObject(carousel).getSize(new THREE.Vector3()).toArray());
  const box = new THREE.Box3();
  const c = new THREE.Vector3();
  pieces.forEach((p) => {
    box.setFromObject(p.group).getCenter(c);
    carousel.worldToLocal(c);
    const len = Math.hypot(c.x, c.z);
    if (len > maxDim * 0.02) p.dir.set(c.x / len, 0, c.z / len); // si no, se queda la dirección supuesta
  });

  console.groupCollapsed('Dirección de cada pieza respecto al centro de la base');
  pieces.forEach((p, i) => {
    const deg = Math.round(THREE.MathUtils.radToDeg(Math.atan2(p.dir.x, p.dir.z)));
    console.log(`Pieza ${i + 1}: ${deg}° (0° = frente, 90° = derecha, 180° = atrás, -90° = izquierda)`);
  });
  console.groupEnd();

  // Aviso si el orden real de las piezas no coincide con el de las secciones
  pieces.forEach((_, k) => {
    const real = frontPieceIndex(k);
    if (real !== k) {
      console.warn(
        `Sección ${k + 1} (${CONFIG.sections[k]}): al frente queda la pieza ${real + 1}, no la ${k + 1}. ` +
        'El orden de tus piezas en el modelo no coincide con el orden de CONFIG.files.'
      );
    }
  });
}

// Pieza que realmente queda al frente (la más cercana a la cámara) con el giro actual
function frontPieceIndex(idx = index) {
  const th = CONFIG.angleOffset - idx * STEP;
  const s = Math.sin(th);
  const c = Math.cos(th);
  let best = 0;
  let bestZ = -Infinity;
  pieces.forEach((p, i) => {
    const z = -p.dir.x * s + p.dir.z * c; // componente hacia la cámara tras girar
    if (z > bestZ) {
      bestZ = z;
      best = i;
    }
  });
  return best;
}

// Posiciones de camara: vista general ("far") y vista de detalle ("near")
const view = {
  farPos: new THREE.Vector3(),
  farTarget: new THREE.Vector3(),
  nearPos: new THREE.Vector3(),
  nearTarget: new THREE.Vector3(),
  maxDim: 1,
  fitW: 1, // (solo isométrica) ancho y alto, en unidades del modelo, que debe abarcar la vista general
  fitH: 1,
};
const lookAtTarget = new THREE.Vector3();

// (solo isométrica) ajusta el área visible a la forma de la pantalla: en celular (vertical) se ajusta al ancho
function updateOrtho() {
  const aspect = window.innerWidth / window.innerHeight;
  const H = Math.max(view.fitH, view.fitW / aspect);
  camera.left = (-H * aspect) / 2;
  camera.right = (H * aspect) / 2;
  camera.top = H / 2;
  camera.bottom = -H / 2;
  camera.updateProjectionMatrix();
}

function frameCamera() {
  const box = new THREE.Box3().setFromObject(carousel);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  console.log('Tamaño total del diorama:', size, 'Centro:', center);

  const off = Math.hypot(center.x, center.z);
  if (off > Math.max(size.x, size.z) * 0.05) {
    console.warn(
      'El centro del modelo NO está en el eje de giro (X=0, Z=0). ' +
      'Las piezas girarán descentradas. Revisa el origen al exportar.'
    );
  }

  const maxDim = Math.max(size.x, size.y, size.z);
  const baseR = Math.max(size.x, size.z) / 2;
  const z = CONFIG.zoom;

  view.farTarget.set(0, center.y, 0);
  view.farPos.set(0, center.y + maxDim * 0.75, maxDim * 1.7);

  const fz = baseR * z.focusZ;
  const fy = center.y + maxDim * z.focusY;
  view.maxDim = maxDim;
  view.nearTarget.set(0, fy, fz);
  view.nearPos.set(0, maxDim * z.height, maxDim * z.distance);
  // Elevación extra: la cámara orbita hacia arriba alrededor del punto de enfoque
  view.nearPos.applyAxisAngle(new THREE.Vector3(1, 0, 0), -THREE.MathUtils.degToRad(z.tilt));
  view.nearPos.add(view.nearTarget);

  if (ISO) {
    // Misma dirección de mirada en la vista general y en el zoom; el acercamiento lo hace camera.zoom
    const e = THREE.MathUtils.degToRad(CONFIG.projection.elevation);
    const offset = new THREE.Vector3(0, Math.sin(e), Math.cos(e)).multiplyScalar(maxDim * 3);
    view.farPos.copy(view.farTarget).add(offset);
    view.nearPos.copy(view.nearTarget).add(offset);

    // Qué tamaño ocupa el diorama visto desde esa dirección (para encuadrarlo y centrarlo)
    camera.position.copy(view.farPos);
    camera.lookAt(view.farTarget);
    camera.updateMatrixWorld();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const corner = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      corner.applyMatrix4(camera.matrixWorldInverse);
      minX = Math.min(minX, corner.x); maxX = Math.max(maxX, corner.x);
      minY = Math.min(minY, corner.y); maxY = Math.max(maxY, corner.y);
    }
    view.fitW = (maxX - minX) * CONFIG.projection.margin;
    view.fitH = (maxY - minY) * CONFIG.projection.margin;
    // centrar: mover cámara y punto de mira hacia el centro de lo que ocupa en pantalla
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const shift = right.multiplyScalar((minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2);
    view.farTarget.add(shift);
    view.farPos.add(shift);
    updateOrtho();
  }

  camera.near = maxDim / 100;
  camera.far = maxDim * 100;
  camera.position.copy(view.farPos);
  camera.lookAt(view.farTarget);
  camera.updateProjectionMatrix();
}

/* ------------------------------------------------------------------
   TAMAÑO DE PANTALLA
------------------------------------------------------------------- */
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // Dibujamos en baja resolución y el CSS (image-rendering: pixelated) lo agranda
  renderer.setPixelRatio(pixelSize > 1 ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(Math.floor(w / pixelSize), Math.floor(h / pixelSize), false);
  camera.aspect = w / h;
  // En pantallas verticales (celular) alejamos un poco para que quepa
  if (ISO) {
    updateOrtho();
  } else {
    camera.fov = w / h < 1 ? 55 : 40;
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
resize();

/* ------------------------------------------------------------------
   ANIMACION
------------------------------------------------------------------- */
const clock = new THREE.Clock();
const tmpV = new THREE.Vector3();

// Posición del cursor normalizada (-1 a 1) para el movimiento sutil de cámara
const pointerN = new THREE.Vector2(0, 0);
const parallax = new THREE.Vector2(0, 0);
window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return; // en celular no hay cursor
  pointerN.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
});
document.documentElement.addEventListener('mouseleave', () => pointerN.set(0, 0));

function updateHover() {
  if (!pendingHover) return;
  const { x, y } = pendingHover;
  pendingHover = null;
  if (!zoomed) return;
  hovered = pickWork(x, y);
  canvas.style.cursor = hovered ? 'pointer' : '';
}

const pinBox = new THREE.Box3();

function updatePins() {
  const show = CONFIG.showPins && zoomed && zoomT > 0.85;
  const s = currentSection();
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const hs of hotspots) {
    if (!hs.pin) continue;
    const visible = show && hs.section === s;
    hs.pin.classList.toggle('visible', visible);
    if (!visible) continue;
    if (hs.animMoves) {
      // el trabajo se mueve con su animación: recalculamos dónde queda su punto de anclaje
      pinBox.setFromObject(hs.object);
      hs.anchor.copy(carousel.worldToLocal(tmpV.set((pinBox.min.x + pinBox.max.x) / 2, pinBox.max.y, (pinBox.min.z + pinBox.max.z) / 2)));
    }
    tmpV.copy(hs.anchor);
    carousel.localToWorld(tmpV);
    tmpV.project(camera);
    const behind = tmpV.z > 1;
    hs.pin.style.display = behind ? 'none' : '';
    hs.pin.style.transform = `translate(${(tmpV.x * 0.5 + 0.5) * w}px, ${(-tmpV.y * 0.5 + 0.5) * h}px)`;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // --- giro del carrusel ---
  const base = CONFIG.angleOffset - index * STEP;
  const live = dragging && !zoomed
    ? THREE.MathUtils.clamp(dragDX * CONFIG.dragFollow, -STEP * 0.5, STEP * 0.5)
    : 0;
  const target = base + live;
  carousel.rotation.y += (target - carousel.rotation.y) * (1 - Math.exp(-CONFIG.smoothing * dt));

  // --- zoom de camara ---
  zoomT += ((zoomed ? 1 : 0) - zoomT) * (1 - Math.exp(-CONFIG.zoom.smoothing * dt));
  if (Math.abs(zoomT - (zoomed ? 1 : 0)) < 0.0005) zoomT = zoomed ? 1 : 0;
  camera.position.lerpVectors(view.farPos, view.nearPos, zoomT);
  lookAtTarget.lerpVectors(view.farTarget, view.nearTarget, zoomT);
  if (ISO) {
    camera.zoom = THREE.MathUtils.lerp(1, CONFIG.projection.zoomIn, zoomT); // el "acercarse" de la ortográfica
    camera.updateProjectionMatrix();
  }

  // --- movimiento sutil de cámara siguiendo al cursor ---
  const P = CONFIG.parallax;
  const pk = 1 - Math.exp(-P.smoothing * dt);
  parallax.x += (pointerN.x - parallax.x) * pk;
  parallax.y += (pointerN.y - parallax.y) * pk;
  const amt = THREE.MathUtils.lerp(P.overview, P.zoomed, zoomT) * view.maxDim;
  camera.position.x += parallax.x * amt;
  camera.position.y -= parallax.y * amt * 0.6;
  camera.lookAt(lookAtTarget);

  // --- el modelo se corre para dejar espacio al panel de información ---
  panelT += ((activeWork ? 1 : 0) - panelT) * (1 - Math.exp(-CONFIG.panelShift.smoothing * dt));
  if (panelT > 0.001) {
    const dist = camera.position.distanceTo(lookAtTarget);
    const perPx = ISO
      ? (camera.top - camera.bottom) / camera.zoom / window.innerHeight
      : (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / window.innerHeight;
    const narrow = window.innerWidth <= 700; // en celular el panel sube desde abajo
    const px = (narrow ? panelEl.offsetHeight + 24 : panelEl.offsetWidth + 32) / 2;
    const shift = px * perPx * CONFIG.panelShift.amount * panelT;
    // Mover la cámara (sin cambiar su orientación) desplaza la imagen al lado contrario
    tmpV.set(narrow ? 0 : 1, narrow ? -1 : 0, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(tmpV, shift);
  }

  camera.updateMatrixWorld(); // para que los pines usen la cámara de este mismo cuadro

  // --- las secciones que no están en foco se alejan al hacer zoom ---
  const S = CONFIG.spread;
  const sk = 1 - Math.exp(-S.smoothing * dt);
  const cur = frontPieceIndex(); // la pieza en foco; las demás se alejan RELATIVO a ella
  pieces.forEach((p, i) => {
    p.k += ((zoomed && i !== cur ? 1 : 0) - p.k) * sk;
    p.group.position.copy(p.base).addScaledVector(p.dir, S.distance * view.maxDim * p.k);
    p.group.position.y -= S.drop * view.maxDim * p.k;
  });

  // --- animaciones de los GLB ---
  const focus = CONFIG.animations.pauseOutOfFocus ? cur : -1;
  for (const m of mixers) {
    // fuera de foco (si se pidió pausar) el tiempo no avanza, pero la pose se mantiene
    m.mixer.update(focus === -1 || m.piece === focus ? dt * CONFIG.animations.speed : 0);
  }

  // --- trabajos: hover, "crecer" y pines ---
  updateHover();
  for (const hs of hotspots) {
    const goal = zoomed && (hs === hovered || hs === activeWork) ? CONFIG.hoverScale : 1;
    hs.k += (goal - hs.k) * (1 - Math.exp(-12 * dt));
    if (hs.animScale) {
      const v = hs.animScale.interp.evaluate(hs.animScale.action.time); // escala animada en este instante
      hs.object.scale.set(v[0], v[1], v[2]).multiplyScalar(hs.k);
    }
    else hs.object.scale.copy(hs.baseScale).multiplyScalar(hs.k);
  }
  carousel.updateMatrixWorld(true);
  updatePins();

  renderer.render(scene, camera);
}

/* ------------------------------------------------------------------
   INICIO
------------------------------------------------------------------- */
updateUI();
const ok = await loadPieces();
if (ok) {
  setupPieces();
  setupHotspots();
  frameCamera();
  carousel.rotation.y = CONFIG.angleOffset;
  updateHint();
  loadingEl.classList.add('done');
}
animate();
