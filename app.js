/* ═══════════════════════════════════════════
   NeuroPaper AI — app.js
   ═══════════════════════════════════════════ */

'use strict';

// ── State ──────────────────────────────────────────────────────
const MAX_BYTES = 10 * 1024 * 1024; // la función también rechaza más de 100 páginas
let quizScore    = 0;
let quizAnswered = 0;
let quizTotal    = 0;

// ── Drag & Drop ────────────────────────────────────────────────
function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('uploadZone').classList.add('drag-over');
}

function handleDragLeave() {
  document.getElementById('uploadZone').classList.remove('drag-over');
}

function handleDrop(e) {
  e.preventDefault();
  document.getElementById('uploadZone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') {
    processFile(file);
  } else {
    showToast('⚠️ Por favor sube un archivo PDF');
  }
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) processFile(file);
}

// ── File Processing ────────────────────────────────────────────
function processFile(file) {
  if (file.size > MAX_BYTES) {
    showToast('⚠️ El archivo supera los 10 MB');
    return;
  }

  // Show processing, hide upload
  document.getElementById('uploadWrap').style.display = 'none';
  document.getElementById('processingPanel').classList.add('active');
  document.getElementById('paperName').textContent = file.name;

  // Animate progress steps
  const stepIds  = ['ps1', 'ps2', 'ps3', 'ps4', 'ps5'];
  const progPcts = [15, 35, 55, 75, 92];
  let stepIndex  = 0;

  const tick = setInterval(() => {
    // Mark previous step as done
    if (stepIndex > 0) {
      const prev = document.getElementById(stepIds[stepIndex - 1]);
      prev.className = 'proc-step done';
      prev.querySelector('.ps-icon').textContent = '✓';
    }
    // Activate next step
    if (stepIndex < stepIds.length) {
      document.getElementById(stepIds[stepIndex]).className = 'proc-step active';
      document.getElementById('progFill').style.width = progPcts[stepIndex] + '%';
      stepIndex++;
    } else {
      clearInterval(tick);
    }
  }, 650);

  // Read file and call API
  const reader = new FileReader();
  reader.onerror = () => {
    clearInterval(tick);
    showToast('❌ Error al leer el archivo');
    resetApp();
  };
  reader.onload = async (e) => {
    const base64 = e.target.result.split(',')[1];
    await callAPI(base64, file.name);
  };
  reader.readAsDataURL(file);
}

// ── Supabase: sesión y función de análisis ─────────────────────
// La clave anon es pública por diseño (va en el navegador); la de Anthropic vive solo en la función,
// y la función exige una sesión de usuario.
const SUPABASE_URL = 'https://yfnszxyecqwsgncpswqi.supabase.co';
const FUNCTION_URL = SUPABASE_URL + '/functions/v1/analyze';
const ANON_KEY     = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmbnN6eHllY3F3c2duY3Bzd3FpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1ODk0MzEsImV4cCI6MjExNDE2NTQzMX0.jNZd6z4Y5-AX4JZSL6I24Gv0tDCbojkYZlfWkF07Rr8';

// Si el enlace mágico falla (vencido o ya usado), Supabase vuelve con el error en el # de la URL
const authError = new URLSearchParams(location.hash.slice(1)).get('error_description');
if (authError) {
  console.error('auth:', location.hash);
  showToast(`⚠️ El enlace no funcionó (${authError}). Pide uno nuevo`, 10000);
  history.replaceState(null, '', location.pathname);
}

const sb = supabase.createClient(SUPABASE_URL, ANON_KEY);
let session = null;

// Muestra el login o la zona de subida según haya sesión
function showAuth() {
  const signedIn = session !== null;
  const busy = ['processingPanel', 'resultsPanel'].some((id) => document.getElementById(id).classList.contains('active'));
  document.getElementById('loginWrap').style.display  = signedIn ? 'none' : 'block';
  document.getElementById('uploadWrap').style.display = signedIn && !busy ? 'block' : 'none';
  document.getElementById('userEmail').style.display  = signedIn ? '' : 'none';
  document.getElementById('logoutBtn').style.display  = signedIn ? '' : 'none';
  document.getElementById('userEmail').textContent    = signedIn ? session.user.email : '';
}

sb.auth.onAuthStateChange((_event, newSession) => {
  session = newSession;
  showAuth();
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  btn.disabled = true;
  const { error } = await sb.auth.signInWithOtp({
    email: document.getElementById('loginEmail').value.trim(),
    options: { emailRedirectTo: location.origin + location.pathname },
  });
  btn.disabled = false;
  if (error) console.error('signInWithOtp:', error);
  showToast(error ? '⚠️ No pudimos enviar el enlace. Intenta en unos minutos' : '📧 Revisa tu correo y abre el enlace');
});

document.getElementById('logoutBtn').addEventListener('click', () => sb.auth.signOut());

const ERRORS = {
  400: '⚠️ El archivo no parece un PDF válido',
  413: '⚠️ El PDF supera los 10 MB o las 100 páginas',
  422: '❌ No logramos un análisis confiable de este documento. Intenta de nuevo',
};

async function callAPI(base64PDF, fileName) {
  try {
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ pdf: base64PDF, file_name: fileName }),
    });
    if (response.status === 401) {
      showToast('🔑 Tu sesión expiró. Entra de nuevo con tu correo');
      await sb.auth.signOut();
      resetApp();
      return;
    }
    if (!response.ok) {
      showToast(ERRORS[response.status] || '❌ El servicio de IA falló. Intenta en unos minutos');
      resetApp();
      return;
    }
    renderResults((await response.json()).result);
  } catch (err) {
    console.error('callAPI error:', err);
    showToast('❌ No hay conexión con el servicio. Intenta de nuevo');
    resetApp();
  }
}

