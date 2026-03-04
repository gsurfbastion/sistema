/*
  Script principal do Sistema Sentinel.
  Centraliza autenticação, proteção de rotas, sidebar responsiva,
  renderização de câmeras e simulação de eventos de monitoramento.
*/

const AUTH_KEY = 'sentinelAuth';
const ARM_STATE_KEY = 'sentinelArmed';

const DEMO_CREDENTIALS = {
  email: 'admin@alarme.com',
  password: '123456'
};

const cameraData = [
  { name: 'Entrada Principal', online: true },
  { name: 'Recepção', online: true },
  { name: 'Corredor Norte', online: false },
  { name: 'Estacionamento', online: true },
  { name: 'Depósito', online: true },
  { name: 'Portão de Carga', online: true }
];

const eventTemplates = [
  { message: 'Movimento detectado', severity: 'médio', icon: 'heroicons:eye' },
  { message: 'Porta aberta', severity: 'baixo', icon: 'heroicons:door-open' },
  { message: 'Alarme disparado', severity: 'crítico', icon: 'heroicons:exclamation-triangle' },
  { message: 'Sistema armado/desarmado', severity: 'médio', icon: 'heroicons:shield-exclamation' }
];

const severityStyle = {
  baixo: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/10',
  médio: 'text-amber-300 border-amber-500/20 bg-amber-500/10',
  crítico: 'text-rose-300 border-rose-500/20 bg-rose-500/10 critical-blink'
};

function getSession() {
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
}

function saveSession(email) {
  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify({
      email,
      token: `token-${Date.now()}`,
      createdAt: new Date().toISOString()
    })
  );
}

function requireAuth() {
  const session = getSession();
  const page = window.location.pathname.split('/').pop();
  const isLoginPage = page === 'index.html' || page === '';

  if (!session && !isLoginPage) {
    window.location.href = 'index.html';
    return null;
  }

  if (session && isLoginPage) {
    window.location.href = 'dashboard.html';
    return null;
  }

  return session;
}

function showMessage(target, kind, text) {
  target.className = `mt-5 rounded-xl border px-4 py-3 text-sm ${
    kind === 'error'
      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
  }`;
  target.textContent = text;
  target.classList.remove('hidden');
}

function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const alertBox = document.getElementById('loginAlert');
  const loginButton = document.getElementById('loginButton');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!email || !password) {
      showMessage(alertBox, 'error', 'Preencha email e senha para continuar.');
      return;
    }

    // Simula autenticação assíncrona com loading curto.
    loginButton.disabled = true;
    loginButton.innerHTML = '<span class="h-4 w-4 rounded-full border-2 border-slate-900 border-t-transparent animate-spin"></span> Validando...';

    setTimeout(() => {
      if (email === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password) {
        saveSession(email);
        showMessage(alertBox, 'success', 'Autenticação realizada com sucesso. Redirecionando...');
        window.location.href = 'dashboard.html';
      } else {
        showMessage(alertBox, 'error', 'Credenciais inválidas. Tente novamente com o usuário de teste.');
        loginButton.disabled = false;
        loginButton.innerHTML = '<iconify-icon icon="heroicons:lock-closed"></iconify-icon> Entrar';
      }
    }, 900);
  });
}

function initLogout() {
  const logoutButton = document.getElementById('logoutButton');
  if (!logoutButton) return;

  logoutButton.addEventListener('click', () => {
    localStorage.removeItem(AUTH_KEY);
    window.location.href = 'index.html';
  });
}

function initSidebar() {
  const menuButton = document.getElementById('menuButton');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');

  if (!menuButton || !sidebar || !overlay) return;

  function toggleSidebar(show) {
    sidebar.classList.toggle('-translate-x-full', !show);
    overlay.classList.toggle('hidden', !show);
  }

  menuButton.addEventListener('click', () => toggleSidebar(true));
  overlay.addEventListener('click', () => toggleSidebar(false));
}

