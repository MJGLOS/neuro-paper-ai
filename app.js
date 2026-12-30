/* NeuroPaper AI: interfaz.
   Vistas: inicio (login o subida) → analizando → resultados. Todo el texto del modelo se pinta con
   textContent, nunca como HTML. */

'use strict';

// ── Configuración ──────────────────────────────────────────────
// La clave anon es pública por diseño (va en el navegador); la de Anthropic vive solo en la función,
// y la función exige una sesión de usuario.
const SUPABASE_URL = 'https://yfnszxyecqwsgncpswqi.supabase.co';
const FUNCTION_URL = SUPABASE_URL + '/functions/v1/analyze';
const ANON_KEY     = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmbnN6eHllY3F3c2duY3Bzd3FpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1ODk0MzEsImV4cCI6MjExNDE2NTQzMX0.jNZd6z4Y5-AX4JZSL6I24Gv0tDCbojkYZlfWkF07Rr8';
const MAX_BYTES    = 10 * 1024 * 1024; // la función también rechaza más de 100 páginas

const ERRORS = {
  400: 'El archivo no parece un PDF válido.',
  413: 'El PDF supera los 10 MB o las 100 páginas.',
  422: 'No logramos un análisis confiable de este documento. Intenta de nuevo.',
};

const $ = (id) => document.getElementById(id);

// ── Utilidades ─────────────────────────────────────────────────
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name) {
  const i = el('i', `ph ph-${name}`);
  i.setAttribute('aria-hidden', 'true');
  return i;
}

function pageRef(pages) {
  return el('span', 'page-ref', `p. ${pages.join(', ')}`);
}

let toastTimer;
function showToast(message, ms = 3500) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
}

// ── Vistas ─────────────────────────────────────────────────────
let view = 'landing';

function setView(next) {
  view = next;
  for (const id of ['hero', 'features', 'planes']) $(id).hidden = next !== 'landing';
  $('processingPanel').hidden = next !== 'processing';
  $('resultsPanel').hidden    = next !== 'results';
  showAuth();
  window.scrollTo({ top: 0 });
}

// ── Sesión (enlace mágico) ─────────────────────────────────────
// Si el enlace falla (vencido o ya usado), Supabase vuelve con el error en el # de la URL
const authError = new URLSearchParams(location.hash.slice(1)).get('error_description');
if (authError) {
  console.error('auth:', location.hash);
  showToast(`El enlace no funcionó (${authError}). Pide uno nuevo.`, 10000);
  history.replaceState(null, '', location.pathname);
}

const sb = supabase.createClient(SUPABASE_URL, ANON_KEY);
let session = null;

function showAuth() {
  const signedIn = session !== null;
  $('loginWrap').hidden  = signedIn;
  $('uploadWrap').hidden = !signedIn;
  $('userEmail').hidden  = !signedIn;
  $('logoutBtn').hidden  = !signedIn;
  $('navLogin').hidden   = signedIn;
  $('userAvatar').hidden = !signedIn;
  $('userEmail').textContent  = signedIn ? session.user.email : '';
  $('userAvatar').textContent = signedIn ? session.user.email[0].toUpperCase() : '';
}

sb.auth.onAuthStateChange((_event, newSession) => {
  session = newSession;
  showAuth();
});

$('loginWrap').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('loginEmail');
  if (!email.checkValidity()) {
    showToast('Escribe un correo válido.');
    email.focus();
    return;
  }
  $('loginBtn').disabled = true;
  const { error } = await sb.auth.signInWithOtp({
    email: email.value.trim(),
    options: { emailRedirectTo: location.origin + location.pathname },
  });
  $('loginBtn').disabled = false;
  if (error) console.error('signInWithOtp:', error);
  showToast(error ? 'No pudimos enviar el enlace. Intenta en unos minutos.' : 'Listo. Revisa tu correo y abre el enlace.', 6000);
});

$('logoutBtn').addEventListener('click', () => {
  sb.auth.signOut();
  setView('landing');
});

// El menú apunta a secciones del inicio: volver a él si estamos en otra vista
document.querySelectorAll('.navlink').forEach((a) => a.addEventListener('click', () => { if (view !== 'landing') setView('landing'); }));

// "Entrar" y "Empezar gratis" llevan al formulario (o a la subida, si ya hay sesión)
for (const id of ['startBtn', 'navLogin']) {
  $(id).addEventListener('click', () => {
    if (view !== 'landing') setView('landing');
    setTimeout(() => (session ? $('fileInput') : $('loginEmail')).focus({ preventScroll: true }), 400);
  });
}

// ── Subida ─────────────────────────────────────────────────────
$('fileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) processFile(file);
});

const dropzone = $('uploadWrap');
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('drag-over');
  processFile(e.dataTransfer.files[0]);
});

function processFile(file) {
  if (!file || file.type !== 'application/pdf') {
    showToast('Sube un archivo PDF.');
    return;
  }
  if (file.size > MAX_BYTES) {
    showToast('El archivo supera los 10 MB.');
    return;
  }
  $('paperName').textContent = file.name;
  setView('processing');

  const reader = new FileReader();
  reader.onerror = () => {
    showToast('No pudimos leer el archivo.');
    setView('landing');
  };
  reader.onload = () => callAPI(reader.result.split(',')[1], file.name);
  reader.readAsDataURL(file);
}