// ── Render Results ─────────────────────────────────────────────
// Todo con textContent: el texto del modelo nunca se interpreta como HTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function pageRef(pages) {
  return el('span', 'page-ref', `p. ${pages.join(', ')}`);
}

function renderResults(data) {
  // Complete the progress bar
  document.getElementById('progFill').style.width = '100%';

  setTimeout(() => {
    document.getElementById('processingPanel').classList.remove('active');
    document.getElementById('resultsPanel').classList.add('active');

    // -- Resumen: cada afirmación con sus páginas
    const list = el('ul', 'claim-list');
    data.summary.forEach((claim) => {
      const li = el('li', '', claim.text + ' ');
      li.appendChild(pageRef(claim.pages));
      list.appendChild(li);
    });
    document.getElementById('summaryText').replaceChildren(list);

    document.getElementById('simpleText').textContent = data.simple;

    // -- Conceptos
    const cloud = document.getElementById('conceptsCloud');
    cloud.replaceChildren(...data.concepts.map((c, i) => {
      const row = el('div', 'concept-row');
      row.style.animationDelay = (i * 0.06) + 's';
      row.append(el('span', 'concept-item', c.term), el('span', 'concept-def', c.definition + ' '), pageRef(c.pages));
      return row;
    }));

    // -- Quiz
    quizScore    = 0;
    quizAnswered = 0;
    quizTotal    = data.quiz.length;

    document.getElementById('quizList').replaceChildren(...data.quiz.map((q, qi) => {
      const item = el('div', 'quiz-item');
      const text = el('div', 'quiz-q-text');
      text.append(el('span', 'q-num', `Q${qi + 1}`), ' ' + q.question);

      const opts = el('div', 'quiz-opts');
      opts.id = `qo-${qi}`;
      const explanation = `${q.explanation} (p. ${q.pages.join(', ')})`;
      q.options.forEach((opt, oi) => {
        const btn = el('button', 'quiz-opt', `${'ABCD'[oi]}) ${opt}`);
        btn.addEventListener('click', () => pickAnswer(qi, oi, q.correct, explanation));
        opts.appendChild(btn);
      });

      const fb = el('div', 'quiz-fb');
      fb.id = `qf-${qi}`;
      item.append(text, opts, fb);
      return item;
    }));

    refreshScore();

    // -- Debate
    document.getElementById('debateList').replaceChildren(...data.debate.map((question, i) => {
      const item = el('div', 'debate-item');
      const body = el('div');
      body.append(el('div', 'debate-text', question), el('div', 'debate-hint', 'Clic para copiar'));
      item.append(el('div', 'debate-badge', String(i + 1)), body);
      item.addEventListener('click', () => {
        navigator.clipboard.writeText(question)
          .then(() => showToast('📋 Pregunta copiada'))
          .catch(() => showToast('⚠️ No se pudo copiar'));
      });
      return item;
    }));

    // Scroll & notify
    document.getElementById('resultsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('✅ ¡Análisis completado!');

  }, 400);
}

// ── Quiz ───────────────────────────────────────────────────────
function pickAnswer(questionIndex, selectedIndex, correctIndex, explanation) {
  const opts = document.querySelectorAll(`#qo-${questionIndex} .quiz-opt`);
  const fb   = document.getElementById(`qf-${questionIndex}`);

  // Disable all options
  opts.forEach(opt => { opt.disabled = true; });

  // Mark correct / wrong
  opts[correctIndex].classList.add('correct');
  if (selectedIndex !== correctIndex) {
    opts[selectedIndex].classList.add('wrong');
  }

  const isCorrect = selectedIndex === correctIndex;

  // Show feedback
  fb.textContent = isCorrect
    ? `✓ ¡Correcto! ${explanation}`
    : `✗ Incorrecto. ${explanation}`;
  fb.className = 'quiz-fb ' + (isCorrect ? 'ok' : 'bad');

  if (isCorrect) quizScore++;
  quizAnswered++;
  refreshScore();
}

function refreshScore() {
  const display = `${quizScore} / ${quizAnswered > 0 ? quizAnswered : quizTotal}`;
  document.getElementById('quizScore').textContent  = display;
  document.getElementById('scoreText').textContent  = display;

  if (quizAnswered > 0) {
    document.getElementById('scorePill').classList.add('visible');
  }
}

// ── Tabs ───────────────────────────────────────────────────────
function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));

  document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
  document.getElementById(`tab-${tabName}`).classList.add('active');
}

// ── Reset ──────────────────────────────────────────────────────
function resetApp() {
  document.getElementById('processingPanel').classList.remove('active');
  document.getElementById('resultsPanel').classList.remove('active');
  document.getElementById('fileInput').value                = '';
  document.getElementById('progFill').style.width           = '0%';
  document.getElementById('scorePill').classList.remove('visible');

  // Reset step indicators
  ['ps1', 'ps2', 'ps3', 'ps4', 'ps5'].forEach((id, i) => {
    const el = document.getElementById(id);
    el.className = i === 0 ? 'proc-step active' : 'proc-step';
    el.querySelector('.ps-icon').textContent = '●';
  });

  showAuth();
  switchTab('summary');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Navigation ─────────────────────────────────────────────────
function scrollToPricing() {
  document.getElementById('pricingSection').scrollIntoView({ behavior: 'smooth' });
}

// ── Toast ──────────────────────────────────────────────────────
function showToast(message, ms = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), ms);
}