function initDashboard(session) {
  if (!document.getElementById('profileEmail')) return;

  const profileEmail = document.getElementById('profileEmail');
  const topbarUser = document.getElementById('topbarUser');
  profileEmail.textContent = session?.email || 'admin@alarme.com';
  if (topbarUser) topbarUser.textContent = session?.email || '';

  const armToggle = document.getElementById('armToggle');
  let armed = localStorage.getItem(ARM_STATE_KEY);
  armed = armed === null ? true : armed === 'true';

  const applyArmState = () => {
    armToggle.textContent = armed ? 'Sistema Armado' : 'Sistema Desarmado';
    armToggle.className = `w-full rounded-lg py-2 font-medium transition ${
      armed
        ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
        : 'bg-amber-500/20 border border-amber-500/30 text-amber-200'
    }`;
  };

  applyArmState();
  armToggle?.addEventListener('click', () => {
    armed = !armed;
    localStorage.setItem(ARM_STATE_KEY, armed);
    applyArmState();
  });

  const latencyIndicator = document.getElementById('latencyIndicator');
  if (latencyIndicator) {
    setInterval(() => {
      const latency = Math.floor(Math.random() * 45) + 15;
      latencyIndicator.textContent = `Latência: ${latency}ms`;
    }, 2500);
  }
}

function initCameras() {
  const cameraGrid = document.getElementById('cameraGrid');
  if (!cameraGrid) return;

  cameraGrid.innerHTML = cameraData
    .map(
      (camera) => `
      <article class="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden hover:-translate-y-1 hover:shadow-2xl transition duration-300">
        <div class="h-40 bg-gradient-to-br from-slate-900 to-slate-700 relative flex items-center justify-center">
          <span class="absolute top-3 left-3 text-xs px-2 py-1 rounded-md ${
            camera.online ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
          }">${camera.online ? 'Online' : 'Offline'}</span>
          <span class="absolute top-3 right-3 text-xs px-2 py-1 rounded-md bg-rose-500/20 text-rose-300 flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-rose-400 animate-pulse"></span>
            REC
          </span>
          <iconify-icon icon="heroicons:video-camera-solid" class="text-5xl text-slate-500"></iconify-icon>
        </div>
        <div class="p-4 flex items-center justify-between">
          <h3 class="font-semibold">${camera.name}</h3>
          <span class="h-3 w-3 rounded-full ${camera.online ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
        </div>
      </article>
    `
    )
    .join('');
}

function initMonitoring() {
  const eventsList = document.getElementById('eventsList');
  if (!eventsList) return;

  const clearButton = document.getElementById('clearEvents');

  const addEvent = (event) => {
    const time = new Date().toLocaleTimeString('pt-BR');
    const item = document.createElement('article');
    item.className = `border rounded-xl p-4 bg-slate-800/90 border-slate-700 flex items-center justify-between gap-3 ${severityStyle[event.severity] || ''}`;
    item.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="h-10 w-10 rounded-xl bg-slate-900/70 border border-slate-700 flex items-center justify-center">
          <iconify-icon icon="${event.icon}" class="text-lg"></iconify-icon>
        </div>
        <div>
          <p class="font-medium">${event.message}</p>
          <p class="text-xs text-slate-400">${time}</p>
        </div>
      </div>
      <span class="text-xs uppercase tracking-wider">${event.severity}</span>
    `;

    eventsList.prepend(item);

    const maxEvents = 15;
    while (eventsList.children.length > maxEvents) {
      eventsList.removeChild(eventsList.lastChild);
    }
  };

  // Popula eventos iniciais para não iniciar vazio.
  for (let i = 0; i < 4; i++) {
    addEvent(eventTemplates[i]);
  }

  setInterval(() => {
    const randomEvent = eventTemplates[Math.floor(Math.random() * eventTemplates.length)];
    addEvent(randomEvent);
  }, 4000);

  clearButton?.addEventListener('click', () => {
    eventsList.innerHTML = '';
  });
}

(function bootstrap() {
  const session = requireAuth();
  initLogin();
  initLogout();
  initSidebar();
  initDashboard(session);
  initCameras();
  initMonitoring();
})();