// ── Función de análisis ────────────────────────────────────────
async function callAPI(base64PDF, fileName) {
  try {
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ pdf: base64PDF, file_name: fileName }),
    });
    if (response.status === 401) {
      showToast('Tu sesión expiró. Entra de nuevo con tu correo.');
      await sb.auth.signOut();
      setView('landing');
      return;
    }
    if (!response.ok) {
      showToast(ERRORS[response.status] || 'El servicio de IA falló. Intenta en unos minutos.', 6000);
      setView('landing');
      return;
    }
    renderResults((await response.json()).result, fileName);
  } catch (err) {
    console.error('callAPI:', err);
    showToast('No hay conexión con el servicio. Intenta de nuevo.');
    setView('landing');
  }
}

// ── Resultados ─────────────────────────────────────────────────
let quizScore = 0;
let quizAnswered = 0;
let quizTotal = 0;

function renderResults(data, fileName) {
  $('resultsTitle').textContent = fileName;

  // Resumen: cada afirmación con sus páginas
  const claims = el('ol', 'claims');
  data.summary.forEach((claim) => {
    const li = el('li', '', claim.text + ' ');
    li.appendChild(pageRef(claim.pages));
    claims.appendChild(li);
  });
  $('summaryText').replaceChildren(claims);

  $('simpleText').textContent = data.simple;

  $('conceptsCloud').replaceChildren(...data.concepts.map((c) => {
    const item = el('div', 'concept');
    const dd = el('dd', '', c.definition + ' ');
    dd.appendChild(pageRef(c.pages));
    item.append(el('dt', '', c.term), dd);
    return item;
  }));

  // Quiz (las opciones ya vienen barajadas desde la función)
  quizScore = 0;
  quizAnswered = 0;
  quizTotal = data.quiz.length;
  $('quizList').replaceChildren(...data.quiz.map((q, qi) => {
    const item = el('div', 'q');
    const text = el('p', 'q-text');
    text.append(el('span', 'q-num', `${qi + 1}.`), q.question);

    const opts = el('div', 'q-opts');
    opts.setAttribute('role', 'group');
    opts.setAttribute('aria-label', `Opciones de la pregunta ${qi + 1}`);
    const fb = el('div', 'q-fb');
    fb.hidden = true;
    fb.setAttribute('aria-live', 'polite');
    const explanation = `${q.explanation} (p. ${q.pages.join(', ')})`;

    const buttons = q.options.map((opt, oi) => {
      const btn = el('button', 'q-opt');
      btn.type = 'button';
      btn.append(el('span', 'q-letter', 'ABCD'[oi]), el('span', '', opt));
      btn.addEventListener('click', () => pickAnswer(buttons, fb, oi, q.correct, explanation));
      return btn;
    });
    opts.append(...buttons);
    item.append(text, opts, fb);
    return item;
  }));
  refreshScore();

  // Debate, con botón para copiar cada pregunta
  $('debateList').replaceChildren(...data.debate.map((question) => {
    const li = el('li');
    const copy = el('button', 'copy-btn');
    copy.type = 'button';
    copy.setAttribute('aria-label', 'Copiar pregunta');
    copy.appendChild(icon('copy'));
    copy.addEventListener('click', () => {
      navigator.clipboard.writeText(question)
        .then(() => showToast('Pregunta copiada.'))
        .catch(() => showToast('No se pudo copiar.'));
    });
    li.append(el('span', '', question), copy);
    return li;
  }));

  selectTab('summary');
  setView('results');
}

function pickAnswer(buttons, fb, selected, correct, explanation) {
  buttons.forEach((b) => { b.disabled = true; });
  const mark = (btn, cls, iconName, label) => {
    btn.classList.add(cls);
    btn.querySelector('.q-letter').replaceChildren(icon(iconName), el('span', 'sr-only', label));
  };
  mark(buttons[correct], 'correct', 'check-circle', 'Correcta: ');
  const ok = selected === correct;
  if (!ok) mark(buttons[selected], 'wrong', 'x-circle', 'Tu respuesta: ');
  fb.replaceChildren(icon(ok ? 'check-circle' : 'info'), el('span', '', (ok ? 'Correcto. ' : 'No era esa. ') + explanation));
  fb.className = 'q-fb ' + (ok ? 'ok' : 'bad');
  fb.hidden = false;

  if (ok) quizScore++;
  quizAnswered++;
  refreshScore();
}

function refreshScore() {
  $('scoreText').textContent = `${quizScore}/${quizTotal}`;
  $('scoreRing').style.setProperty('--pct', quizTotal ? quizScore / quizTotal : 0);
  $('quizScore').textContent = quizAnswered ? `${quizScore}/${quizAnswered}` : '';
  $('scoreHint').textContent = quizAnswered === 0 ? 'Aún sin responder'
    : quizAnswered < quizTotal ? `Respondiste ${quizAnswered} de ${quizTotal}`
    : 'Quiz completo';
}

// ── Pestañas (con flechas del teclado) ─────────────────────────
const tabs = [...document.querySelectorAll('.tab')];

function selectTab(name, focus = false) {
  for (const tab of tabs) {
    const on = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(`tab-${tab.dataset.tab}`).hidden = !on;
    if (on && focus) tab.focus();
  }
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab.dataset.tab));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) e.preventDefault();
    if (step) selectTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
    if (e.key === 'Home') selectTab(tabs[0].dataset.tab, true);
    if (e.key === 'End') selectTab(tabs[tabs.length - 1].dataset.tab, true);
  });
});

$('newBtn').addEventListener('click', () => {
  $('fileInput').value = '';
  setView('landing');
});

// ── Parallax con el puntero en el inicio ──────────────────────
// Solo con mouse y si la persona no pidió reducir movimiento. El CSS usa --px y --py (de -0.5 a 0.5).
if (matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  const hero = $('hero');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', 0);
    hero.style.setProperty('--py', 0);
  });
}
