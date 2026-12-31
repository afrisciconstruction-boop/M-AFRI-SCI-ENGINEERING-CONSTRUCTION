const APP_CONFIG = window.__APP_CONFIG__ || {};
const DEFAULT_WEB_API_ROOT = 'https://cdynikgclmfwuqdjnqbu.supabase.co/functions/v1/backend/api';
const THEME_OPTIONS = ['light', 'dark'];
const THEME_META_COLORS = {
  light: '#102744',
  dark: '#0b1525'
};

if (window.self !== window.top) {
  document.documentElement.classList.add('embedded-app-page');
}

function normalizeApiRoot(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const withoutTrailingSlash = trimmed.replace(/\/$/, '');
  return withoutTrailingSlash.endsWith('/api') ? withoutTrailingSlash : `${withoutTrailingSlash}/api`;
}

function isPackagedMobileBuild() {
  return APP_CONFIG.buildTarget === 'mobile'
    || window.location.protocol === 'capacitor:'
    || Boolean(window.Capacitor?.isNativePlatform?.());
}

function shouldUseDesktopFileFallback() {
  return window.location.protocol === 'file:' && !isPackagedMobileBuild();
}

function isLocalHostName(hostname) {
  return ['localhost', '127.0.0.1', '::1'].includes(String(hostname || '').toLowerCase());
}

function isStaticPagesHost(hostname) {
  return String(hostname || '').toLowerCase().endsWith('.github.io');
}

function getConfiguredPort() {
  const port = Number(APP_CONFIG.apiPort || window.__API_PORT__);
  return Number.isFinite(port) && port > 0 ? port : 4000;
}

function getTypedApiRoot() {
  const input = document.getElementById('api-root-input');
  return normalizeApiRoot(input?.value || '');
}

function canConfigureApiFromUsername(username = '') {
  const normalized = String(username || '').trim().toLowerCase();
  return isPackagedMobileBuild() || normalized === 'admin' || normalized === 'it';
}

function syncApiRootLoginVisibility() {
  const usernameInput = document.getElementById('username');
  const apiRootSection = document.getElementById('api-root-section');
  const apiRootInput = document.getElementById('api-root-input');
  if (!apiRootSection || !apiRootInput) return;
  const isPrivilegedLogin = canConfigureApiFromUsername(usernameInput?.value);
  const hasAutomaticApiRoot = Boolean(DEFAULT_API_ROOT);
  apiRootSection.hidden = !isPrivilegedLogin || hasAutomaticApiRoot;
  apiRootInput.disabled = !isPrivilegedLogin || hasAutomaticApiRoot;
  if (isPrivilegedLogin) {
    apiRootInput.value = normalizeApiRoot(apiRootInput.value || window.localStorage.getItem('apiRoot'));
  } else {
    apiRootInput.value = '';
  }
}

const DEFAULT_API_ROOT = (() => {
  if (isStaticPagesHost(window.location.hostname)) return DEFAULT_WEB_API_ROOT;
  const configuredApiRoot = normalizeApiRoot(
    window.localStorage.getItem('apiRoot')
    || APP_CONFIG.apiRoot
    || window.__API_ROOT__
  );
  if (configuredApiRoot) return configuredApiRoot;
  if (isPackagedMobileBuild()) return '';
  if (shouldUseDesktopFileFallback()) return `http://127.0.0.1:${getConfiguredPort()}/api`;
  if (isLocalHostName(window.location.hostname) && String(window.location.port || '') !== String(getConfiguredPort())) {
    return `http://127.0.0.1:${getConfiguredPort()}/api`;
  }
  return normalizeApiRoot(`${window.location.origin}/api`);
})();

function getApiRootCandidates(preferredApiRoot = '') {
  if (isStaticPagesHost(window.location.hostname)) return [DEFAULT_WEB_API_ROOT];
  const configuredPort = getConfiguredPort();
  const currentOriginApi = normalizeApiRoot(`${window.location.origin}/api`);
  const localhostApi = `http://127.0.0.1:${configuredPort}/api`;
  const localhostNamedApi = `http://localhost:${configuredPort}/api`;
  const allowLocalCandidates = !isPackagedMobileBuild() && isLocalHostName(window.location.hostname);
  const candidates = [
    getTypedApiRoot(),
    normalizeApiRoot(preferredApiRoot),
    normalizeApiRoot(window.localStorage.getItem('apiRoot')),
    normalizeApiRoot(APP_CONFIG.apiRoot || window.__API_ROOT__),
    allowLocalCandidates ? localhostApi : '',
    allowLocalCandidates ? localhostNamedApi : '',
    currentOriginApi,
    DEFAULT_API_ROOT
  ];
  return [...new Set(candidates.filter(Boolean))];
}

function getApiRoot() {
  if (isStaticPagesHost(window.location.hostname)) return DEFAULT_WEB_API_ROOT;
  const typedApiRoot = getTypedApiRoot();
  if (typedApiRoot) return typedApiRoot;
  const storedApiRoot = normalizeApiRoot(window.localStorage.getItem('apiRoot'));
  if (storedApiRoot) return storedApiRoot;
  if (DEFAULT_API_ROOT) return DEFAULT_API_ROOT;
  const port = getConfiguredPort();
  if (window.location.protocol === 'file:' && !isPackagedMobileBuild()) return `http://127.0.0.1:${port}/api`;
  if (isPackagedMobileBuild()) return '';
  return normalizeApiRoot(`${window.location.origin}/api`);
}

function ensureMobileApiRootConfigured() {
  if (!isPackagedMobileBuild()) return true;
  const apiRoot = getApiRoot();
  if (apiRoot) return true;
  showApiDiagnostics('', new Error('Set the API URL for this mobile build before signing in.'));
  alert('Enter the API URL first, for example http://192.168.1.50:4000/api or https://api.example.com/api');
  return false;
}

function apiUrl(path) {
  return `${getApiRoot()}${path.startsWith('/') ? path : `/${path}`}`;
}

function getDefaultITContent() {
  return {
    phone: '',
    hero_text: '',
    layout: 'standard',
    theme: 'light',
    font_family: '',
    primary_color: '',
    accent_color: '',
    surface_color: '',
    text_color: '',
    background_url: '',
    media_url: '',
    blocks: [],
    website_enabled: false,
    website_title: '',
    website_tagline: '',
    website_about: '',
    website_cta: 'Request a consultation',
    website_media_url: '',
    website_sections: [],
    website_template: 'project-showcase',
    website_industry_focus: 'Construction and engineering operations',
    website_hero_label: 'Construction and engineering',
    website_primary_action_url: '#contact',
    website_secondary_action_text: 'View capabilities',
    website_secondary_action_url: '#services',
    website_services: [],
    website_stats: [],
    website_testimonials: [],
    operations_notes: ''
  };
}

function normalizeWebsiteSections(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      if (item && typeof item === 'object') {
        const title = String(item.title || '').trim();
        const asset_url = String(item.asset_url || '').trim();
        return title ? { title, asset_url } : null;
      }
      const title = String(item || '').trim();
      return title ? { title, asset_url: '' } : null;
    })
    .filter(Boolean);
}

function buildWebsiteSectionsFromInputs() {
  const typedTitles = document.getElementById('website-sections')?.value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean) || [];
  const existingByTitle = new Map(
    normalizeWebsiteSections(state.itcontent.website_sections).map((item) => [item.title.toLowerCase(), item])
  );
  return normalizeWebsiteSections(
    typedTitles.map((title) => existingByTitle.get(title.toLowerCase()) || { title, asset_url: '' })
  );
}

function parseStructuredLines(rawValue = '', keys = []) {
  return String(rawValue || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((part) => part.trim());
      const item = {};
      keys.forEach((key, index) => {
        item[key] = parts[index] || '';
      });
      return Object.values(item).some(Boolean) ? item : null;
    })
    .filter(Boolean);
}

function serializeStructuredLines(items = [], keys = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => keys.map((key) => String(item?.[key] || '').trim()).join(' | '))
    .filter((line) => line.replace(/\s|\|/g, '').length)
    .join('\n');
}

function getCurrentRole() {
  return (state.user?.role || 'viewer').toLowerCase();
}

function isITUser() {
  return getCurrentRole() === 'it';
}

function canMutateContent() {
  return ['admin', 'manager', 'director', 'it', 'store'].includes(getCurrentRole());
}

function isViewerAllowedControl(control) {
  return control?.dataset?.viewerAllowed === 'true';
}

function markMutationAction(control, enabled = canMutateContent()) {
  if (!control) return control;
  control.dataset.mutation = 'true';
  if (!enabled) {
    control.disabled = true;
    control.title = 'Read-only access';
  }
  return control;
}

function detectMediaKind(url) {
  if (!url) return 'image';
  try {
    const pathname = new URL(url, window.location.href).pathname.toLowerCase();
    return /\.(mp4|webm|ogg|mov)$/i.test(pathname) ? 'video' : 'image';
  } catch {
    return /\.mp4$/i.test(String(url || '').toLowerCase()) ? 'video' : 'image';
  }
}

function renderMediaPreview(container, url, altText = 'Media preview') {
  if (!container) return;
  container.innerHTML = '';
  if (!url) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  if (detectMediaKind(url) === 'video') {
    const video = document.createElement('video');
    video.src = url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.className = 'it-preview-video';
    container.appendChild(video);
    return;
  }
  const img = document.createElement('img');
  img.src = url;
  img.alt = altText;
  img.className = 'it-preview-inline-media';
  container.appendChild(img);
}

function normalizeExternalUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

function getDerivedSocialProfileUrl(platform, handle) {
  const cleanHandle = String(handle || '').trim().replace(/^@/, '');
  if (!cleanHandle) return '';
  const normalizedPlatform = String(platform || '').trim().toLowerCase();
  if (normalizedPlatform === 'facebook') return `https://www.facebook.com/${cleanHandle}`;
  if (normalizedPlatform === 'instagram') return `https://www.instagram.com/${cleanHandle}/`;
  if (normalizedPlatform === 'youtube') return `https://www.youtube.com/@${cleanHandle}`;
  if (normalizedPlatform === 'tiktok') return `https://www.tiktok.com/@${cleanHandle}`;
  if (normalizedPlatform === 'x') return `https://x.com/${cleanHandle}`;
  if (normalizedPlatform === 'linkedin') return `https://www.linkedin.com/in/${cleanHandle}`;
  return '';
}

function buildExternalActionLink(url, label) {
  const href = normalizeExternalUrl(url);
  return href
    ? `<a class="asset-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`
    : `<span class="asset-meta">No ${escapeHtml(label.toLowerCase())}</span>`;
}

function clearCanvas(canvas) {
  if (!canvas) return null;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  return context;
}

function drawEmptyChartState(canvas, message) {
  const context = clearCanvas(canvas);
  if (!context) return;
  context.fillStyle = '#7c8aa5';
  context.font = '16px sans-serif';
  context.textAlign = 'center';
  context.fillText(message, canvas.width / 2, canvas.height / 2);
}

function drawBarChartFallback(canvas, labels, values) {
  const context = clearCanvas(canvas);
  if (!context) return;
  if (!values.length) {
    drawEmptyChartState(canvas, 'No sales data yet');
    return;
  }

  const width = canvas.width;
  const height = canvas.height;
  const padding = 36;
  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;
  const maxValue = Math.max(...values, 1);
  const barWidth = Math.max(18, chartWidth / Math.max(values.length * 1.8, 1));
  const gap = values.length > 1 ? (chartWidth - barWidth * values.length) / (values.length - 1) : 0;

  context.strokeStyle = '#9fb2d7';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(padding, padding);
  context.lineTo(padding, height - padding);
  context.lineTo(width - padding, height - padding);
  context.stroke();

  values.forEach((value, index) => {
    const barHeight = Math.max(6, (value / maxValue) * chartHeight);
    const x = padding + index * (barWidth + gap);
    const y = height - padding - barHeight;
    context.fillStyle = '#4298ff';
    context.fillRect(x, y, barWidth, barHeight);
    context.fillStyle = '#5e6a85';
    context.font = '11px sans-serif';
    context.textAlign = 'center';
    const label = labels[index] || `Item ${index + 1}`;
    context.fillText(label.slice(0, 10), x + barWidth / 2, height - 16);
  });
}

function drawLineChartFallback(canvas, labels, values) {
  const context = clearCanvas(canvas);
  if (!context) return;
  if (!values.length) {
    drawEmptyChartState(canvas, 'No trend data yet');
    return;
  }

  const width = canvas.width;
  const height = canvas.height;
  const padding = 36;
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = Math.max(maxValue - minValue, 1);

  context.strokeStyle = '#9fb2d7';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(padding, padding);
  context.lineTo(padding, height - padding);
  context.lineTo(width - padding, height - padding);
  context.stroke();

  context.strokeStyle = '#d95d39';
  context.lineWidth = 3;
  context.beginPath();
  values.forEach((value, index) => {
    const x = padding + ((width - padding * 2) * index) / Math.max(values.length - 1, 1);
    const y = height - padding - ((value - minValue) / range) * (height - padding * 2);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();

  context.fillStyle = '#5e6a85';
  context.font = '11px sans-serif';
  context.textAlign = 'center';
  labels.forEach((label, index) => {
    const x = padding + ((width - padding * 2) * index) / Math.max(labels.length - 1, 1);
    context.fillText(String(label).slice(0, 10), x, height - 16);
  });
}

function updateThemeToggleLabel() {
  const themeToggle = document.getElementById('theme-toggle');
  if (!themeToggle) return;
  const activeTheme = document.documentElement.getAttribute('data-theme') || 'light';
  themeToggle.innerText = `Theme: ${activeTheme}`;
}

function getUserInitials(user = state.user) {
  const source = String(user?.username || user?.name || 'U').trim();
  if (!source) return 'U';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || 'U'}${parts[1][0] || ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function renderActiveUserProfile() {
  const activeUser = document.getElementById('active-user');
  if (!activeUser) return;
  if (!state.user) {
    activeUser.innerHTML = '';
    return;
  }
  const username = state.user.username || 'User';
  const role = (state.user.role || 'viewer').toUpperCase();
  const initials = getUserInitials(state.user);
  activeUser.innerHTML = `
    <div class="user-profile-badge" aria-label="Logged in user profile">
      <div class="user-profile-avatar">${initials}</div>
      <div class="user-profile-copy">
        <strong>${username}</strong>
        <span>${role}</span>
      </div>
    </div>
  `;
}

function applyManagedAppearance(content = getDefaultITContent()) {
  const theme = THEME_OPTIONS.includes(content.theme) ? content.theme : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const root = document.documentElement;
  const customFont = String(content.font_family || '').trim();
  const customPrimary = String(content.primary_color || '').trim();
  const customAccent = String(content.accent_color || '').trim();
  const customSurface = String(content.surface_color || '').trim();
  const customText = String(content.text_color || '').trim();
  root.style.setProperty('--managed-font', customFont || 'Inter,system-ui,sans-serif');
  root.style.setProperty('--managed-primary', customPrimary || '');
  root.style.setProperty('--managed-accent', customAccent || '');
  root.style.setProperty('--managed-surface', customSurface || '');
  root.style.setProperty('--managed-text', customText || '');
  updateThemeToggleLabel();

  const backgroundUrl = content.background_url || '';
  if (backgroundUrl && detectMediaKind(backgroundUrl) === 'image') {
    document.body.style.backgroundImage = `linear-gradient(rgba(8, 15, 31, 0.26), rgba(8, 15, 31, 0.18)), url("${backgroundUrl}")`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundAttachment = 'fixed';
  } else {
    document.body.style.backgroundImage = '';
    document.body.style.backgroundSize = '';
    document.body.style.backgroundPosition = '';
    document.body.style.backgroundAttachment = '';
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', THEME_META_COLORS[theme] || '#2f59c7');
}

let state = {
  user: null,
  marketing: [],
  ads: [],
  socialmedia: [],
  socialfollowups: [],
  timeline: [],
  projects: [],
  employees: [],
  quotes: [],
  invoices: [],
  payrollRuns: [],
  debitOrders: [],
  company: {},
  campaigns: [],
  responses: [],
  appointments: [],
  humanresources: [],
  clients: [],
  afriscihouseplans: [],
  onlineStore: [],
  users: [],
  campaignConfig: {
    email_enabled: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_username: '',
    smtp_password: '',
    smtp_from_name: '',
    smtp_from_email: '',
    smtp_reply_to: '',
    sms_enabled: false,
    sms_provider_url: '',
    sms_auth_token: '',
    sms_sender_id: '',
    sms_webhook_headers: '',
    updated_at: ''
  },
  itcontent: getDefaultITContent(),
  itAssets: [],
  itSessions: [],
  itHealth: null,
  itActivity: []
};

function getPlatformLabel() {
  if (window.Capacitor?.isNativePlatform?.()) return 'Android app';
  if (window.location.protocol === 'file:') return 'Local file';
  return 'Web browser';
}

async function postActivity(action = 'view') {
  if (!state.user) return;
  try {
    await fetch(apiUrl('/it/activity'), {
      method: 'POST',
      headers: await prepareHeaders(true),
      body: JSON.stringify({ page: getCurrentPage(), action })
    });
  } catch (error) {
    console.warn('postActivity', error);
  }
}

function isPrivilegedUser() {
  return ['admin', 'it'].includes(getCurrentRole());
}

const PAGE_ACCESS_OPTIONS = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'timeline', label: 'Company Timeline' },
  { value: 'marketing', label: 'Marketing & Analysis' },
  { value: 'advertising', label: 'Advertising' },
  { value: 'socialmedia', label: 'Social Media' },
  { value: 'campaigns', label: 'Email & SMS Campaigns' },
  { value: 'product', label: 'Product Profit' },
  { value: 'appointments', label: 'Appointments' },
  { value: 'humanresources', label: 'Human Resources' },
  { value: 'clients', label: 'Clients' },
  { value: 'users', label: 'User Management' },
  { value: 'projects', label: 'Project Management' },
  { value: 'employees', label: 'Employee Management' },
  { value: 'finance', label: 'Finance' },
  { value: 'online-store', label: 'Online Store' },
  { value: 'settings', label: 'Company Settings' },
  { value: 'it-control', label: 'IT Control Center' }
];

const ROLE_PAGE_ACCESS = {
  viewer: ['dashboard', 'timeline', 'clients', 'projects', 'appointments', 'online-store'],
  manager: ['dashboard', 'timeline', 'marketing', 'advertising', 'socialmedia', 'campaigns', 'product', 'appointments', 'humanresources', 'clients', 'projects', 'employees', 'finance'],
  admin: ['dashboard', 'timeline', 'marketing', 'advertising', 'socialmedia', 'campaigns', 'product', 'appointments', 'humanresources', 'clients', 'users', 'projects', 'employees', 'finance', 'online-store'],
  director: ['dashboard', 'timeline', 'marketing', 'advertising', 'socialmedia', 'campaigns', 'product', 'appointments', 'humanresources', 'clients', 'projects', 'employees', 'finance', 'online-store', 'settings'],
  it: ['dashboard', 'timeline', 'marketing', 'advertising', 'socialmedia', 'campaigns', 'product', 'appointments', 'humanresources', 'clients', 'users', 'projects', 'employees', 'finance', 'online-store', 'settings', 'it-control'],
  store: ['online-store']
};

const ROLE_BUTTON_SUMMARY = {
  viewer: 'Can read company pages and use approved timeline interactions like commenting and reacting. Cannot manage records, delete, upload, or publish business data.',
  manager: 'Sees business operation pages and can create/update/delete normal business records.',
  admin: 'Can manage users and assign page access, but does not get Company Settings unless assigned as a Director.',
  director: 'Can access Company Settings and business pages assigned to directors.',
  it: 'Sees and controls the full app, including business pages, user management, campaign delivery configuration, and IT operations.',
  store: 'Can only access the online store page and publish, update, or remove products and services there.'
};

function formatCurrency(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function safeDivide(part, total) {
  return total ? (part / total) : 0;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateLabel(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString();
}

function getCompanyRecord() {
  return Array.isArray(state.company) ? (state.company[0] || {}) : (state.company || {});
}

function getCompanyLogoSrc() {
  const company = getCompanyRecord();
  return company.logo_url || './pics/IMG-20220902-WA0001.jpg';
}

function maskAccountNumber(value) {
  const cleaned = String(value || '').replace(/\s+/g, '');
  if (!cleaned) return 'Not set';
  if (cleaned.length <= 4) return cleaned;
  return `${'*'.repeat(Math.max(0, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function renderEmptyState(container, message) {
  if (!container) return;
  container.innerHTML = `<div class="data-empty">${escapeHtml(message)}</div>`;
}

function renderKanbanBoard(containerId, columns) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  columns.forEach((column) => {
    const wrapper = document.createElement('section');
    wrapper.className = 'kanban-column';
    wrapper.innerHTML = `<div><h4>${escapeHtml(column.title)}</h4><p>${escapeHtml(column.subtitle || '')}</p></div>`;
    const stack = document.createElement('div');
    stack.className = 'kanban-stack';
    if (!column.items.length) {
      const empty = document.createElement('div');
      empty.className = 'data-empty';
      empty.textContent = 'No items';
      stack.appendChild(empty);
    } else {
      column.items.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'kanban-item';
        card.innerHTML = item;
        stack.appendChild(card);
      });
    }
    wrapper.appendChild(stack);
    container.appendChild(wrapper);
  });
}

const PAGE_DETAIL_CONTENT = {
  dashboard: {
    intro: 'Business control room for quick visibility into users, projects, finance, and activity momentum.',
    highlights: ['Review KPIs before opening department pages.', 'Use charts to spot weak trends early.', 'Watch alerts for follow-ups and publishing issues.']
  },
  timeline: {
    intro: 'Share internal letters, leadership updates, and company-wide notices in one stream that employees can actually engage with.',
    highlights: ['Publish updates with clear category labels.', 'Use reactions to see quick team sentiment.', 'Keep important letters in the feed for future reference.']
  },
  marketing: {
    intro: 'Track campaign budgets, channel performance, lead quality, and marketing-driven revenue in one view.',
    highlights: ['Compare ROI against spend by channel.', 'Track lead quality, not only traffic volume.', 'Update campaign rows weekly for cleaner reporting.']
  },
  advertising: {
    intro: 'Measure paid ad spend against impressions, clicks, responses, and revenue so each ad can be judged clearly.',
    highlights: ['Keep impressions and clicks current.', 'Watch response-to-conversion drop-off.', 'Use revenue and spend to evaluate ROAS.']
  },
  socialmedia: {
    intro: 'Manage platform accounts, track ad-response performance, and use the built-in browser for quick logins.',
    highlights: ['Record account status and follower growth.', 'Track responses from paid posts.', 'Use the embedded browser for fast access to platform login screens.']
  },
  campaigns: {
    intro: 'Build detailed email and SMS campaigns with delivery, open, click, reply, and conversion tracking.',
    highlights: ['Separate email and SMS templates clearly.', 'Capture reply and conversion data after each send.', 'Use notes for CTA learnings and offer history.']
  },
  appointments: {
    intro: 'Organize meetings, site visits, and call schedules with enough detail to keep execution smooth.',
    highlights: ['Include participants and exact purpose.', 'Track upcoming deadlines daily.', 'Use this page as the operational handoff calendar.']
  },
  humanresources: {
    intro: 'Keep employee records, notes, and internal people operations in one place.',
    highlights: ['Store role clarity and salary details.', 'Update notes after reviews or staffing changes.', 'Use this page to support planning and retention.']
  },
  clients: {
    intro: 'Maintain a useful client ledger with contact details, notes, and relationship context.',
    highlights: ['Capture decision-maker notes.', 'Update after each major conversation.', 'Use with campaigns and finance for account history.']
  },
  users: {
    intro: 'Control user access, role assignment, and account maintenance while keeping responsibilities clear.',
    highlights: ['Assign roles based on actual work scope.', 'Use IT/Admin control for sensitive access.', 'Review visible pages before promoting a user role.']
  },
  projects: {
    intro: 'Track ownership and status of active work so projects do not stall silently.',
    highlights: ['Keep owner and status current.', 'Use status values consistently.', 'Review blocked projects weekly.']
  },
  employees: {
    intro: 'Keep a clean employee directory with role and contact visibility for day-to-day coordination.',
    highlights: ['Update roles after staffing changes.', 'Use accurate emails for communication workflows.', 'Pair this with HR data for fuller workforce visibility.']
  },
  finance: {
    intro: 'Monitor quotes, invoices, and related file attachments from one operational finance page.',
    highlights: ['Upload supporting files quickly.', 'Watch invoice totals for sales momentum.', 'Keep client names consistent for reporting.']
  },
  'online-store': {
    intro: 'Publish products and services in one place so store operators can keep the catalog clean, current, and ready for customers.',
    highlights: ['Separate products from services clearly.', 'Keep pricing and contact links current.', 'Use featured listings for priority offers.']
  },
  settings: {
    intro: 'Store company identity and contact details that feed other parts of the app and website.',
    highlights: ['Keep phone and email current.', 'Use consistent business naming.', 'Review before publishing website changes.']
  },
  'it-control': {
    intro: 'Run app appearance, website publishing, asset management, and troubleshooting from one control center.',
    highlights: ['Check API status before mobile testing.', 'Manage published blocks and assets carefully.', 'Use notes for maintenance and deployment context.']
  }
};

function hideApiDiagnostics() {
  setHidden('api-diagnostics', true);
}

function showApiDiagnostics(apiRoot, error) {
  const safeRoot = apiRoot || 'Not configured';
  const message = document.getElementById('api-diagnostics-message');
  const root = document.getElementById('api-diagnostics-root');
  const platform = document.getElementById('api-diagnostics-platform');
  const errorNode = document.getElementById('api-diagnostics-error');
  const panel = document.getElementById('api-diagnostics');

  if (message) {
    const errorText = error?.message || '';
    message.textContent = /successful/i.test(errorText)
      ? 'The app reached the backend successfully.'
      : 'The app could not contact the backend server. Check the API address and make sure the server is running and reachable from this device.';
  }
  if (root) root.textContent = safeRoot;
  if (platform) platform.textContent = getPlatformLabel();
  if (errorNode) errorNode.textContent = error?.message || 'Network request failed before the server responded.';
  if (panel) panel.classList.toggle('api-diagnostics-success', /successful/i.test(String(error?.message || '')));
  setHidden('api-diagnostics', false);
}

function ensureNavButton(page, label, id, beforeButtonId = '') {
  const nav = document.querySelector('.top-menu');
  if (!nav) return null;
  let button = document.getElementById(id);
  if (!button) {
    button = Array.from(nav.querySelectorAll('.menu-btn')).find((candidate) => getButtonPage(candidate) === page) || null;
    if (button) button.id = id;
  }
  if (!button) {
    button = document.createElement('button');
    button.id = id;
    button.className = 'menu-btn';
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => { window.location.href = `${page}.html`; };
    const beforeButton = beforeButtonId ? document.getElementById(beforeButtonId) : null;
    if (beforeButton?.parentElement === nav) nav.insertBefore(button, beforeButton);
    else nav.appendChild(button);
  }
  return button;
}

function getAllowedPages(role = getCurrentRole()) {
  const normalizedRole = String(role || 'viewer').toLowerCase();
  const customPages = Array.isArray(state.user?.allowed_pages)
    ? state.user.allowed_pages.map((page) => String(page || '').toLowerCase()).filter(Boolean)
    : [];
  if (customPages.length && role === getCurrentRole()) {
    if (['admin', 'it'].includes(normalizedRole) && !customPages.includes('product')) {
      return [...new Set([...customPages, 'product'])];
    }
    return [...new Set(customPages)];
  }
  return ROLE_PAGE_ACCESS[normalizedRole] || ROLE_PAGE_ACCESS.viewer;
}

function canAccessPage(page, role = getCurrentRole()) {
  return getAllowedPages(role).includes(page);
}

function getDefaultLandingPage(role = getCurrentRole()) {
  const allowedPages = getAllowedPages(role);
  if (!allowedPages.length) return 'login';
  if (allowedPages.includes('dashboard')) return 'dashboard';
  return allowedPages[0];
}

function getButtonPage(button) {
  const hrefMatch = String(button.getAttribute('onclick') || '').match(/'([^']+)\.html'/i);
  return hrefMatch ? hrefMatch[1].toLowerCase() : '';
}

async function testApiConnection() {
  const apiRoot = getApiRoot();
  hideApiDiagnostics();
  try {
    const res = await fetch(`${apiRoot}/public/website`);
    if (!res.ok) throw new Error(`Server responded with ${res.status}`);
    showApiDiagnostics(apiRoot, { message: 'Connection successful. The API responded correctly.' });
    const panel = document.getElementById('api-diagnostics');
    if (panel) panel.classList.remove('api-diagnostics-error');
  } catch (error) {
    showApiDiagnostics(apiRoot, error);
  }
}

function renderPageDetails(page = getCurrentPage()) {
  const config = PAGE_DETAIL_CONTENT[page];
  const section = document.getElementById(page);
  if (!config || !section) return;
  let shell = section.querySelector('.page-detail-hero');
  if (!shell) {
    shell = document.createElement('div');
    shell.className = 'page-detail-hero';
    shell.innerHTML = `
      <div class="page-detail-panel">
        <h3>Overview</h3>
        <p class="page-detail-intro"></p>
      </div>
      <div class="page-detail-panel">
        <h3>Efficiency Tips</h3>
        <ul class="page-detail-list"></ul>
      </div>
    `;
    const title = section.querySelector('h2');
    if (title) title.insertAdjacentElement('afterend', shell);
  }
  const intro = shell.querySelector('.page-detail-intro');
  if (intro) intro.textContent = config.intro;
  const list = shell.querySelector('.page-detail-list');
  if (list) {
    list.innerHTML = '';
    config.highlights.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      list.appendChild(li);
    });
  }
}

function getOperationalSnapshot(page = getCurrentPage()) {
  const totalInvoices = state.invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalQuotes = state.quotes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const upcomingAppointments = state.appointments.filter((item) => {
    const raw = item.date || item.appointment_date;
    if (!raw) return false;
    const appointmentDate = new Date(raw);
    const now = new Date();
    const diffDays = (appointmentDate - now) / (1000 * 60 * 60 * 24);
    return diffDays >= -1 && diffDays <= 7;
  });

  const snapshots = {
    dashboard: {
      title: 'Operational Pulse',
      summary: 'See what needs attention first across delivery, sales, and team coordination.',
      metrics: [
        { label: 'Open projects', value: state.projects.filter((item) => item.status !== 'Completed').length, note: 'Still moving through delivery' },
        { label: 'Upcoming appointments', value: upcomingAppointments.length, note: 'Next 7 days' },
        { label: 'Invoice value', value: formatCurrency(totalInvoices), note: 'Current recorded sales' }
      ],
      focus: [
        `${state.clients.length} client records available for follow-up context.`,
        `${state.employees.length} employee profiles support operations visibility.`,
        `${state.campaigns.length} campaigns can be reviewed for demand generation.`
      ]
    },
    timeline: {
      title: 'Company Signal Feed',
      summary: 'Keep staff aligned with a single stream for internal letters, leadership updates, and reaction-ready notices.',
      metrics: [
        { label: 'Updates posted', value: state.timeline.length, note: 'Published company entries' },
        { label: 'Comments', value: state.timeline.reduce((sum, item) => sum + (item.comments || []).length, 0), note: 'Team discussion across all posts' },
        { label: 'Reactions', value: state.timeline.reduce((sum, item) => sum + Object.values(item.reactions || {}).reduce((reactionSum, count) => reactionSum + Number(count || 0), 0), 0), note: 'Quick staff feedback signals' }
      ],
      focus: [
        'Use categories so employees can scan letters vs urgent notices quickly.',
        'Watch comments for follow-up questions after leadership updates.',
        'Keep milestone and policy updates in one visible stream instead of scattered chats.'
      ]
    },
    marketing: {
      title: 'Marketing Workbench',
      summary: 'Turn campaign data into decisions by watching lead quality, budget spread, and revenue influence.',
      metrics: [
        { label: 'Active campaigns', value: state.marketing.length, note: 'Rows in the marketing pipeline' },
        { label: 'Lead qualification', value: formatPercent(100 * safeDivide(state.marketing.reduce((sum, item) => sum + Number(item.qualified_leads || 0), 0), state.marketing.reduce((sum, item) => sum + Number(item.leads || 0), 0))), note: 'Qualified vs total leads' },
        { label: 'Revenue coverage', value: formatCurrency(state.marketing.reduce((sum, item) => sum + Number(item.revenue || 0), 0)), note: 'Marketing-influenced revenue' }
      ],
      focus: [
        'Check channels with spend but weak qualified-lead flow.',
        'Update revenue after closed deals so ROI stops looking like a placeholder.',
        'Use campaign names consistently for monthly reporting.'
      ]
    },
    advertising: {
      title: 'Advertising Workbench',
      summary: 'Track paid media execution, response quality, and return before scaling spend.',
      metrics: [
        { label: 'Platforms used', value: new Set(state.ads.map((item) => item.platform).filter(Boolean)).size, note: 'Active ad channels' },
        { label: 'Response rate', value: formatPercent(100 * safeDivide(state.ads.reduce((sum, item) => sum + Number(item.responses || 0), 0), state.ads.reduce((sum, item) => sum + Number(item.clicks || 0), 0))), note: 'Responses vs clicks' },
        { label: 'Recorded revenue', value: formatCurrency(state.ads.reduce((sum, item) => sum + Number(item.revenue || 0), 0)), note: 'Attributed ad return' }
      ],
      focus: [
        'Pause low-click ads before they drain budget.',
        'Fill in conversions and revenue after every ad review cycle.',
        'Keep platform names clean for grouped reporting.'
      ]
    },
    socialmedia: {
      title: 'Social Operations',
      summary: 'Balance account health, posting response, and login readiness from one place.',
      metrics: [
        { label: 'Accounts tracked', value: state.socialmedia.length, note: 'Social records in the app' },
        { label: 'Followers', value: state.socialmedia.reduce((sum, item) => sum + Number(item.followers || 0), 0).toLocaleString(), note: 'Combined audience' },
        { label: 'Needs login', value: state.socialmedia.filter((item) => (item.login_status || '').toLowerCase().includes('need')).length, note: 'Accounts requiring attention' }
      ],
      focus: [
        'Use the browser tools to log in and verify account readiness.',
        'Track response volume after paid posts or boosted content.',
        'Capture campaign names so social work ties back to marketing reports.'
      ]
    },
    campaigns: {
      title: 'Campaign Delivery Desk',
      summary: 'Manage outbound email and SMS like a real production queue instead of a message scratchpad.',
      metrics: [
        { label: 'Ready or scheduled', value: state.campaigns.filter((item) => ['ready', 'scheduled'].includes(String(item.status || '').toLowerCase())).length, note: 'Near-send queue' },
        { label: 'Replies', value: state.campaigns.reduce((sum, item) => sum + Number(item.replies || 0), 0), note: 'Tracked audience replies' },
        { label: 'Conversions', value: state.campaigns.reduce((sum, item) => sum + Number(item.conversions || 0), 0), note: 'Recorded outcomes' }
      ],
      focus: [
        'Separate audiences clearly so reports stay useful.',
        'Promote drafts to scheduled only when message and recipients are complete.',
        'Record notes after each send for CTA and offer learning.'
      ]
    },
    appointments: {
      title: 'Operations Calendar',
      summary: 'Keep client calls, site visits, and internal meetings visible enough to prevent missed handoffs.',
      metrics: [
        { label: 'Upcoming', value: upcomingAppointments.length, note: 'Next 7 days' },
        { label: 'Site visits', value: state.appointments.filter((item) => String(item.type || '').toLowerCase() === 'site visit').length, note: 'Field work scheduled' },
        { label: 'Meetings logged', value: state.appointments.length, note: 'Total appointment entries' }
      ],
      focus: [
        'Add participants so the right people show up prepared.',
        'Use clear titles for calendar scanning on mobile.',
        'Review the upcoming list daily with project and client owners.'
      ]
    },
    humanresources: {
      title: 'People Operations',
      summary: 'Use HR records as a working register for staffing, pay visibility, and review notes.',
      metrics: [
        { label: 'HR records', value: state.humanresources.length, note: 'Tracked staff records' },
        { label: 'Salary total', value: formatCurrency(state.humanresources.reduce((sum, item) => sum + Number(item.salary || 0), 0)), note: 'Recorded compensation total' },
        { label: 'Notes coverage', value: formatPercent(100 * safeDivide(state.humanresources.filter((item) => String(item.notes || '').trim()).length, state.humanresources.length)), note: 'Records with notes' }
      ],
      focus: [
        'Add review or performance notes right after conversations.',
        'Keep emails current to support internal workflows.',
        'Use salary and role data to plan capacity changes.'
      ]
    },
    clients: {
      title: 'Client Relationship Desk',
      summary: 'Make the client page useful for follow-ups, context handoff, and account continuity.',
      metrics: [
        { label: 'Clients tracked', value: state.clients.length, note: 'Contact records stored' },
        { label: 'With phone or email', value: state.clients.filter((item) => item.phone || item.email).length, note: 'Reachable accounts' },
        { label: 'With notes', value: state.clients.filter((item) => String(item.notes || '').trim()).length, note: 'Context-rich records' }
      ],
      focus: [
        'Add company and decision-maker notes after every major conversation.',
        'Keep phone and email fields current for fast follow-up.',
        'Use this list alongside projects and invoices for account history.'
      ]
    },
    users: {
      title: 'Access Governance',
      summary: 'Treat user accounts like a real access-control register, not a one-time setup page.',
      metrics: [
        { label: 'Accounts', value: state.users.length, note: 'User records in the app' },
        { label: 'Privileged users', value: state.users.filter((item) => ['admin', 'it'].includes(String(item.role || '').toLowerCase())).length, note: 'Admin or IT roles' },
        { label: 'Read-only users', value: state.users.filter((item) => String(item.role || '').toLowerCase() === 'viewer').length, note: 'Viewer accounts' }
      ],
      focus: [
        'Only promote users when the page scope matches their job.',
        'Review privileged accounts regularly to keep exposure low.',
        'Use managers for operational work instead of overusing admin access.'
      ]
    },
    projects: {
      title: 'Delivery Tracker',
      summary: 'Use projects as a live delivery board so ownership and blockers stay visible.',
      metrics: [
        { label: 'In progress', value: state.projects.filter((item) => String(item.status || '').toLowerCase() === 'in progress').length, note: 'Active delivery items' },
        { label: 'Completed', value: state.projects.filter((item) => String(item.status || '').toLowerCase() === 'completed').length, note: 'Closed work' },
        { label: 'Owners', value: new Set(state.projects.map((item) => item.owner).filter(Boolean)).size, note: 'Assigned project leads' }
      ],
      focus: [
        'Keep status values standard so the list reads like a real pipeline.',
        'Update owner when work changes hands.',
        'Review planning-stage items weekly so they do not stall.'
      ]
    },
    employees: {
      title: 'Employee Directory',
      summary: 'Keep staff details rich enough to support scheduling, communication, and role clarity.',
      metrics: [
        { label: 'Employees', value: state.employees.length, note: 'Directory records' },
        { label: 'Distinct roles', value: new Set(state.employees.map((item) => item.role).filter(Boolean)).size, note: 'Role coverage' },
        { label: 'Missing email', value: state.employees.filter((item) => !String(item.email || '').trim()).length, note: 'Needs cleanup' }
      ],
      focus: [
        'Use role names consistently across employee and HR pages.',
        'Add every active staff member so handoffs are easier.',
        'Treat missing email addresses as an operations gap.'
      ]
    },
    finance: {
      title: 'Commercial Finance Desk',
      summary: 'Track quotations, invoices, and sales progress as a working revenue register.',
      metrics: [
        { label: 'Quotes', value: state.quotes.length, note: 'Open or stored quotations' },
        { label: 'Invoices', value: state.invoices.length, note: 'Issued invoices' },
        { label: 'Pipeline value', value: formatCurrency(totalQuotes + totalInvoices), note: 'Quotes plus invoices' }
      ],
      focus: [
        'Keep client names consistent between quotes and invoices.',
        'Upload supporting files so finance records are complete.',
        'Review unpaid or low-detail entries before month-end reporting.'
      ]
    },
    'online-store': {
      title: 'Catalog Control',
      summary: 'Keep the store catalog current so products and services are clear, priced, and ready to share.',
      metrics: [
        { label: 'Listings', value: state.onlineStore.length, note: 'Products and services in the store' },
        { label: 'Published', value: state.onlineStore.filter((item) => String(item.status || '').toLowerCase() === 'published').length, note: 'Visible offers' },
        { label: 'Featured', value: state.onlineStore.filter((item) => Number(item.featured || 0) === 1).length, note: 'Priority offers' }
      ],
      focus: [
        'Keep each listing clearly marked as a product or service.',
        'Add contact links so customers can act immediately.',
        'Archive expired offers to keep the store page clean.'
      ]
    },
    settings: {
      title: 'Company Profile Control',
      summary: 'These fields feed customer-facing and internal screens, so accuracy matters.',
      metrics: [
        { label: 'Completion', value: `${['name', 'address', 'phone', 'email'].filter((key) => String((Array.isArray(state.company) ? (state.company[0] || {}) : (state.company || {}))[key] || '').trim()).length}/4`, note: 'Core profile fields filled' },
        { label: 'Phone set', value: (Array.isArray(state.company) ? (state.company[0] || {}) : (state.company || {})).phone ? 'Yes' : 'No', note: 'Contact channel ready' },
        { label: 'Email set', value: (Array.isArray(state.company) ? (state.company[0] || {}) : (state.company || {})).email ? 'Yes' : 'No', note: 'Inbox available' }
      ],
      focus: [
        'Update this page before publishing new website or campaign details.',
        'Keep contact data identical across printed and digital material.',
        'Treat missing company data as a business risk, not cosmetic debt.'
      ]
    },
    'it-control': {
      title: 'System Operations',
      summary: 'Run publishing, health checks, assets, and live session monitoring from one administrative workspace.',
      metrics: [
        { label: 'Assets', value: state.itAssets.length, note: 'Uploaded media items' },
        { label: 'Live sessions', value: state.itSessions.length, note: 'Seen in recent activity' },
        { label: 'Healthy files', value: state.itHealth?.files ? state.itHealth.files.filter((item) => item.exists && item.readable).length : 0, note: 'Readable core files' }
      ],
      focus: [
        'Publish only after checking health and content previews.',
        'Use activity history to troubleshoot access or workflow issues.',
        'Keep privileged accounts and assets under tight control.'
      ]
    }
  };

  return snapshots[page] || {
    title: 'Operational Workspace',
    summary: 'Use this page as a living business tool with current data, not as a static demo view.',
    metrics: [],
    focus: ['Keep records current.', 'Review pending items daily.', 'Link this page to surrounding workflows.']
  };
}

function renderOperationalWorkbench(page = getCurrentPage()) {
  const section = document.getElementById(page);
  if (!section) return;
  const snapshot = getOperationalSnapshot(page);
  let workbench = section.querySelector('.operations-workbench');
  if (!workbench) {
    workbench = document.createElement('section');
    workbench.className = 'operations-workbench';
    workbench.innerHTML = `
      <div class="operations-header">
        <div>
          <h3 class="operations-title"></h3>
          <p class="operations-summary"></p>
        </div>
        <div class="chip">Live operational context</div>
      </div>
      <div class="operations-metrics"></div>
      <div class="operations-focus-card">
        <h4>Next Actions</h4>
        <ul class="operations-focus-list"></ul>
      </div>
    `;
    const anchor = section.querySelector('.page-detail-hero') || section.querySelector('h2');
    if (anchor?.classList?.contains('page-detail-hero')) {
      anchor.insertAdjacentElement('afterend', workbench);
    } else if (anchor) {
      anchor.insertAdjacentElement('afterend', workbench);
    } else {
      section.prepend(workbench);
    }
  }

  const titleNode = workbench.querySelector('.operations-title');
  const summaryNode = workbench.querySelector('.operations-summary');
  if (titleNode) titleNode.textContent = snapshot.title;
  if (summaryNode) summaryNode.textContent = snapshot.summary;

  const metricsNode = workbench.querySelector('.operations-metrics');
  if (metricsNode) {
    metricsNode.innerHTML = '';
    (snapshot.metrics || []).forEach((metric) => {
      const article = document.createElement('article');
      article.className = 'operations-metric';
      article.innerHTML = `<span>${metric.label}</span><strong>${metric.value}</strong><small>${metric.note || ''}</small>`;
      metricsNode.appendChild(article);
    });
  }

  const focusNode = workbench.querySelector('.operations-focus-list');
  if (focusNode) {
    focusNode.innerHTML = '';
    (snapshot.focus || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      focusNode.appendChild(li);
    });
  }
}

const SOCIAL_BROWSER_EXTERNAL_HOSTS = [
  'facebook.com',
  'instagram.com',
  'tiktok.com',
  'linkedin.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'accounts.google.com'
];

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));
}

function getHostnameFromUrl(value) {
  try {
    return new URL(value, window.location.href).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function shouldOpenSocialBrowserExternally(url) {
  const hostname = getHostnameFromUrl(url);
  if (!hostname) return false;
  return SOCIAL_BROWSER_EXTERNAL_HOSTS.some((blockedHost) => (
    hostname === blockedHost || hostname.endsWith(`.${blockedHost}`)
  ));
}

function buildSocialBrowserFallbackHtml(url) {
  const safeUrl = escapeHtml(url);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open in browser</title>
  <style>
    :root{color-scheme:light}
    body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:linear-gradient(180deg,#f5f8ff,#edf3ff);color:#10213a;display:grid;place-items:center;min-height:100vh;padding:1rem;box-sizing:border-box}
    .card{max-width:520px;width:100%;background:#fff;border:1px solid #d8e4fb;border-radius:18px;box-shadow:0 18px 40px rgba(17,34,51,.08);padding:1.25rem}
    h3{margin:0 0 .5rem;font-size:1.15rem}
    p{margin:.5rem 0;line-height:1.5;color:#40506d}
    a{display:inline-block;margin-top:.9rem;background:#1b63d9;color:#fff;text-decoration:none;padding:.8rem 1rem;border-radius:999px;font-weight:600}
    .url{word-break:break-all;font-size:.9rem;background:#f5f8ff;border:1px solid #d8e4fb;border-radius:12px;padding:.75rem;margin-top:.85rem}
  </style>
</head>
<body>
  <div class="card">
    <h3>Ready to open in the app browser</h3>
    <p>On the mobile app this link opens inside the app. In a regular desktop browser, some social platforms block embedded iframes, so use the link below if needed.</p>
    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Open in a new tab</a>
    <div class="url">${safeUrl}</div>
  </div>
</body>
</html>`;
}

async function openSocialBrowser(url) {
  const frame = document.getElementById('social-browser-frame');
  const input = document.getElementById('social-browser-url');
  const safeUrl = String(url || '').trim();
  if (input) input.value = safeUrl;
  if (frame) {
    frame.removeAttribute('src');
    frame.srcdoc = buildSocialBrowserFallbackHtml(safeUrl || 'about:blank');
  }
  if (!safeUrl) return;
  const browserPlugin = window.Capacitor?.Plugins?.Browser;
  if (browserPlugin?.open) {
    try {
      await browserPlugin.open({
        url: safeUrl,
        presentationStyle: 'fullscreen'
      });
      return;
    } catch (error) {
      console.warn('openSocialBrowser', error);
    }
  }
  window.open(safeUrl, '_blank', 'noopener,noreferrer');
}

function loadSocialBrowserUrl() {
  const value = document.getElementById('social-browser-url')?.value?.trim();
  if (!value) return;
  openSocialBrowser(value);
}

async function login(event) {
  event.preventDefault();
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  if (!username || !password) return alert('Enter username/password');
  if (!ensureMobileApiRootConfigured()) return;

  const apiRoot = getApiRoot();
  hideApiDiagnostics();
  let response;
  let lastError;
  let activeApiRoot = '';
  for (const candidate of getApiRootCandidates(apiRoot)) {
    try {
      const candidateResponse = await fetch(`${candidate}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if ([404, 405].includes(candidateResponse.status)) {
        lastError = new Error(`Server responded with ${candidateResponse.status}`);
        continue;
      }
      response = candidateResponse;
      activeApiRoot = candidate;
      break;
    } catch (error) {
      lastError = error;
    }
  }

  if (!response) {
    console.error('login', lastError);
    showApiDiagnostics(apiRoot, lastError || new Error('Unable to reach API server'));
    return;
  }

  if (!response.ok) {
    const error = await response.json().catch(async () => {
      const message = await response.text().catch(() => '');
      return { error: message || `Login failed (${response.status})` };
    });
    return alert(error.error || `Login failed (${response.status})`);
  }
  const { user, token } = await response.json();
  if (activeApiRoot) {
    window.localStorage.setItem('apiRoot', activeApiRoot);
  }
  state.user = user;
  window.localStorage.setItem('authToken', token);
  setHidden('login', true);
  setHidden('app-shell', false);
  renderActiveUserProfile();
  showRoleControls();
  await fetchAllData();
  window.location.href = `${getDefaultLandingPage()}.html`;
}

async function registerUser(event) {
  event.preventDefault();
  const username = document.getElementById('register-username')?.value.trim() || '';
  const password = document.getElementById('register-password')?.value.trim() || '';
  const role = document.getElementById('register-role')?.value || 'viewer';
  if (!username || !password) return alert('Enter username/password');
  if (!ensureMobileApiRootConfigured()) return;

  const apiRoot = getApiRoot();
  hideApiDiagnostics();
  let response;
  let lastError;
  let activeApiRoot = '';
  for (const candidate of getApiRootCandidates(apiRoot)) {
    try {
      const candidateResponse = await fetch(`${candidate}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role })
      });
      if ([404, 405].includes(candidateResponse.status)) {
        lastError = new Error(`Server responded with ${candidateResponse.status}`);
        continue;
      }
      response = candidateResponse;
      activeApiRoot = candidate;
      break;
    } catch (error) {
      lastError = error;
    }
  }

  if (!response) {
    console.error('registerUser', lastError);
    showApiDiagnostics(apiRoot, lastError || new Error('Unable to reach API server'));
    return alert('Registration failed because the API server could not be reached.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    alert(data.error || `Registration failed (${response.status})`);
    return;
  }

  if (activeApiRoot) {
    window.localStorage.setItem('apiRoot', activeApiRoot);
  }

  const form = document.getElementById('register-form');
  if (form) form.reset();
  alert(data.message || 'Registration submitted. Please wait for approval before logging in.');
}

function toggleRegisterPanel(forceOpen) {
  const panel = document.getElementById('register-panel');
  const button = document.getElementById('register-toggle-btn');
  if (!panel || !button) return;
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.hidden;
  panel.hidden = !nextOpen;
  button.setAttribute('aria-expanded', String(nextOpen));
  button.textContent = nextOpen ? 'Hide Registration Form' : 'Register New Account';
}

function logout() {
  state.user = null;
  window.localStorage.removeItem('authToken');
  renderActiveUserProfile();
  setHidden('login', false);
  setHidden('app-shell', true);
  history.replaceState(null, '', window.location.pathname + '#login');
  if (!window.location.pathname.endsWith('login.html')) {
    window.location.href = 'login.html';
  }
}

function hydrateLoginApiRoot() {
  const input = document.getElementById('api-root-input');
  if (!input) return;
  input.value = normalizeApiRoot(window.localStorage.getItem('apiRoot'))
    || normalizeApiRoot(APP_CONFIG.apiRoot || window.__API_ROOT__)
    || '';
}

function getCurrentPage() {
  return (document.body?.dataset.page || 'dashboard').toLowerCase();
}

function bindIfExists(id, eventName, handler) {
  const node = document.getElementById(id);
  if (node) node[eventName] = handler;
}

function setHidden(id, hidden) {
  const node = document.getElementById(id);
  if (node) node.hidden = hidden;
}

async function downloadProtectedResource(path, filenameHint = 'download') {
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return;
  }
  try {
    const res = await fetch(apiUrl(path), {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Download failed with ${res.status}`);
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filenameHint;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    alert(error.message || 'Download failed');
  }
}

async function uploadEntityFile(entity, id, file) {
  if (!file) return;
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return;
  }
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(apiUrl(`/${entity}/${id}/upload`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Upload failed');
  }
  return response.json().catch(() => ({}));
}

async function uploadStoreImage(file) {
  if (!file) return '';
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return '';
  }
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(apiUrl('/online_store/upload'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Store image upload failed');
  }
  const data = await response.json().catch(() => ({}));
  return String(data.url || '').trim();
}

function getCurrentPageName() {
  const path = window.location.pathname.split('/').pop() || 'login.html';
  return path.toLowerCase();
}

function setPageChrome() {
  const page = getCurrentPageName();
  ensureNavButton('timeline', 'Company Timeline', 'timeline-menu-btn', 'settings-menu-btn');
  ensureNavButton('online-store', 'Online Store', 'online-store-menu-btn', 'settings-menu-btn');
  ensureNavButton('settings', 'Company Settings', 'settings-menu-btn');
  const titleByPage = {
    'login.html': 'M AFRI SCI ENGINEERING & CONSTRUCTION',
    'dashboard.html': 'Dashboard',
    'timeline.html': 'Company Timeline',
    'marketing.html': 'Marketing & Analysis',
    'advertising.html': 'Advertising',
    'socialmedia.html': 'Social Media',
    'campaigns.html': 'Email & SMS Campaigns',
    'appointments.html': 'Calendar / Appointments',
    'humanresources.html': 'Human Resources',
    'clients.html': 'Clients',
    'users.html': 'User Management',
    'projects.html': 'Project Management',
    'employees.html': 'Employee Management',
    'finance.html': 'Quotation & Invoice',
    'online-store.html': 'Online Store',
    'settings.html': 'Company Settings',
    'it-control.html': 'IT Control Center'
  };
  const header = document.querySelector('.topbar h1');
  if (header) header.innerText = titleByPage[page] || 'M AFRI SCI ENGINEERING & CONSTRUCTION';
  renderActiveUserProfile();

  document.querySelectorAll('.top-menu .menu-btn').forEach((btn) => {
    const hrefMatch = String(btn.getAttribute('onclick') || '').match(/'([^']+\.html)'/i);
    const isActive = hrefMatch ? hrefMatch[1].toLowerCase() === page : false;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
}

function showFinTab(tab) {
  document.querySelectorAll('.subpanel').forEach(s => s.classList.remove('active'));
  document.getElementById(tab).classList.add('active');
  document.querySelectorAll('.subtab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
}

async function prepareHeaders(json = true) {
  const headers = {};
  if (json) headers['Content-Type'] = 'application/json';
  const token = window.localStorage.getItem('authToken');
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function restoreSession() {
  const token = window.localStorage.getItem('authToken');
  if (!token) return null;
  try {
    const res = await fetch(apiUrl('/profile'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('profile fetch failed');
    const user = await res.json();
    state.user = user;
    renderActiveUserProfile();
    return user;
  } catch (error) {
    console.warn('restoreSession', error);
    window.localStorage.removeItem('authToken');
    state.user = null;
    renderActiveUserProfile();
    return null;
  }
}

function showRoleControls() {
  const role = getCurrentRole();
  const canMutate = canMutateContent();
  const currentPage = getCurrentPage();
  const allowedPages = getAllowedPages(role);
  const createActors = document.querySelectorAll('#app-shell form button[type="submit"]');
  createActors.forEach((btn) => {
    if (role === 'viewer' && !isViewerAllowedControl(btn)) {
      btn.disabled = true;
      btn.title = 'Read-only access';
    } else if (!btn.dataset.roleLocked) {
      btn.disabled = false;
      if (btn.title === 'Read-only access') btn.title = '';
    }
  });

  document.querySelectorAll('#app-shell form input, #app-shell form select, #app-shell form textarea').forEach((field) => {
    if (role === 'viewer' && !isViewerAllowedControl(field)) {
      field.disabled = true;
      field.title = 'Read-only access';
    } else if (!field.dataset.roleLocked) {
      field.disabled = false;
      if (field.title === 'Read-only access') field.title = '';
    }
  });

  const importFile = document.getElementById('import-file');
  if (importFile) {
    importFile.disabled = !canMutate;
  }

  document.querySelectorAll('#app-shell [data-mutation="true"]').forEach((control) => {
    if (role === 'viewer' && !isViewerAllowedControl(control)) {
      control.disabled = true;
      if (!control.dataset.roleLocked) control.title = 'Read-only access';
    } else if (!control.dataset.roleLocked) {
      control.disabled = false;
      if (control.title === 'Read-only access') control.title = '';
    }
  });

  const userMgmtSection = document.getElementById('users');
  if (userMgmtSection) {
    userMgmtSection.style.display = (role === 'admin' || role === 'it') ? 'block' : 'none';
  }

  const userNotice = document.getElementById('user-mgmt-notice');
  if (userNotice) {
    userNotice.hidden = isPrivilegedUser();
    userNotice.textContent = 'Only Admin and IT accounts can manage usernames, passwords, and roles.';
  }

  ensureNavButton('timeline', 'Company Timeline', 'timeline-menu-btn', 'settings-menu-btn');
  ensureNavButton('online-store', 'Online Store', 'online-store-menu-btn', 'settings-menu-btn');

  const usersMenuButton = ensureNavButton('users', 'User Management', 'users-menu-btn');
  if (usersMenuButton) {
    usersMenuButton.style.display = 'inline-block';
  }

  const itMenuButton = document.getElementById('it-menu-btn');
  if (itMenuButton) {
    itMenuButton.style.display = 'inline-block';
  }

  document.querySelectorAll('.top-menu .menu-btn').forEach((button) => {
    const page = getButtonPage(button);
    if (!page || page === 'login') return;
    const isAllowed = allowedPages.includes(page);
    button.classList.remove('nav-hidden');
    button.style.display = role === 'store' && !isAllowed ? 'none' : 'inline-block';
    button.disabled = !isAllowed;
    button.classList.toggle('menu-btn-locked', !isAllowed);
    button.setAttribute('aria-disabled', String(!isAllowed));
    button.title = isAllowed ? '' : `Not available for ${role.toUpperCase()} access`;
  });

  if (state.user && currentPage !== 'login' && !canAccessPage(currentPage, role)) {
    window.location.href = `${getDefaultLandingPage(role)}.html`;
  }
}

async function apiGet(entity) {
  try {
    const res = await fetch(apiUrl(`/${entity}`), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed fetch ' + entity);
    return res.json();
  } catch (error) {
    console.error('apiGet', entity, error);
    return [];
  }
}

async function apiPost(entity, payload) {
  if (state.user && !canMutateContent()) {
    alert('You currently have read-only access.');
    return null;
  }
  try {
    const res = await fetch(apiUrl(`/${entity}`), {
      method: 'POST',
      headers: await prepareHeaders(true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed post ' + entity);
    }
    return res.json();
  } catch (error) {
    console.error('apiPost', entity, error);
    alert(error.message);
    return null;
  }
}

async function apiPut(entity, id, payload) {
  if (state.user && !canMutateContent()) {
    alert('You currently have read-only access.');
    return null;
  }
  try {
    const res = await fetch(apiUrl(`/${entity}/${id}`), {
      method: 'PUT',
      headers: await prepareHeaders(true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed update ${entity}`);
    }
    return res.json();
  } catch (error) {
    console.error('apiPut', entity, error);
    alert(error.message);
    return null;
  }
}

async function apiDelete(entity, id) {
  if (state.user && !canMutateContent()) {
    alert('You currently have read-only access.');
    return null;
  }
  try {
    const res = await fetch(apiUrl(`/${entity}/${id}`), { method: 'DELETE', headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed delete ' + entity);
    return res.json();
  } catch (error) {
    console.error('apiDelete', entity, error);
    alert(error.message);
    return null;
  }
}

async function exportEntity(entity) {
  try {
    const res = await fetch(apiUrl(`/${entity}/export`), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entity}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('exportEntity', entity, error);
    alert(error.message);
  }
}

async function importEntity(entity, file) {
  if (state.user && !canMutateContent()) return alert('You currently have read-only access.');
  try {
    if (!file) return alert('Select file first');
    const formData = new FormData();
    formData.append('file', file);
    const token = window.localStorage.getItem('authToken');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(apiUrl(`/${entity}/import`), {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Import failed');
    }
    const data = await res.json();
    alert(`Imported ${data.imported || 0} rows into ${entity}`);
    await fetchAllData();
  } catch (error) {
    console.error('importEntity', entity, error);
    alert(error.message);
  }
}

function promptEditFields(title, fields) {
  const result = {};
  for (const field of fields) {
    const nextValue = window.prompt(field.label, field.value ?? '');
    if (nextValue === null) return null;
    result[field.key] = field.numeric ? Number(nextValue || 0) : nextValue;
  }
  return result;
}

function setInlineEditor(formId, editIdInputId, submitButtonId, editingId, submitLabel, editingLabel = 'Editing record') {
  const form = document.getElementById(formId);
  const editIdInput = document.getElementById(editIdInputId);
  const submitButton = document.getElementById(submitButtonId);
  if (editIdInput) editIdInput.value = editingId ? String(editingId) : '';
  if (submitButton) submitButton.textContent = editingId ? submitLabel : submitButton.dataset.defaultLabel || submitButton.textContent;
  if (form) {
    form.dataset.editing = editingId ? 'true' : 'false';
    form.dataset.editingLabel = editingId ? editingLabel : '';
  }
}

function resetInlineEditor(formId, editIdInputId, submitButtonId) {
  const form = document.getElementById(formId);
  const editIdInput = document.getElementById(editIdInputId);
  const submitButton = document.getElementById(submitButtonId);
  if (editIdInput) editIdInput.value = '';
  if (submitButton) submitButton.textContent = submitButton.dataset.defaultLabel || submitButton.textContent;
  if (form) {
    form.dataset.editing = 'false';
    form.dataset.editingLabel = '';
  }
}

async function fetchAllData() {
  const role = getCurrentRole();
  const canRead = (roles) => roles.includes(role);

  state.marketing = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('marketing') : [];
  state.ads = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('advertising') : [];
  state.socialmedia = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('socialmedia') : [];
  state.socialfollowups = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('socialfollowups') : [];
  state.timeline = canRead(['viewer', 'manager', 'director', 'admin', 'it']) ? await fetchTimeline() : [];
  state.projects = canRead(['viewer', 'manager', 'director', 'admin', 'it']) ? await apiGet('projects') : [];
  state.employees = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('employees') : [];
  state.quotes = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('quotes') : [];
  state.company = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('company') : {};
  state.invoices = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('invoices') : [];
  state.payrollRuns = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('payroll_runs') : [];
  state.debitOrders = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('debit_orders') : [];
  state.campaigns = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('campaigns') : [];
  state.responses = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('responses') : [];
  state.appointments = canRead(['viewer', 'manager', 'director', 'admin', 'it']) ? await apiGet('appointments') : [];
  state.humanresources = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('human_resources') : [];
  state.clients = canRead(['viewer', 'manager', 'director', 'admin', 'it']) ? await apiGet('clients') : [];
  state.afriscihouseplans = canRead(['manager', 'director', 'admin', 'it']) ? await apiGet('afriscihouseplans') : [];
  state.onlineStore = canAccessPage('online-store', role) ? await apiGet('online_store') : [];
  state.users = isPrivilegedUser() ? await apiGet('users') : [];
  await fetchCampaignConfig();
  await fetchITContent();
  await fetchITAssets();
  await fetchITSessions();
  await fetchITActivity();
  await fetchITHealth();
  renderAll();
}

async function fetchTimeline() {
  try {
    const res = await fetch(apiUrl('/timeline'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch timeline');
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.error('fetchTimeline', error);
    return [];
  }
}

async function fetchCampaignConfig() {
  if (!isPrivilegedUser()) {
    state.campaignConfig = {
      email_enabled: false,
      smtp_host: '',
      smtp_port: 587,
      smtp_secure: false,
      smtp_username: '',
      smtp_password: '',
      smtp_from_name: '',
      smtp_from_email: '',
      smtp_reply_to: '',
      sms_enabled: false,
      sms_provider_url: '',
      sms_auth_token: '',
      sms_sender_id: '',
      sms_webhook_headers: '',
      updated_at: ''
    };
    return;
  }
  try {
    const res = await fetch(apiUrl('/campaign-config'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch campaign config');
    const data = await res.json();
    state.campaignConfig = {
      email_enabled: Boolean(data.email_enabled),
      smtp_host: data.smtp_host || '',
      smtp_port: Number(data.smtp_port || 587),
      smtp_secure: Boolean(data.smtp_secure),
      smtp_username: data.smtp_username || '',
      smtp_password: data.smtp_password || '',
      smtp_from_name: data.smtp_from_name || '',
      smtp_from_email: data.smtp_from_email || '',
      smtp_reply_to: data.smtp_reply_to || '',
      sms_enabled: Boolean(data.sms_enabled),
      sms_provider_url: data.sms_provider_url || '',
      sms_auth_token: data.sms_auth_token || '',
      sms_sender_id: data.sms_sender_id || '',
      sms_webhook_headers: data.sms_webhook_headers || '',
      updated_at: data.updated_at || ''
    };
  } catch (error) {
    console.warn('fetchCampaignConfig', error);
  }
}

async function fetchITContent() {
  const defaultContent = getDefaultITContent();
  try {
    const res = await fetch(apiUrl('/it/content'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch IT content');
    const data = await res.json();
    state.itcontent = {
      phone: data.phone || '',
      hero_text: data.hero_text || '',
      layout: data.layout || 'standard',
      theme: data.theme || 'light',
      font_family: data.font_family || '',
      primary_color: data.primary_color || '',
      accent_color: data.accent_color || '',
      surface_color: data.surface_color || '',
      text_color: data.text_color || '',
      background_url: data.background_url || '',
      media_url: data.media_url || '',
      blocks: Array.isArray(data.blocks) ? data.blocks : [],
      website_enabled: Boolean(data.website_enabled),
      website_title: data.website_title || '',
      website_tagline: data.website_tagline || '',
      website_about: data.website_about || '',
      website_cta: data.website_cta || 'Request a consultation',
      website_media_url: data.website_media_url || '',
      website_sections: normalizeWebsiteSections(data.website_sections),
      website_template: data.website_template || 'project-showcase',
      website_industry_focus: data.website_industry_focus || 'Construction and engineering operations',
      website_hero_label: data.website_hero_label || 'Construction and engineering',
      website_primary_action_url: data.website_primary_action_url || '#contact',
      website_secondary_action_text: data.website_secondary_action_text || 'View capabilities',
      website_secondary_action_url: data.website_secondary_action_url || '#services',
      website_services: Array.isArray(data.website_services) ? data.website_services : [],
      website_stats: Array.isArray(data.website_stats) ? data.website_stats : [],
      website_testimonials: Array.isArray(data.website_testimonials) ? data.website_testimonials : [],
      operations_notes: data.operations_notes || ''
    };
  } catch (error) {
    console.error('fetchITContent', error);
    state.itcontent = defaultContent;
  }
  applyManagedAppearance(state.itcontent);
}

async function fetchITAssets() {
  if (!isPrivilegedUser()) {
    state.itAssets = [];
    return;
  }
  try {
    const res = await fetch(apiUrl('/it/assets'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch IT assets');
    state.itAssets = await res.json();
  } catch (error) {
    console.error('fetchITAssets', error);
    state.itAssets = [];
  }
}

async function deleteITAsset(assetName) {
  if (!isPrivilegedUser()) {
    alert('Only Admin or IT users can delete uploaded assets.');
    return;
  }
  const normalizedName = String(assetName || '').trim();
  if (!normalizedName) return;
  if (!window.confirm(`Delete uploaded asset "${normalizedName}"?`)) return;

  const res = await fetch(apiUrl(`/it/assets/${encodeURIComponent(normalizedName)}`), {
    method: 'DELETE',
    headers: await prepareHeaders(false)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to delete asset');
    return;
  }

  await fetchITAssets();
  await fetchITContent();
  renderITOverview();
}

async function fetchITSessions() {
  if (!isPrivilegedUser()) {
    state.itSessions = [];
    return;
  }
  try {
    const res = await fetch(apiUrl('/it/sessions'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch active sessions');
    state.itSessions = await res.json();
  } catch (error) {
    console.error('fetchITSessions', error);
    state.itSessions = [];
  }
}

async function fetchITHealth() {
  if (!isPrivilegedUser()) {
    state.itHealth = null;
    return;
  }
  try {
    const res = await fetch(apiUrl('/it/health'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch health data');
    state.itHealth = await res.json();
  } catch (error) {
    console.error('fetchITHealth', error);
    state.itHealth = null;
  }
}

async function fetchITActivity() {
  if (!isPrivilegedUser()) {
    state.itActivity = [];
    return;
  }
  try {
    const res = await fetch(apiUrl('/it/activity'), { headers: await prepareHeaders(false) });
    if (!res.ok) throw new Error('Failed to fetch activity log');
    state.itActivity = await res.json();
  } catch (error) {
    console.error('fetchITActivity', error);
    state.itActivity = [];
  }
}

async function saveITContent(silent = false) {
  if (!isPrivilegedUser()) return alert('Only Admin or IT users can save this page.');
  try {
    const payload = {
      phone: document.getElementById('it-phone').value.trim(),
      hero_text: document.getElementById('it-hero-text').value.trim(),
      layout: document.getElementById('it-layout').value,
      theme: document.getElementById('it-theme').value,
      font_family: document.getElementById('it-font-family')?.value.trim() || '',
      primary_color: document.getElementById('it-primary-color')?.value.trim() || '',
      accent_color: document.getElementById('it-accent-color')?.value.trim() || '',
      surface_color: document.getElementById('it-surface-color')?.value.trim() || '',
      text_color: document.getElementById('it-text-color')?.value.trim() || '',
      background_url: document.getElementById('it-background-url').value.trim(),
      media_url: document.getElementById('it-media-url').value.trim(),
      blocks: state.itcontent.blocks || [],
      website_enabled: document.getElementById('website-enabled').checked,
      website_title: document.getElementById('website-title').value.trim(),
      website_tagline: document.getElementById('website-tagline').value.trim(),
      website_about: document.getElementById('website-about').value.trim(),
      website_template: document.getElementById('website-template')?.value || 'project-showcase',
      website_industry_focus: document.getElementById('website-industry-focus')?.value.trim() || 'Construction and engineering operations',
      website_hero_label: document.getElementById('website-hero-label')?.value.trim() || 'Construction and engineering',
      website_primary_action_url: document.getElementById('website-primary-action-url')?.value.trim() || '#contact',
      website_secondary_action_text: document.getElementById('website-secondary-action-text')?.value.trim() || 'View capabilities',
      website_secondary_action_url: document.getElementById('website-secondary-action-url')?.value.trim() || '#services',
      website_cta: document.getElementById('website-cta').value.trim(),
      website_media_url: document.getElementById('website-media-url').value.trim(),
      operations_notes: document.getElementById('it-operations-notes')?.value.trim() || '',
      website_sections: buildWebsiteSectionsFromInputs(),
      website_services: parseStructuredLines(document.getElementById('website-services-builder')?.value || '', ['title', 'description', 'meta']),
      website_stats: parseStructuredLines(document.getElementById('website-stats-builder')?.value || '', ['value', 'label', 'detail']),
      website_testimonials: parseStructuredLines(document.getElementById('website-testimonials-builder')?.value || '', ['quote', 'author', 'role'])
    };
    const res = await fetch(apiUrl('/it/content'), {
      method: 'POST',
      headers: await prepareHeaders(true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save IT content');
    }
    const data = await res.json();
    state.itcontent = {
      phone: data.phone || '',
      hero_text: data.hero_text || '',
      layout: data.layout || 'standard',
      theme: data.theme || 'light',
      font_family: data.font_family || '',
      primary_color: data.primary_color || '',
      accent_color: data.accent_color || '',
      surface_color: data.surface_color || '',
      text_color: data.text_color || '',
      background_url: data.background_url || '',
      media_url: data.media_url || '',
      blocks: Array.isArray(data.blocks) ? data.blocks : [],
      website_enabled: Boolean(data.website_enabled),
      website_title: data.website_title || '',
      website_tagline: data.website_tagline || '',
      website_about: data.website_about || '',
      website_cta: data.website_cta || 'Request a consultation',
      website_media_url: data.website_media_url || '',
      website_sections: normalizeWebsiteSections(data.website_sections),
      website_template: data.website_template || 'project-showcase',
      website_industry_focus: data.website_industry_focus || 'Construction and engineering operations',
      website_hero_label: data.website_hero_label || 'Construction and engineering',
      website_primary_action_url: data.website_primary_action_url || '#contact',
      website_secondary_action_text: data.website_secondary_action_text || 'View capabilities',
      website_secondary_action_url: data.website_secondary_action_url || '#services',
      website_services: Array.isArray(data.website_services) ? data.website_services : [],
      website_stats: Array.isArray(data.website_stats) ? data.website_stats : [],
      website_testimonials: Array.isArray(data.website_testimonials) ? data.website_testimonials : [],
      operations_notes: data.operations_notes || ''
    };
    applyManagedAppearance(state.itcontent);
    renderITControl();
    if (!silent) alert('IT page updated successfully.');
  } catch (error) {
    console.error('saveITContent', error);
    alert(error.message);
  }
}

async function submitITContent(e) {
  e.preventDefault();
  await saveITContent();
}

async function submitITBlock(e) {
  e.preventDefault();
  if (!isPrivilegedUser()) return alert('Only Admin or IT users can add blocks.');
  const type = document.getElementById('it-block-type').value;
  const value = document.getElementById('it-block-value').value.trim();
  if (!value) return alert('Please enter block content first.');
  state.itcontent.blocks = state.itcontent.blocks || [];
  state.itcontent.blocks.push({ type, value });
  document.getElementById('it-block-value').value = '';
  renderITControl();
  await saveITContent(true);
}

async function submitWebsiteSection(e) {
  e.preventDefault();
  if (!isPrivilegedUser()) return alert('Only Admin or IT users can publish website sections.');
  const title = document.getElementById('website-section-title')?.value.trim();
  const asset_url = document.getElementById('website-section-asset')?.value || '';
  if (!title) return alert('Enter a section title first.');
  state.itcontent.website_sections = normalizeWebsiteSections([
    ...buildWebsiteSectionsFromInputs(),
    { title, asset_url }
  ]);
  const titleInput = document.getElementById('website-section-title');
  if (titleInput) titleInput.value = '';
  renderITControl();
  await saveITContent(true);
}

async function removeITBlock(index) {
  if (!isPrivilegedUser()) return;
  state.itcontent.blocks = (state.itcontent.blocks || []).filter((_, idx) => idx !== index);
  renderITControl();
  await saveITContent(true);
}

async function uploadITMedia() {
  if (!isPrivilegedUser()) return alert('Only Admin or IT users can upload IT media.');
  const fileInput = document.getElementById('it-upload-file');
  const targetSelect = document.getElementById('it-upload-target');
  const file = fileInput?.files?.[0];
  const target = targetSelect?.value || 'media_url';
  if (!file) return alert('Choose an image, video, PDF, CSV, text, or Word file first.');

  if (target === 'background_url' && !file.type.startsWith('image/')) {
    return alert('App background uploads must be image files.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('target', target);
  const res = await fetch(apiUrl('/it/upload'), {
    method: 'POST',
    headers: await prepareHeaders(false),
    body: formData
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Upload failed');
    return;
  }
  const data = await res.json();
  const targetInput = document.getElementById(target);
  if (targetInput) {
    targetInput.value = data.url;
  }
  if (fileInput) fileInput.value = '';
  await fetchITAssets();
  await saveITContent(true);
}

function openCompanyWebsitePreview() {
  window.open('./website.html', '_blank', 'noopener');
}

function renderITControl() {
  const itPanel = document.getElementById('it-control');
  if (!itPanel) return;
  const content = state.itcontent || getDefaultITContent();
  const pendingRegistrations = getPendingRegistrationUsers();
  const approvedUsers = (state.users || []).filter((user) => Boolean(user.approved));
  const liveSessions = state.itSessions || [];
  const healthFiles = state.itHealth?.files || [];
  const healthyFiles = healthFiles.filter((file) => file.exists && file.readable);
  const failingFiles = healthFiles.filter((file) => !file.exists || !file.readable);

  const phoneInput = document.getElementById('it-phone');
  const textInput = document.getElementById('it-hero-text');
  const layoutInput = document.getElementById('it-layout');
  const themeInput = document.getElementById('it-theme');
  const fontFamilyInput = document.getElementById('it-font-family');
  const primaryColorInput = document.getElementById('it-primary-color');
  const accentColorInput = document.getElementById('it-accent-color');
  const surfaceColorInput = document.getElementById('it-surface-color');
  const textColorInput = document.getElementById('it-text-color');
  const backgroundInput = document.getElementById('it-background-url');
  const mediaInput = document.getElementById('it-media-url');
  const websiteEnabledInput = document.getElementById('website-enabled');
  const websiteTitleInput = document.getElementById('website-title');
  const websiteTaglineInput = document.getElementById('website-tagline');
  const websiteAboutInput = document.getElementById('website-about');
  const websiteTemplateInput = document.getElementById('website-template');
  const websiteIndustryFocusInput = document.getElementById('website-industry-focus');
  const websiteHeroLabelInput = document.getElementById('website-hero-label');
  const websitePrimaryActionUrlInput = document.getElementById('website-primary-action-url');
  const websiteSecondaryActionTextInput = document.getElementById('website-secondary-action-text');
  const websiteSecondaryActionUrlInput = document.getElementById('website-secondary-action-url');
  const websiteCtaInput = document.getElementById('website-cta');
  const websiteMediaInput = document.getElementById('website-media-url');
  const websiteSectionsInput = document.getElementById('website-sections');
  const websiteServicesBuilderInput = document.getElementById('website-services-builder');
  const websiteStatsBuilderInput = document.getElementById('website-stats-builder');
  const websiteTestimonialsBuilderInput = document.getElementById('website-testimonials-builder');
  const operationsNotesInput = document.getElementById('it-operations-notes');
  if (phoneInput) phoneInput.value = content.phone || '';
  if (textInput) textInput.value = content.hero_text || '';
  if (layoutInput) layoutInput.value = content.layout || 'standard';
  if (themeInput) themeInput.value = THEME_OPTIONS.includes(content.theme) ? content.theme : 'light';
  if (fontFamilyInput) fontFamilyInput.value = content.font_family || '';
  if (primaryColorInput) primaryColorInput.value = content.primary_color || '';
  if (accentColorInput) accentColorInput.value = content.accent_color || '';
  if (surfaceColorInput) surfaceColorInput.value = content.surface_color || '';
  if (textColorInput) textColorInput.value = content.text_color || '';
  if (backgroundInput) backgroundInput.value = content.background_url || '';
  if (mediaInput) mediaInput.value = content.media_url || '';
  if (websiteEnabledInput) websiteEnabledInput.checked = Boolean(content.website_enabled);
  if (websiteTitleInput) websiteTitleInput.value = content.website_title || '';
  if (websiteTaglineInput) websiteTaglineInput.value = content.website_tagline || '';
  if (websiteAboutInput) websiteAboutInput.value = content.website_about || '';
  if (websiteTemplateInput) websiteTemplateInput.value = content.website_template || 'project-showcase';
  if (websiteIndustryFocusInput) websiteIndustryFocusInput.value = content.website_industry_focus || 'Construction and engineering operations';
  if (websiteHeroLabelInput) websiteHeroLabelInput.value = content.website_hero_label || 'Construction and engineering';
  if (websitePrimaryActionUrlInput) websitePrimaryActionUrlInput.value = content.website_primary_action_url || '#contact';
  if (websiteSecondaryActionTextInput) websiteSecondaryActionTextInput.value = content.website_secondary_action_text || 'View capabilities';
  if (websiteSecondaryActionUrlInput) websiteSecondaryActionUrlInput.value = content.website_secondary_action_url || '#services';
  if (websiteCtaInput) websiteCtaInput.value = content.website_cta || 'Request a consultation';
  if (websiteMediaInput) websiteMediaInput.value = content.website_media_url || '';
  if (websiteSectionsInput) websiteSectionsInput.value = normalizeWebsiteSections(content.website_sections).map((item) => item.title).join('\n');
  if (websiteServicesBuilderInput) websiteServicesBuilderInput.value = serializeStructuredLines(content.website_services, ['title', 'description', 'meta']);
  if (websiteStatsBuilderInput) websiteStatsBuilderInput.value = serializeStructuredLines(content.website_stats, ['value', 'label', 'detail']);
  if (websiteTestimonialsBuilderInput) websiteTestimonialsBuilderInput.value = serializeStructuredLines(content.website_testimonials, ['quote', 'author', 'role']);
  if (operationsNotesInput) operationsNotesInput.value = content.operations_notes || '';

  document.body.setAttribute('data-layout', content.layout || 'standard');
  applyManagedAppearance(content);

  const approvalCount = document.getElementById('it-approval-count');
  if (approvalCount) approvalCount.textContent = String(pendingRegistrations.length);
  const sessionCount = document.getElementById('it-session-count');
  if (sessionCount) sessionCount.textContent = String(liveSessions.length);
  const assetCount = document.getElementById('it-asset-count');
  if (assetCount) assetCount.textContent = String(state.itAssets.length);
  const approvedCount = document.getElementById('it-approved-count');
  if (approvedCount) approvedCount.textContent = String(approvedUsers.length);
  const totalUsers = document.getElementById('it-total-users');
  if (totalUsers) totalUsers.textContent = String((state.users || []).length);
  const publishedState = document.getElementById('it-website-state');
  if (publishedState) publishedState.textContent = content.website_enabled ? 'Live' : 'Draft';
  const lastActivity = document.getElementById('it-last-activity');
  if (lastActivity) lastActivity.textContent = state.itActivity?.[0]?.at ? formatDateLabel(state.itActivity[0].at) : 'No recent activity';
  const openIssues = document.getElementById('it-open-issues');
  if (openIssues) openIssues.textContent = String(failingFiles.length);

  const previewPhone = document.getElementById('it-preview-phone');
  if (previewPhone) previewPhone.innerText = content.phone || 'Not set';
  const previewText = document.getElementById('it-preview-text');
  if (previewText) previewText.innerText = content.hero_text || 'No editable text yet.';
  renderMediaPreview(document.getElementById('it-preview-media-wrap'), content.media_url, 'IT media preview');
  renderMediaPreview(document.getElementById('it-preview-background-wrap'), content.background_url, 'App background preview');

  const blockList = document.getElementById('it-block-list');
  if (blockList) {
    blockList.innerHTML = '';
    (content.blocks || []).forEach((block, index) => {
      const li = document.createElement('li');
      li.innerText = `${block.type.toUpperCase()}: ${block.value}`;
      if (isPrivilegedUser()) {
        const del = document.createElement('button');
        del.className = 'btn';
        del.type = 'button';
        del.innerText = 'Remove';
        markMutationAction(del);
        del.onclick = async () => { await removeITBlock(index); };
        li.append(' ', del);
      }
      blockList.appendChild(li);
    });
  }

  const previewBlocks = document.getElementById('it-preview-blocks');
  if (previewBlocks) {
    previewBlocks.innerHTML = '';
    (content.blocks || []).forEach((block) => {
      if (block.type === 'media') {
        const wrap = document.createElement('div');
        renderMediaPreview(wrap, block.value, 'Media block');
        previewBlocks.appendChild(wrap);
      } else if (block.type === 'file') {
        const p = document.createElement('p');
        p.className = 'published-block';
        p.innerHTML = `<a href="${block.value}" target="_blank" rel="noopener">Open published file</a>`;
        previewBlocks.appendChild(p);
      } else {
        const p = document.createElement('p');
        p.innerText = block.value;
        previewBlocks.appendChild(p);
      }
    });
  }

  const websitePreviewTitle = document.getElementById('website-preview-title');
  const websitePreviewTagline = document.getElementById('website-preview-tagline');
  const websitePreviewAbout = document.getElementById('website-preview-about');
  const websitePreviewCta = document.getElementById('website-preview-cta');
  const websitePreviewState = document.getElementById('website-preview-state');
  const websitePreviewSections = document.getElementById('website-preview-sections');
  if (websitePreviewTitle) websitePreviewTitle.innerText = content.website_title || 'Company website title';
  if (websitePreviewTagline) websitePreviewTagline.innerText = content.website_tagline || 'Website tagline preview';
  if (websitePreviewAbout) websitePreviewAbout.innerText = content.website_about || 'Describe your company website content here.';
  if (websitePreviewCta) websitePreviewCta.innerText = content.website_cta || 'Request a consultation';
  if (websitePreviewState) websitePreviewState.innerText = content.website_enabled ? 'Website is live' : 'Website is currently disabled';
  const websitePreviewTheme = document.getElementById('website-preview-theme');
  if (websitePreviewTheme) websitePreviewTheme.textContent = `${content.website_template || 'project-showcase'} • ${content.theme || 'light'} theme`;
  const websitePreviewIndustry = document.getElementById('website-preview-industry');
  if (websitePreviewIndustry) websitePreviewIndustry.textContent = content.website_industry_focus || 'Construction and engineering operations';
  if (websitePreviewSections) {
    websitePreviewSections.innerHTML = '';
    normalizeWebsiteSections(content.website_sections).forEach((section) => {
      const li = document.createElement('li');
      li.innerHTML = section.asset_url
        ? `<strong>${section.title}</strong><div class="website-section-asset"><a href="${section.asset_url}" target="_blank" rel="noopener">Attached asset</a></div>`
        : section.title;
      websitePreviewSections.appendChild(li);
    });
  }
  const websitePreviewServices = document.getElementById('website-preview-services');
  if (websitePreviewServices) {
    websitePreviewServices.innerHTML = '';
    (content.website_services || []).forEach((service) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${escapeHtml(service.title || 'Service')}</strong><div class="asset-meta">${escapeHtml(service.meta || '')}</div><div>${escapeHtml(service.description || '')}</div>`;
      websitePreviewServices.appendChild(li);
    });
    if (!(content.website_services || []).length) {
      websitePreviewServices.innerHTML = '<li class="data-empty">Add services in the builder to preview them here.</li>';
    }
  }
  const websitePreviewStats = document.getElementById('website-preview-stats');
  if (websitePreviewStats) {
    websitePreviewStats.innerHTML = '';
    (content.website_stats || []).forEach((item) => {
      const stat = document.createElement('div');
      stat.className = 'operations-metric';
      stat.innerHTML = `<strong>${escapeHtml(item.value || '0')}</strong><span>${escapeHtml(item.label || '')}</span><small>${escapeHtml(item.detail || '')}</small>`;
      websitePreviewStats.appendChild(stat);
    });
    if (!(content.website_stats || []).length) {
      websitePreviewStats.innerHTML = '<div class="data-empty">Add stats like projects delivered or team size.</div>';
    }
  }
  const websitePreviewTestimonials = document.getElementById('website-preview-testimonials');
  if (websitePreviewTestimonials) {
    websitePreviewTestimonials.innerHTML = '';
    (content.website_testimonials || []).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'published-block';
      card.innerHTML = `<strong>${escapeHtml(item.author || 'Client')}</strong><div class="asset-meta">${escapeHtml(item.role || '')}</div><div>${escapeHtml(item.quote || '')}</div>`;
      websitePreviewTestimonials.appendChild(card);
    });
    if (!(content.website_testimonials || []).length) {
      websitePreviewTestimonials.innerHTML = '<div class="data-empty">Add testimonial lines to preview trust content.</div>';
    }
  }
  renderMediaPreview(document.getElementById('website-preview-media'), content.website_media_url || content.media_url, 'Website media preview');

  const websitePreviewBlocks = document.getElementById('website-preview-blocks');
  if (websitePreviewBlocks) {
    websitePreviewBlocks.innerHTML = '';
    (content.blocks || []).forEach((block) => {
      const item = document.createElement('div');
      item.className = 'published-block';
      if (block.type === 'file') {
        item.innerHTML = `<a href="${block.value}" target="_blank" rel="noopener">Published file block</a>`;
      } else if (block.type === 'media') {
        item.textContent = `Published media: ${block.value}`;
      } else {
        item.textContent = block.value;
      }
      websitePreviewBlocks.appendChild(item);
    });
  }

  const openWebsiteBtn = document.getElementById('it-open-website');
  if (openWebsiteBtn) {
    openWebsiteBtn.onclick = openCompanyWebsitePreview;
  }
  const openUsersBtn = document.getElementById('it-open-users');
  if (openUsersBtn) {
    openUsersBtn.onclick = () => { window.location.href = 'users.html'; };
  }
  const pendingList = document.getElementById('it-registration-requests');
  if (pendingList) {
    pendingList.innerHTML = '';
    if (!pendingRegistrations.length) {
      pendingList.innerHTML = '<li class="data-empty">No pending online account requests right now.</li>';
    } else {
      pendingRegistrations.forEach((user) => {
        const li = document.createElement('li');
        li.className = 'it-queue-item';
        li.innerHTML = `
          <div class="it-queue-main">
            <strong>${escapeHtml(user.username || '')}</strong>
            <div class="asset-meta">${escapeHtml(String(user.role || 'viewer').toUpperCase())} request • Default pages: ${escapeHtml((user.allowed_pages || []).join(', ') || 'None')}</div>
          </div>
          <div class="it-queue-actions">
            <button class="btn btn-primary" type="button">Approve</button>
            <button class="btn btn-secondary" type="button">Decline</button>
          </div>
        `;
        const [approveBtn, declineBtn] = li.querySelectorAll('button');
        markMutationAction(approveBtn);
        markMutationAction(declineBtn);
        approveBtn.onclick = async () => approveRegistrationRequest(user);
        declineBtn.onclick = async () => declineRegistrationRequest(user);
        pendingList.appendChild(li);
      });
    }
  }
  const userQuickList = document.getElementById('it-user-quick-list');
  if (userQuickList) {
    userQuickList.innerHTML = '';
    (state.users || []).slice(0, 8).forEach((user) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${escapeHtml(user.username || '')}</strong><div class="asset-meta">${escapeHtml(String(user.role || '').toUpperCase())} • ${user.approved ? 'Approved' : 'Pending approval'}</div>`;
      if (isPrivilegedUser() && user.username !== 'admin' && user.id !== state.user?.id) {
        const del = document.createElement('button');
        del.className = 'btn';
        del.type = 'button';
        del.textContent = 'Delete User';
        markMutationAction(del);
        del.onclick = async () => {
          await apiDelete('users', user.id);
          await fetchAllData();
        };
        li.appendChild(del);
      }
      userQuickList.appendChild(li);
    });
    if (!(state.users || []).length) userQuickList.innerHTML = '<li class="data-empty">No user records loaded.</li>';
  }

  const sessionList = document.getElementById('it-session-list');
  if (sessionList) {
    sessionList.innerHTML = '';
    if (!liveSessions.length) {
      const li = document.createElement('li');
      li.textContent = 'No active sessions right now.';
      sessionList.appendChild(li);
    } else {
      liveSessions.forEach((session) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${session.username}</strong> (${String(session.role || 'viewer').toUpperCase()})<br><span class="asset-meta">Page: ${session.page || 'unknown'} • Action: ${session.action || 'idle'} • Last seen: ${new Date(session.last_seen).toLocaleString()}</span>`;
        sessionList.appendChild(li);
      });
    }
  }

  const scanList = document.getElementById('it-health-list');
  if (scanList) {
    scanList.innerHTML = '';
    const health = state.itHealth;
    if (!health) {
      const li = document.createElement('li');
      li.textContent = 'Health scan not available yet.';
      scanList.appendChild(li);
    } else {
      const summary = document.createElement('li');
      summary.innerHTML = `
        <strong>${failingFiles.length ? 'ATTENTION' : 'PASS'}</strong><br>
        <span class="asset-meta">API ${health.api} • Database ${health.database} • ${healthyFiles.length}/${(health.files || []).length} core files ready • Active users ${health.active_users}</span>
      `;
      scanList.appendChild(summary);
      if (failingFiles.length) {
        const warn = document.createElement('li');
        warn.innerHTML = `<strong>Needs review</strong><br><span class="asset-meta">${failingFiles.map((file) => file.file).join(', ')}</span>`;
        scanList.appendChild(warn);
      }
      healthyFiles.forEach((file) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${file.file}</strong><br><span class="asset-meta">OK • ${Math.round((file.size || 0) / 1024)} KB • ${file.lines || 0} lines • ${new Date(file.modified_at).toLocaleString()}</span>`;
        scanList.appendChild(li);
      });
    }
  }

  const activityList = document.getElementById('it-activity-list');
  if (activityList) {
    activityList.innerHTML = '';
    if (!state.itActivity.length) {
      const li = document.createElement('li');
      li.textContent = 'No recent activity captured yet.';
      activityList.appendChild(li);
    } else {
      state.itActivity.forEach((entry) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${entry.username}</strong> (${String(entry.role || 'viewer').toUpperCase()})<br><span class="asset-meta">${new Date(entry.at || entry.last_seen).toLocaleString()} • ${entry.page || 'unknown'} • ${entry.action || 'idle'}</span>`;
        activityList.appendChild(li);
      });
    }
  }

  const healthCount = document.getElementById('it-health-count');
  if (healthCount) {
    healthCount.textContent = String(healthFiles.length || 0);
  }

  const apiStatus = document.getElementById('it-api-status');
  if (apiStatus) {
    apiStatus.className = `alert-pill ${getApiRoot() ? 'alert-info' : 'alert-critical'}`;
    apiStatus.textContent = getApiRoot() ? `API: ${getApiRoot()}` : 'API: not configured';
  }
  const platformStatus = document.getElementById('it-platform-status');
  if (platformStatus) {
    platformStatus.textContent = `Platform: ${getPlatformLabel()}`;
  }
  const authStatus = document.getElementById('it-auth-status');
  if (authStatus) {
    authStatus.className = `alert-pill ${state.user ? 'alert-info' : 'alert-warning'}`;
    authStatus.textContent = state.user ? `Signed in: ${state.user.username}` : 'Not signed in';
  }

  const assetList = document.getElementById('it-asset-list');
  const websiteSectionAsset = document.getElementById('website-section-asset');
  if (websiteSectionAsset) {
    const currentValue = websiteSectionAsset.value;
    websiteSectionAsset.innerHTML = '<option value="">No attached asset</option>';
    state.itAssets.forEach((asset) => {
      const option = document.createElement('option');
      option.value = asset.url;
      option.textContent = asset.name;
      websiteSectionAsset.appendChild(option);
    });
    websiteSectionAsset.value = currentValue || '';
  }
  if (assetList) {
    assetList.innerHTML = '';
    if (!state.itAssets.length) {
      const li = document.createElement('li');
      li.textContent = 'No uploaded assets yet.';
      assetList.appendChild(li);
    } else {
      state.itAssets.forEach((asset) => {
        const li = document.createElement('li');
        li.innerHTML = `<div><a class="asset-link" href="${asset.url}" target="_blank" rel="noopener">${asset.name}</a></div><div class="asset-meta">${Math.round((asset.size || 0) / 1024)} KB • ${new Date(asset.updated_at).toLocaleString()}</div><div class="form-actions"><button class="btn" type="button">Delete</button></div>`;
        li.querySelector('button')?.addEventListener('click', () => deleteITAsset(asset.name));
        assetList.appendChild(li);
      });
    }
  }
}

async function submitMarketing(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('marker-name').value,
    channel: document.getElementById('marker-channel').value,
    objective: document.getElementById('marketing-objective')?.value || '',
    owner: document.getElementById('marketing-owner')?.value || '',
    funnel_stage: document.getElementById('marketing-stage')?.value || 'Awareness',
    status: document.getElementById('marketing-status')?.value || 'Planned',
    audience: document.getElementById('marketing-audience')?.value || '',
    start_date: document.getElementById('marketing-start')?.value || '',
    end_date: document.getElementById('marketing-end')?.value || '',
    budget: Number(document.getElementById('marker-budget').value),
    roi: Number(document.getElementById('marker-roi').value),
    leads: Number(document.getElementById('marker-leads').value || 0),
    qualified_leads: Number(document.getElementById('marker-qualified-leads').value || 0),
    conversions: Number(document.getElementById('marker-conversions').value || 0),
    revenue: Number(document.getElementById('marker-revenue').value || 0),
    next_action: document.getElementById('marketing-next-action')?.value || '',
    content_plan: document.getElementById('marketing-content-plan')?.value || ''
  };
  const editingId = document.getElementById('marketing-edit-id')?.value;
  if (editingId) await apiPut('marketing', editingId, payload);
  else await apiPost('marketing', payload);
  e.target.reset();
  resetInlineEditor('marketing-form', 'marketing-edit-id', 'marketing-submit');
  await fetchAllData();
}

function renderMarketing() {
  const tbody = document.getElementById('marketing-list');
  if (!tbody) return;
  tbody.innerHTML = '';
  const budgetCanvas = document.getElementById('marketing-budget-chart');
  const roiCanvas = document.getElementById('marketing-roi-chart');
  const campaignLabels = state.marketing.map((item, index) => item.name || item.channel || `Campaign ${index + 1}`);
  const budgetValues = state.marketing.map((item) => Number(item.budget || 0));
  const roiValues = state.marketing.map((item) => Number(item.roi || 0));
  const totalBudget = budgetValues.reduce((sum, value) => sum + value, 0);
  const totalLeads = state.marketing.reduce((sum, item) => sum + Number(item.leads || 0), 0);
  const totalRevenue = state.marketing.reduce((sum, item) => sum + Number(item.revenue || 0), 0);
  const averageRoi = state.marketing.length ? state.marketing.reduce((sum, item) => sum + Number(item.roi || 0), 0) / state.marketing.length : 0;
  setText('marketing-total-budget', formatCurrency(totalBudget));
  setText('marketing-total-leads', totalLeads.toLocaleString());
  setText('marketing-total-revenue', formatCurrency(totalRevenue));
  setText('marketing-average-roi', formatPercent(averageRoi));
  drawBarChartFallback(budgetCanvas, campaignLabels, budgetValues);
  drawLineChartFallback(roiCanvas, campaignLabels, roiValues);
  const priorityList = document.getElementById('marketing-priority-list');
  if (priorityList) {
    priorityList.innerHTML = '';
    const attentionItems = [...state.marketing]
      .sort((a, b) => Number(b.budget || 0) - Number(a.budget || 0))
      .slice(0, 4);
    if (!attentionItems.length) {
      renderEmptyState(priorityList, 'Add campaigns to build the marketing action queue.');
    } else {
      attentionItems.forEach((item) => {
        const qualificationRate = 100 * safeDivide(Number(item.qualified_leads || 0), Number(item.leads || 0));
        const card = document.createElement('div');
        card.className = 'kanban-item priority-note';
        card.dataset.tone = qualificationRate < 40 ? 'warn' : 'good';
        card.innerHTML = `<strong>${escapeHtml(item.name || 'Untitled campaign')}</strong><small>${escapeHtml(item.owner || 'No owner')} • ${escapeHtml(item.status || 'Planned')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(item.channel || 'Channel pending')}</span><span class="metric-chip">${qualificationRate.toFixed(0)}% qualified</span><span class="metric-chip">${formatCurrency(item.budget || 0)}</span></div><small>${escapeHtml(item.next_action || 'No next action captured')}</small>`;
        priorityList.appendChild(card);
      });
    }
  }
  renderKanbanBoard('marketing-stage-board', ['Awareness', 'Consideration', 'Decision', 'Retention'].map((stage) => ({
    title: stage,
    subtitle: `${state.marketing.filter((item) => (item.funnel_stage || 'Awareness') === stage).length} campaign(s)`,
    items: state.marketing
      .filter((item) => (item.funnel_stage || 'Awareness') === stage)
      .map((item) => `<strong>${escapeHtml(item.name || 'Untitled')}</strong><small>${escapeHtml(item.owner || 'No owner')} • ${escapeHtml(item.status || 'Planned')}</small><div class="metric-row"><span class="metric-chip">${formatCurrency(item.budget || 0)}</span><span class="metric-chip">${Number(item.leads || 0)} leads</span></div>`)
  })));
  state.marketing.forEach(c => {
    const li = document.createElement('tr');
    li.innerHTML = `<td>${escapeHtml(c.name || '')}<div class="asset-meta">${escapeHtml(c.channel || '')}</div></td><td>${escapeHtml(c.owner || '')}</td><td>${escapeHtml(c.funnel_stage || 'Awareness')}</td><td>${escapeHtml(c.status || 'Planned')}</td><td>${formatCurrency(c.budget || 0)}</td><td>${Number(c.leads || 0)}</td><td>${Number(c.qualified_leads || 0)}</td><td>${Number(c.conversions || 0)}</td><td>${formatCurrency(c.revenue || 0)}</td><td>${Number(c.roi || 0).toFixed(1)}%</td>`;
    const actions = document.createElement('td');
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('marker-name').value = c.name || '';
      document.getElementById('marker-channel').value = c.channel || '';
      document.getElementById('marketing-objective').value = c.objective || '';
      document.getElementById('marketing-owner').value = c.owner || '';
      document.getElementById('marketing-stage').value = c.funnel_stage || 'Awareness';
      document.getElementById('marketing-status').value = c.status || 'Planned';
      document.getElementById('marketing-audience').value = c.audience || '';
      document.getElementById('marketing-start').value = c.start_date || '';
      document.getElementById('marketing-end').value = c.end_date || '';
      document.getElementById('marker-budget').value = c.budget ?? 0;
      document.getElementById('marker-roi').value = c.roi ?? 0;
      document.getElementById('marker-leads').value = c.leads ?? 0;
      document.getElementById('marker-qualified-leads').value = c.qualified_leads ?? 0;
      document.getElementById('marker-conversions').value = c.conversions ?? 0;
      document.getElementById('marker-revenue').value = c.revenue ?? 0;
      document.getElementById('marketing-next-action').value = c.next_action || '';
      document.getElementById('marketing-content-plan').value = c.content_plan || '';
      setInlineEditor('marketing-form', 'marketing-edit-id', 'marketing-submit', c.id, 'Update Campaign');
      document.getElementById('marketing-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('marketing', c.id); await fetchAllData(); };
    actions.append(edit, del);
    li.appendChild(actions);
    tbody.appendChild(li);
  });
}

async function submitAdvertising(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('ad-title').value,
    platform: document.getElementById('ad-platform').value,
    objective: document.getElementById('ad-objective')?.value || '',
    audience: document.getElementById('ad-audience')?.value || '',
    creative_format: document.getElementById('ad-format')?.value || 'Static',
    status: document.getElementById('ad-status')?.value || 'Draft',
    owner: document.getElementById('ad-owner')?.value || '',
    launch_date: document.getElementById('ad-launch-date')?.value || '',
    end_date: document.getElementById('ad-end-date')?.value || '',
    spend: Number(document.getElementById('ad-spend').value),
    impressions: Number(document.getElementById('ad-impressions').value || 0),
    clicks: Number(document.getElementById('ad-clicks').value || 0),
    responses: Number(document.getElementById('ad-responses').value || 0),
    conversions: Number(document.getElementById('ad-conversions').value || 0),
    revenue: Number(document.getElementById('ad-revenue').value || 0),
    notes: document.getElementById('ad-notes')?.value || ''
  };
  const editingId = document.getElementById('advertising-edit-id')?.value;
  if (editingId) await apiPut('advertising', editingId, payload);
  else await apiPost('advertising', payload);
  e.target.reset();
  resetInlineEditor('advertising-form', 'advertising-edit-id', 'advertising-submit');
  await fetchAllData();
}

function renderAds() {
  const tbody = document.getElementById('ad-table');
  if (!tbody) return;
  tbody.innerHTML = '';
  const spendCanvas = document.getElementById('ads-spend-chart');
  const responseCanvas = document.getElementById('ads-response-chart');
  const labels = state.ads.map((item, index) => item.title || item.platform || `Ad ${index + 1}`);
  const spendValues = state.ads.map((item) => Number(item.spend || 0));
  const responseValues = state.ads.map((item) => Number(item.responses || 0));
  drawBarChartFallback(spendCanvas, labels, spendValues);
  drawLineChartFallback(responseCanvas, labels, responseValues);
  const totalSpend = spendValues.reduce((sum, value) => sum + value, 0);
  const totalImpressions = state.ads.reduce((sum, item) => sum + Number(item.impressions || 0), 0);
  const totalResponses = responseValues.reduce((sum, value) => sum + value, 0);
  const totalRevenue = state.ads.reduce((sum, item) => sum + Number(item.revenue || 0), 0);
  setText('ads-total-spend', formatCurrency(totalSpend));
  setText('ads-total-impressions', totalImpressions.toLocaleString());
  setText('ads-total-responses', totalResponses.toLocaleString());
  setText('ads-total-roas', `${safeDivide(totalRevenue, totalSpend || 1).toFixed(1)}x`);
  const priorityList = document.getElementById('ads-priority-list');
  if (priorityList) {
    priorityList.innerHTML = '';
    const items = [...state.ads]
      .sort((a, b) => safeDivide(Number(a.responses || 0), Number(a.clicks || 0) || 1) - safeDivide(Number(b.responses || 0), Number(b.clicks || 0) || 1))
      .slice(0, 4);
    if (!items.length) renderEmptyState(priorityList, 'Add ad campaigns to start the optimization queue.');
    items.forEach((item) => {
      const cpc = safeDivide(Number(item.spend || 0), Number(item.clicks || 0) || 1);
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = (item.status || '') === 'Paused' ? 'warn' : 'danger';
      card.innerHTML = `<strong>${escapeHtml(item.title || 'Untitled ad')}</strong><small>${escapeHtml(item.platform || 'Platform pending')} • ${escapeHtml(item.status || 'Draft')}</small><div class="metric-row"><span class="metric-chip">${formatCurrency(item.spend || 0)}</span><span class="metric-chip">${cpc.toFixed(2)} CPC</span><span class="metric-chip">${Number(item.responses || 0)} responses</span></div><small>${escapeHtml(item.notes || 'No optimization note yet')}</small>`;
      priorityList.appendChild(card);
    });
  }
  renderKanbanBoard('ads-kanban', ['Draft', 'Active', 'Learning', 'Paused', 'Completed'].map((status) => ({
    title: status,
    subtitle: `${state.ads.filter((item) => (item.status || 'Draft') === status).length} campaign(s)`,
    items: state.ads
      .filter((item) => (item.status || 'Draft') === status)
      .map((item) => `<strong>${escapeHtml(item.title || 'Untitled')}</strong><small>${escapeHtml(item.platform || '')} • ${escapeHtml(item.owner || 'No owner')}</small><div class="metric-row"><span class="metric-chip">${Number(item.clicks || 0)} clicks</span><span class="metric-chip">${Number(item.responses || 0)} responses</span></div>`)
  })));
  state.ads.forEach(a => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHtml(a.title || '')}<div class="asset-meta">${escapeHtml(a.objective || '')}</div></td><td>${escapeHtml(a.platform || '')}</td><td>${escapeHtml(a.status || 'Draft')}</td><td>${formatCurrency(a.spend || 0)}</td><td>${Number(a.impressions || 0).toLocaleString()}</td><td>${Number(a.clicks || 0).toLocaleString()}</td><td>${Number(a.responses || 0).toLocaleString()}</td><td>${Number(a.conversions || 0).toLocaleString()}</td><td>${formatCurrency(a.revenue || 0)}</td>`;
    const td = document.createElement('td');
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('ad-title').value = a.title || '';
      document.getElementById('ad-platform').value = a.platform || '';
      document.getElementById('ad-objective').value = a.objective || '';
      document.getElementById('ad-audience').value = a.audience || '';
      document.getElementById('ad-format').value = a.creative_format || 'Static';
      document.getElementById('ad-status').value = a.status || 'Draft';
      document.getElementById('ad-owner').value = a.owner || '';
      document.getElementById('ad-launch-date').value = a.launch_date || '';
      document.getElementById('ad-end-date').value = a.end_date || '';
      document.getElementById('ad-spend').value = a.spend ?? 0;
      document.getElementById('ad-impressions').value = a.impressions ?? 0;
      document.getElementById('ad-clicks').value = a.clicks ?? 0;
      document.getElementById('ad-responses').value = a.responses ?? 0;
      document.getElementById('ad-conversions').value = a.conversions ?? 0;
      document.getElementById('ad-revenue').value = a.revenue ?? 0;
      document.getElementById('ad-notes').value = a.notes || '';
      setInlineEditor('advertising-form', 'advertising-edit-id', 'advertising-submit', a.id, 'Update Ad');
      document.getElementById('advertising-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('advertising', a.id); await fetchAllData(); };
    td.append(edit, del);
    tr.appendChild(td);
    tbody.appendChild(tr);
  });
}

async function submitProject(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('proj-name').value,
    owner: document.getElementById('proj-owner').value,
    client_name: document.getElementById('proj-client-name')?.value || '',
    department: document.getElementById('proj-department')?.value || '',
    status: document.getElementById('proj-status').value,
    priority: document.getElementById('proj-priority')?.value || 'Normal',
    start_date: document.getElementById('proj-start-date')?.value || '',
    due_date: document.getElementById('proj-due-date')?.value || '',
    progress: Number(document.getElementById('proj-progress')?.value || 0),
    budget: Number(document.getElementById('proj-budget')?.value || 0),
    health: document.getElementById('proj-health')?.value || 'On Track',
    milestone: document.getElementById('proj-milestone')?.value || '',
    next_step: document.getElementById('proj-next-step')?.value || '',
    team: document.getElementById('proj-team')?.value || '',
    notes: document.getElementById('proj-notes')?.value || ''
  };
  const editingId = document.getElementById('project-edit-id')?.value;
  if (editingId) await apiPut('projects', editingId, payload);
  else await apiPost('projects', payload);
  e.target.reset();
  resetInlineEditor('project-form', 'project-edit-id', 'project-submit');
  await fetchAllData();
}

function renderProjects() {
  const ul = document.getElementById('project-list');
  if (!ul) return;
  ul.innerHTML = '';
  const riskList = document.getElementById('project-risk-list');
  if (riskList) {
    riskList.innerHTML = '';
    const flagged = state.projects.filter((item) => ['At Risk', 'Blocked'].includes(String(item.health || item.status || '')));
    if (!flagged.length) renderEmptyState(riskList, 'No projects are currently flagged as blocked or at risk.');
    flagged.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = 'danger';
      card.innerHTML = `<strong>${escapeHtml(item.name || 'Untitled project')}</strong><small>${escapeHtml(item.owner || 'No owner')} • Due ${escapeHtml(formatDateLabel(item.due_date))}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(item.health || item.status || 'Open')}</span><span class="metric-chip">${Number(item.progress || 0)}%</span></div><small>${escapeHtml(item.next_step || item.notes || 'No next step captured')}</small>`;
      riskList.appendChild(card);
    });
  }
  renderKanbanBoard('project-status-board', ['Planning', 'In Progress', 'Review', 'Blocked', 'Completed'].map((status) => ({
    title: status,
    subtitle: `${state.projects.filter((item) => (item.status || 'Planning') === status).length} project(s)`,
    items: state.projects
      .filter((item) => (item.status || 'Planning') === status)
      .map((item) => `<strong>${escapeHtml(item.name || 'Untitled')}</strong><small>${escapeHtml(item.client_name || 'No client')} • ${escapeHtml(item.owner || 'No owner')}</small><div class="metric-row"><span class="metric-chip">${Number(item.progress || 0)}%</span><span class="metric-chip">${escapeHtml(item.health || 'On Track')}</span></div>`)
  })));
  state.projects.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(p.name || '')}</strong><br><span class="asset-meta">${escapeHtml(p.client_name || 'No client')} • ${escapeHtml(p.owner || 'No owner')} • ${escapeHtml(p.department || 'No department')}</span><br><span class="asset-meta">${escapeHtml(p.status || 'Planning')} • ${escapeHtml(p.health || 'On Track')} • ${Number(p.progress || 0)}% complete • Due ${escapeHtml(formatDateLabel(p.due_date))}</span><br>${escapeHtml(p.next_step || p.milestone || 'No next step captured')}${p.notes ? `<br><span class="asset-meta">${escapeHtml(p.notes)}</span>` : ''}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('proj-name').value = p.name || '';
      document.getElementById('proj-owner').value = p.owner || '';
      document.getElementById('proj-client-name').value = p.client_name || '';
      document.getElementById('proj-department').value = p.department || '';
      document.getElementById('proj-status').value = p.status || 'Planning';
      document.getElementById('proj-priority').value = p.priority || 'Normal';
      document.getElementById('proj-start-date').value = p.start_date || '';
      document.getElementById('proj-due-date').value = p.due_date || '';
      document.getElementById('proj-progress').value = p.progress ?? 0;
      document.getElementById('proj-budget').value = p.budget ?? 0;
      document.getElementById('proj-health').value = p.health || 'On Track';
      document.getElementById('proj-milestone').value = p.milestone || '';
      document.getElementById('proj-next-step').value = p.next_step || '';
      document.getElementById('proj-team').value = p.team || '';
      document.getElementById('proj-notes').value = p.notes || '';
      setInlineEditor('project-form', 'project-edit-id', 'project-submit', p.id, 'Update Project');
      document.getElementById('project-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('projects', p.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

async function submitEmployee(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('emp-name').value,
    role: document.getElementById('emp-role').value,
    email: document.getElementById('emp-email').value,
    phone: document.getElementById('emp-phone').value,
    department: document.getElementById('emp-department').value,
    employee_number: document.getElementById('emp-number').value,
    location: document.getElementById('emp-location').value,
    hire_date: document.getElementById('emp-hire-date').value,
    employment_status: document.getElementById('emp-status').value,
    employment_type: document.getElementById('emp-employment-type')?.value || 'Full-Time',
    manager: document.getElementById('emp-manager')?.value || '',
    skills: document.getElementById('emp-skills')?.value || '',
    workload: document.getElementById('emp-workload')?.value || 'Balanced',
    performance_status: document.getElementById('emp-performance-status')?.value || 'On Track',
    leave_balance: Number(document.getElementById('emp-leave-balance')?.value || 0),
    next_review_date: document.getElementById('emp-next-review-date')?.value || '',
    emergency_contact_name: document.getElementById('emp-emergency-name').value,
    emergency_contact_phone: document.getElementById('emp-emergency-phone').value,
    notes: document.getElementById('emp-notes').value
  };
  const editingId = document.getElementById('employee-edit-id')?.value;
  if (editingId) await apiPut('employees', editingId, payload);
  else await apiPost('employees', payload);
  e.target.reset();
  resetInlineEditor('employee-form', 'employee-edit-id', 'employee-submit');
  await fetchAllData();
}

function renderEmployees() {
  const ul = document.getElementById('employee-list');
  if (!ul) return;
  ul.innerHTML = '';
  const alerts = document.getElementById('employee-alert-list');
  if (alerts) {
    alerts.innerHTML = '';
    const items = state.employees.filter((emp) =>
      (emp.workload || '') === 'Overloaded'
      || (emp.performance_status || '') === 'Needs Support'
      || !String(emp.next_review_date || '').trim()
    );
    if (!items.length) renderEmptyState(alerts, 'No urgent people alerts right now.');
    items.slice(0, 6).forEach((emp) => {
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = (emp.performance_status || '') === 'Needs Support' ? 'danger' : 'warn';
      card.innerHTML = `<strong>${escapeHtml(emp.name || '')}</strong><small>${escapeHtml(emp.role || '')} • ${escapeHtml(emp.department || 'No department')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(emp.workload || 'Balanced')}</span><span class="metric-chip">${escapeHtml(emp.performance_status || 'On Track')}</span><span class="metric-chip">${Number(emp.leave_balance || 0)} days leave</span></div><small>Review: ${escapeHtml(formatDateLabel(emp.next_review_date))}</small>`;
      alerts.appendChild(card);
    });
  }
  state.employees.forEach(emp => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(emp.name || '')}</strong> • ${escapeHtml(emp.role || '')}<br><span class="asset-meta">${escapeHtml(emp.department || 'No department')} • ${escapeHtml(emp.employment_status || 'Status not set')} • ${escapeHtml(emp.location || 'Location not set')}</span><br>${escapeHtml(emp.email || 'No email')} • ${escapeHtml(emp.phone || 'No phone')}<br><span class="asset-meta">Employee #: ${escapeHtml(emp.employee_number || 'N/A')} • Hire date: ${escapeHtml(formatDateLabel(emp.hire_date))} • Manager: ${escapeHtml(emp.manager || 'Not set')}</span><br><span class="asset-meta">${escapeHtml(emp.employment_type || 'Full-Time')} • ${escapeHtml(emp.workload || 'Balanced')} • ${escapeHtml(emp.performance_status || 'On Track')} • Review ${escapeHtml(formatDateLabel(emp.next_review_date))}</span><br><span class="asset-meta">Emergency: ${escapeHtml(emp.emergency_contact_name || 'N/A')} ${emp.emergency_contact_phone ? `• ${escapeHtml(emp.emergency_contact_phone)}` : ''}</span>${emp.skills ? `<br><span class="asset-meta">Skills: ${escapeHtml(emp.skills)}</span>` : ''}${emp.notes ? `<br>${escapeHtml(emp.notes)}` : ''}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('emp-name').value = emp.name || '';
      document.getElementById('emp-role').value = emp.role || '';
      document.getElementById('emp-email').value = emp.email || '';
      document.getElementById('emp-phone').value = emp.phone || '';
      document.getElementById('emp-department').value = emp.department || '';
      document.getElementById('emp-number').value = emp.employee_number || '';
      document.getElementById('emp-employment-type').value = emp.employment_type || 'Full-Time';
      document.getElementById('emp-manager').value = emp.manager || '';
      document.getElementById('emp-location').value = emp.location || '';
      document.getElementById('emp-hire-date').value = emp.hire_date || '';
      document.getElementById('emp-status').value = emp.employment_status || 'Active';
      document.getElementById('emp-workload').value = emp.workload || 'Balanced';
      document.getElementById('emp-performance-status').value = emp.performance_status || 'On Track';
      document.getElementById('emp-leave-balance').value = emp.leave_balance ?? 0;
      document.getElementById('emp-next-review-date').value = emp.next_review_date || '';
      document.getElementById('emp-emergency-name').value = emp.emergency_contact_name || '';
      document.getElementById('emp-emergency-phone').value = emp.emergency_contact_phone || '';
      document.getElementById('emp-skills').value = emp.skills || '';
      document.getElementById('emp-notes').value = emp.notes || '';
      setInlineEditor('employee-form', 'employee-edit-id', 'employee-submit', emp.id, 'Update Employee');
      document.getElementById('employee-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('employees', emp.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

async function submitSocialMedia(e) {
  e.preventDefault();
  const payload = {
    platform: document.getElementById('sm-platform').value,
    account_name: document.getElementById('sm-account-name')?.value || '',
    handle: document.getElementById('sm-handle')?.value || '',
    campaign: document.getElementById('sm-campaign').value,
    content_pillar: document.getElementById('sm-pillar')?.value || 'Brand',
    login_status: document.getElementById('sm-login-status')?.value || 'Needs Login',
    approval_status: document.getElementById('sm-approval-status')?.value || 'Ready',
    assigned_to: document.getElementById('sm-assigned-to')?.value || '',
    followers: Number(document.getElementById('sm-followers')?.value || 0),
    impressions: Number(document.getElementById('sm-impressions').value),
    ad_posts: Number(document.getElementById('sm-ad-posts')?.value || 0),
    clicks: Number(document.getElementById('sm-clicks')?.value || 0),
    responses: Number(document.getElementById('sm-responses')?.value || 0),
    pending_replies: Number(document.getElementById('sm-pending-replies')?.value || 0),
    engagement_rate: Number(document.getElementById('sm-engagement-rate')?.value || 0),
    next_post_date: document.getElementById('sm-next-post-date')?.value || '',
    profile_url: normalizeExternalUrl(document.getElementById('sm-profile-url')?.value || '') || getDerivedSocialProfileUrl(document.getElementById('sm-platform').value, document.getElementById('sm-handle')?.value || ''),
    post_url: normalizeExternalUrl(document.getElementById('sm-post-url')?.value || ''),
    notes: document.getElementById('sm-notes')?.value || '',
    auto_import_enabled: document.getElementById('sm-auto-import')?.checked ? 1 : 0,
    import_provider: document.getElementById('sm-import-provider')?.value || '',
    external_account_id: document.getElementById('sm-external-account-id')?.value || '',
    external_post_id: document.getElementById('sm-external-post-id')?.value || ''
  };
  const editingId = document.getElementById('socialmedia-edit-id')?.value;
  if (editingId) await apiPut('socialmedia', editingId, payload);
  else await apiPost('socialmedia', payload);
  e.target.reset();
  resetInlineEditor('socialmedia-form', 'socialmedia-edit-id', 'socialmedia-submit');
  await fetchAllData();
}

async function importSocialMediaRecord(id) {
  const res = await fetch(apiUrl(`/socialmedia/${id}/import`), {
    method: 'POST',
    headers: await prepareHeaders(false)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Social import failed');
  }
  await fetchAllData();
}

async function importSocialMediaLiveMetrics(id) {
  const res = await fetch(apiUrl(`/socialmedia/${id}/import-live`), {
    method: 'POST',
    headers: await prepareHeaders(false)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Official live social import failed');
  }
  await fetchAllData();
}

function renderSocialMedia() {
  const tbody = document.getElementById('socialmedia-list');
  if (!tbody) return;
  tbody.innerHTML = '';
  const followers = state.socialmedia.reduce((sum, item) => sum + Number(item.followers || 0), 0);
  const impressions = state.socialmedia.reduce((sum, item) => sum + Number(item.impressions || 0), 0);
  const responses = state.socialmedia.reduce((sum, item) => sum + Number(item.responses || 0), 0);
  const clicks = state.socialmedia.reduce((sum, item) => sum + Number(item.clicks || 0), 0);
  const followersNode = document.getElementById('social-total-followers');
  if (followersNode) followersNode.textContent = followers.toLocaleString();
  const impressionsNode = document.getElementById('social-total-impressions');
  if (impressionsNode) impressionsNode.textContent = impressions.toLocaleString();
  const responsesNode = document.getElementById('social-total-responses');
  if (responsesNode) responsesNode.textContent = responses.toLocaleString();
  const clicksNode = document.getElementById('social-total-clicks');
  if (clicksNode) clicksNode.textContent = clicks.toLocaleString();
  const importStatusNode = document.getElementById('social-import-status');
  if (importStatusNode) {
    const importedCount = state.socialmedia.filter((item) => String(item.import_status || '').toLowerCase() === 'imported').length;
    importStatusNode.textContent = importedCount
      ? `${importedCount} linked account(s) imported from saved links. Public metadata refreshes automatically when status is Connected, and official API metrics can be pulled from the Import button when credentials are configured.`
      : 'Public page metadata can auto-import from linked profile or post URLs when status is Connected. Official API metrics require provider credentials plus external account IDs.';
  }
  const attentionList = document.getElementById('social-needs-attention');
  if (attentionList) {
    attentionList.innerHTML = '';
    const items = state.socialmedia.filter((item) => Number(item.pending_replies || 0) > 0 || (item.login_status || '').includes('Needs') || (item.approval_status || '') !== 'Ready');
    if (!items.length) renderEmptyState(attentionList, 'No urgent social follow-ups right now.');
    items.slice(0, 6).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = Number(item.pending_replies || 0) > 0 ? 'danger' : 'warn';
      const profileUrl = item.profile_url || getDerivedSocialProfileUrl(item.platform, item.handle);
      const postUrl = normalizeExternalUrl(item.post_url);
      card.innerHTML = `<strong>${escapeHtml(item.platform || '')} • ${escapeHtml(item.account_name || '')}</strong><small>${escapeHtml(item.handle || 'No handle')} • ${escapeHtml(item.assigned_to || 'No owner')}</small><div class="metric-row"><span class="metric-chip">${Number(item.pending_replies || 0)} pending replies</span><span class="metric-chip">${escapeHtml(item.approval_status || 'Ready')}</span></div><small>${escapeHtml(item.notes || item.campaign || 'No note')}</small><div class="metric-row">${profileUrl ? `<a class="asset-link" href="${escapeHtml(normalizeExternalUrl(profileUrl))}" target="_blank" rel="noopener noreferrer">Open profile</a>` : '<span class="asset-meta">Profile missing</span>'}${postUrl ? ` <a class="asset-link" href="${escapeHtml(postUrl)}" target="_blank" rel="noopener noreferrer">Open post</a>` : ''}</div>`;
      attentionList.appendChild(card);
    });
  }
  renderKanbanBoard('social-platform-board', ['Connected', 'Needs Login', 'Expired Session'].map((status) => ({
    title: status,
    subtitle: `${state.socialmedia.filter((item) => (item.login_status || 'Needs Login') === status).length} account(s)`,
    items: state.socialmedia
      .filter((item) => (item.login_status || 'Needs Login') === status)
      .map((item) => `<strong>${escapeHtml(item.platform || '')} • ${escapeHtml(item.account_name || '')}</strong><small>${escapeHtml(item.campaign || '')}</small><div class="metric-row"><span class="metric-chip">${Number(item.followers || 0).toLocaleString()} followers</span><span class="metric-chip">${Number(item.pending_replies || 0)} replies pending</span></div>`)
  })));

  state.socialmedia.forEach(item => {
    const tr = document.createElement('tr');
    const profileUrl = item.profile_url || getDerivedSocialProfileUrl(item.platform, item.handle);
    const postUrl = normalizeExternalUrl(item.post_url);
    tr.innerHTML = `<td>${escapeHtml(item.platform || '')}<div class="asset-meta">${escapeHtml(item.handle || '')}</div></td><td>${escapeHtml(item.account_name || '')}<div class="asset-meta">${escapeHtml(item.import_status || '')}${item.last_imported_at ? ` • ${escapeHtml(new Date(item.last_imported_at).toLocaleString())}` : ''}</div><div class="asset-meta">${escapeHtml(item.live_sync_status || '')}${item.last_live_sync_at ? ` • ${escapeHtml(new Date(item.last_live_sync_at).toLocaleString())}` : ''}</div></td><td>${escapeHtml(item.login_status || 'Needs Login')}</td><td>${Number(item.followers || 0).toLocaleString()}</td><td>${escapeHtml(item.campaign || '')}</td><td>${escapeHtml(item.approval_status || 'Ready')}</td><td>${Number(item.pending_replies || 0).toLocaleString()}</td><td>${Number(item.clicks || 0).toLocaleString()}</td><td>${Number(item.responses || 0).toLocaleString()}</td><td><div class="table-link-stack">${buildExternalActionLink(profileUrl, 'Profile')}${buildExternalActionLink(postUrl, 'Post')}</div><div class="asset-meta">${escapeHtml(item.import_summary || '')}</div><div class="asset-meta">${escapeHtml(item.live_sync_summary || '')}</div></td>`;
    const td = document.createElement('td');
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('sm-platform').value = item.platform || 'Facebook';
      document.getElementById('sm-account-name').value = item.account_name || '';
      document.getElementById('sm-handle').value = item.handle || '';
      document.getElementById('sm-campaign').value = item.campaign || '';
      document.getElementById('sm-pillar').value = item.content_pillar || 'Brand';
      document.getElementById('sm-login-status').value = item.login_status || 'Needs Login';
      document.getElementById('sm-approval-status').value = item.approval_status || 'Ready';
      document.getElementById('sm-assigned-to').value = item.assigned_to || '';
      document.getElementById('sm-followers').value = item.followers ?? 0;
      document.getElementById('sm-impressions').value = item.impressions ?? 0;
      document.getElementById('sm-ad-posts').value = item.ad_posts ?? 0;
      document.getElementById('sm-clicks').value = item.clicks ?? 0;
      document.getElementById('sm-responses').value = item.responses ?? 0;
      document.getElementById('sm-pending-replies').value = item.pending_replies ?? 0;
      document.getElementById('sm-engagement-rate').value = item.engagement_rate ?? 0;
      document.getElementById('sm-next-post-date').value = item.next_post_date || '';
      document.getElementById('sm-profile-url').value = item.profile_url || getDerivedSocialProfileUrl(item.platform, item.handle);
      document.getElementById('sm-post-url').value = item.post_url || '';
      document.getElementById('sm-auto-import').checked = parseBoolean(item.auto_import_enabled, true);
      document.getElementById('sm-import-provider').value = item.import_provider || '';
      document.getElementById('sm-external-account-id').value = item.external_account_id || '';
      document.getElementById('sm-external-post-id').value = item.external_post_id || '';
      document.getElementById('sm-notes').value = item.notes || '';
      const importStatus = document.getElementById('social-import-status');
      if (importStatus) {
        importStatus.textContent = [item.import_summary ? `${item.import_status || 'Import status'}: ${item.import_summary}` : '', item.live_sync_summary ? `${item.live_sync_status || 'Live sync'}: ${item.live_sync_summary}` : ''].filter(Boolean).join(' | ')
          || 'Public page metadata can auto-import from linked profile or post URLs when status is Connected. Official API metrics require provider credentials plus external account IDs.';
      }
      setInlineEditor('socialmedia-form', 'socialmedia-edit-id', 'socialmedia-submit', item.id, 'Update Account');
      document.getElementById('socialmedia-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const sync = document.createElement('button');
    sync.className = 'btn';
    sync.innerText = 'Import';
    markMutationAction(sync);
    sync.onclick = async () => { await importSocialMediaRecord(item.id); };
    const liveSync = document.createElement('button');
    liveSync.className = 'btn';
    liveSync.innerText = 'Live Sync';
    markMutationAction(liveSync);
    liveSync.onclick = async () => { await importSocialMediaLiveMetrics(item.id); };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('socialmedia', item.id); await fetchAllData(); };
    td.append(edit, sync, liveSync, del);
    tr.appendChild(td);
    tbody.appendChild(tr);
  });
}

function renderFinanceOverview() {
  renderCompany();
  const company = getCompanyRecord();
  const totalQuotes = state.quotes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalInvoices = state.invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalPayroll = state.payrollRuns.reduce((sum, item) => sum + Number(item.net_salary || 0), 0);
  const totalDebitOrders = state.debitOrders.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const activeDebitOrders = state.debitOrders.filter((item) => String(item.status || '').toLowerCase() === 'active').length;

  setText('finance-company-name', company.name || 'Company profile not loaded');
  setText('finance-company-tagline', company.tagline || 'Add your brand profile and banking details to complete this workspace.');
  setText('finance-company-contact', [company.contact_name || 'No contact', company.contact_title || '', company.phone || ''].filter(Boolean).join(' • '));
  setText('finance-company-bank', [company.bank_name || 'Bank not set', company.bank_account_name || '', company.bank_account_number ? `Acct ${maskAccountNumber(company.bank_account_number)}` : ''].filter(Boolean).join(' • '));
  setText('finance-company-debit', [company.debit_order_reference || 'No debit order reference', company.debit_order_day ? `Collections on day ${company.debit_order_day}` : ''].filter(Boolean).join(' • '));

  const logoNode = document.getElementById('finance-company-logo');
  if (logoNode) {
    logoNode.src = getCompanyLogoSrc();
    logoNode.alt = company.name ? `${company.name} logo` : 'Company logo';
  }

  setText('finance-metric-quotes', formatCurrency(totalQuotes));
  setText('finance-metric-invoices', formatCurrency(totalInvoices));
  setText('finance-metric-payroll', formatCurrency(totalPayroll));
  setText('finance-metric-net', formatCurrency(totalInvoices - totalPayroll));
  setText('finance-metric-debit-orders', `${activeDebitOrders} active / ${formatCurrency(totalDebitOrders)}`);

  const payrollCountNode = document.getElementById('finance-payroll-count');
  if (payrollCountNode) payrollCountNode.textContent = `${state.payrollRuns.length} payout record(s)`;
  const debitCountNode = document.getElementById('finance-debit-order-count');
  if (debitCountNode) debitCountNode.textContent = `${state.debitOrders.length} debit order mandate(s)`;
}

async function submitPayrollRun(e) {
  e.preventDefault();
  const grossSalary = Number(document.getElementById('payroll-gross-salary').value || 0);
  const deductions = Number(document.getElementById('payroll-deductions').value || 0);
  const payload = {
    employee_name: document.getElementById('payroll-employee-name').value,
    employee_role: document.getElementById('payroll-employee-role').value,
    department: document.getElementById('payroll-department').value,
    pay_period: document.getElementById('payroll-period').value,
    payout_date: document.getElementById('payroll-date').value,
    gross_salary: grossSalary,
    deductions,
    net_salary: Number((grossSalary - deductions).toFixed(2)),
    payment_method: document.getElementById('payroll-method').value,
    payment_status: document.getElementById('payroll-status').value,
    notes: document.getElementById('payroll-notes').value
  };
  const editingId = document.getElementById('payroll-edit-id')?.value;
  if (editingId) await apiPut('payroll_runs', editingId, payload);
  else await apiPost('payroll_runs', payload);
  e.target.reset();
  resetInlineEditor('payroll-form', 'payroll-edit-id', 'payroll-submit');
  await fetchAllData();
}

function renderPayrollRuns() {
  const ul = document.getElementById('payroll-list');
  if (!ul) return;
  ul.innerHTML = '';
  if (!state.payrollRuns.length) {
    renderEmptyState(ul, 'No payroll payouts captured yet.');
    return;
  }
  state.payrollRuns.forEach((payroll) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(payroll.employee_name || 'Unnamed employee')}</strong> • ${escapeHtml(payroll.pay_period || 'No period')}<br><span class="asset-meta">${escapeHtml(payroll.employee_role || 'No role')} • ${escapeHtml(payroll.department || 'No department')} • ${escapeHtml(formatDateLabel(payroll.payout_date))}</span><br><span class="asset-meta">Gross: ${escapeHtml(formatCurrency(payroll.gross_salary || 0))} • Deductions: ${escapeHtml(formatCurrency(payroll.deductions || 0))} • Net: ${escapeHtml(formatCurrency(payroll.net_salary || 0))}</span><br><span class="asset-meta">${escapeHtml(payroll.payment_method || 'Transfer')} • ${escapeHtml(payroll.payment_status || 'Scheduled')}</span>${payroll.notes ? `<br><span class="subtext">${escapeHtml(payroll.notes)}</span>` : ''}`;
    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.innerText = 'Edit';
    markMutationAction(editBtn);
    editBtn.onclick = () => {
      document.getElementById('payroll-employee-name').value = payroll.employee_name || '';
      document.getElementById('payroll-employee-role').value = payroll.employee_role || '';
      document.getElementById('payroll-department').value = payroll.department || '';
      document.getElementById('payroll-period').value = payroll.pay_period || '';
      document.getElementById('payroll-date').value = payroll.payout_date || '';
      document.getElementById('payroll-gross-salary').value = payroll.gross_salary ?? 0;
      document.getElementById('payroll-deductions').value = payroll.deductions ?? 0;
      document.getElementById('payroll-method').value = payroll.payment_method || 'Bank Transfer';
      document.getElementById('payroll-status').value = payroll.payment_status || 'Scheduled';
      document.getElementById('payroll-notes').value = payroll.notes || '';
      setInlineEditor('payroll-form', 'payroll-edit-id', 'payroll-submit', payroll.id, 'Update Payroll');
      document.getElementById('payroll-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const delBtn = document.createElement('button');
    delBtn.className = 'btn';
    delBtn.innerText = 'Delete';
    markMutationAction(delBtn);
    delBtn.onclick = async () => { await apiDelete('payroll_runs', payroll.id); await fetchAllData(); };
    li.append(' ', editBtn, ' ', delBtn);
    ul.appendChild(li);
  });
}

async function submitDebitOrder(e) {
  e.preventDefault();
  const payload = {
    customer_name: document.getElementById('debit-customer-name').value,
    bank_name: document.getElementById('debit-bank-name').value,
    account_holder: document.getElementById('debit-account-holder').value,
    account_number: document.getElementById('debit-account-number').value,
    branch_code: document.getElementById('debit-branch-code').value,
    account_type: document.getElementById('debit-account-type').value,
    debit_day: document.getElementById('debit-day').value,
    amount: Number(document.getElementById('debit-amount').value || 0),
    reference: document.getElementById('debit-reference').value,
    status: document.getElementById('debit-status').value,
    notes: document.getElementById('debit-notes').value
  };
  const editingId = document.getElementById('debit-order-edit-id')?.value;
  if (editingId) await apiPut('debit_orders', editingId, payload);
  else await apiPost('debit_orders', payload);
  e.target.reset();
  resetInlineEditor('debit-order-form', 'debit-order-edit-id', 'debit-order-submit');
  await fetchAllData();
}

function renderDebitOrders() {
  const ul = document.getElementById('debit-order-list');
  if (!ul) return;
  ul.innerHTML = '';
  if (!state.debitOrders.length) {
    renderEmptyState(ul, 'No debit order mandates captured yet.');
    return;
  }
  state.debitOrders.forEach((debitOrder) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(debitOrder.customer_name || 'Unnamed customer')}</strong> • ${escapeHtml(formatCurrency(debitOrder.amount || 0))}<br><span class="asset-meta">${escapeHtml(debitOrder.bank_name || 'No bank')} • ${escapeHtml(maskAccountNumber(debitOrder.account_number || ''))} • ${escapeHtml(debitOrder.account_type || 'Account type not set')}</span><br><span class="asset-meta">Debit day ${escapeHtml(debitOrder.debit_day || 'Not set')} • ${escapeHtml(debitOrder.reference || 'No reference')} • ${escapeHtml(debitOrder.status || 'Pending Approval')}</span>${debitOrder.notes ? `<br><span class="subtext">${escapeHtml(debitOrder.notes)}</span>` : ''}`;
    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.innerText = 'Edit';
    markMutationAction(editBtn);
    editBtn.onclick = () => {
      document.getElementById('debit-customer-name').value = debitOrder.customer_name || '';
      document.getElementById('debit-bank-name').value = debitOrder.bank_name || '';
      document.getElementById('debit-account-holder').value = debitOrder.account_holder || '';
      document.getElementById('debit-account-number').value = debitOrder.account_number || '';
      document.getElementById('debit-branch-code').value = debitOrder.branch_code || '';
      document.getElementById('debit-account-type').value = debitOrder.account_type || 'Cheque';
      document.getElementById('debit-day').value = debitOrder.debit_day || '';
      document.getElementById('debit-amount').value = debitOrder.amount ?? 0;
      document.getElementById('debit-reference').value = debitOrder.reference || '';
      document.getElementById('debit-status').value = debitOrder.status || 'Pending Approval';
      document.getElementById('debit-notes').value = debitOrder.notes || '';
      setInlineEditor('debit-order-form', 'debit-order-edit-id', 'debit-order-submit', debitOrder.id, 'Update Debit Order');
      document.getElementById('debit-order-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const delBtn = document.createElement('button');
    delBtn.className = 'btn';
    delBtn.innerText = 'Delete';
    markMutationAction(delBtn);
    delBtn.onclick = async () => { await apiDelete('debit_orders', debitOrder.id); await fetchAllData(); };
    li.append(' ', editBtn, ' ', delBtn);
    ul.appendChild(li);
  });
}

function renderFinanceGrowth() {
  const invoices = [...state.invoices].reverse();
  const payrollRuns = [...state.payrollRuns].reverse();
  const company = getCompanyRecord();
  const revenueLabels = invoices.slice(-6).map((invoice, index) => invoice.client || `Invoice ${index + 1}`);
  const revenueValues = invoices.slice(-6).map((invoice) => Number(invoice.amount || 0));
  const payrollLabels = payrollRuns.slice(-6).map((item, index) => item.employee_name || `Payroll ${index + 1}`);
  const payrollValues = payrollRuns.slice(-6).map((item) => Number(item.net_salary || 0));
  drawBarChartFallback(document.getElementById('finance-revenue-chart'), revenueLabels, revenueValues);
  drawLineChartFallback(document.getElementById('finance-payroll-chart'), payrollLabels, payrollValues);

  const growthNarrative = document.getElementById('finance-growth-story');
  if (growthNarrative) {
    const totalRevenue = state.invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalPipeline = state.quotes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalPayroll = state.payrollRuns.reduce((sum, item) => sum + Number(item.net_salary || 0), 0);
    const activeDebitOrders = state.debitOrders.filter((item) => String(item.status || '').toLowerCase() === 'active').length;
    growthNarrative.innerHTML = `<strong>${escapeHtml(company.name || 'Your company')}</strong> is currently carrying ${escapeHtml(formatCurrency(totalRevenue))} in invoiced revenue, ${escapeHtml(formatCurrency(totalPipeline))} in quote pipeline, and ${escapeHtml(formatCurrency(totalPayroll))} in recorded salary payouts. ${activeDebitOrders ? `${escapeHtml(String(activeDebitOrders))} active debit order mandate(s) are linked to the finance profile.` : 'No active debit order mandates are recorded yet.'}`;
  }
}

async function submitQuote(e) {
  e.preventDefault();
  const payload = {
    client: document.getElementById('quote-client').value,
    amount: Number(document.getElementById('quote-amount').value),
    document_number: document.getElementById('quote-number').value,
    issue_date: document.getElementById('quote-date').value,
    valid_until: document.getElementById('quote-valid-until').value,
    contact_person: document.getElementById('quote-contact-person').value,
    contact_phone: document.getElementById('quote-contact-phone').value,
    contact_email: document.getElementById('quote-contact-email').value,
    client_address: document.getElementById('quote-client-address').value,
    description: document.getElementById('quote-description').value,
    status: document.getElementById('quote-status').value,
    notes: document.getElementById('quote-notes').value
  };
  const editingId = document.getElementById('quote-edit-id')?.value;
  if (editingId) await apiPut('quotes', editingId, payload);
  else await apiPost('quotes', payload);
  e.target.reset();
  resetInlineEditor('quote-form', 'quote-edit-id', 'quote-submit');
  await fetchAllData();
}

function renderQuotes() {
  const ul = document.getElementById('quote-list');
  if (!ul) return;
  ul.innerHTML = '';
  const company = getCompanyRecord();
  const logoSrc = getCompanyLogoSrc();
  if (!state.quotes.length) {
    renderEmptyState(ul, 'No quotations captured yet.');
    return;
  }
  state.quotes.forEach(q => {
    const li = document.createElement('li');
    li.classList.add('finance-record');
    li.innerHTML = `<div class="finance-record-header"><img class="finance-record-logo" src="${escapeHtml(logoSrc)}" alt="Company logo" /><div><strong>${escapeHtml(company.name || 'Company profile')}</strong><div class="asset-meta">${escapeHtml(company.phone || 'Phone not set')} • ${escapeHtml(company.email || 'Email not set')}</div></div></div><strong>${escapeHtml(q.document_number || `QT-${String(q.id).padStart(4, '0')}`)}</strong> • ${escapeHtml(q.client || 'Client not set')}<br><span class="asset-meta">${escapeHtml(q.contact_person || 'No contact')} • ${escapeHtml(q.contact_email || 'No email')} • ${escapeHtml(q.contact_phone || 'No phone')}</span><br><span class="asset-meta">Issued: ${escapeHtml(q.issue_date || 'N/A')} • Valid until: ${escapeHtml(q.valid_until || 'N/A')} • Status: ${escapeHtml(q.status || 'Draft')}</span><br>${escapeHtml(q.description || 'No description')}<br><strong>${escapeHtml(formatCurrency(q.amount || 0))}</strong>${q.notes ? `<br><span class="subtext">${escapeHtml(q.notes)}</span>` : ''}`;
    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.innerText = 'Edit';
    markMutationAction(editBtn);
    editBtn.onclick = async () => {
      document.getElementById('quote-client').value = q.client || '';
      document.getElementById('quote-amount').value = q.amount ?? 0;
      document.getElementById('quote-number').value = q.document_number || '';
      document.getElementById('quote-date').value = q.issue_date || '';
      document.getElementById('quote-valid-until').value = q.valid_until || '';
      document.getElementById('quote-contact-person').value = q.contact_person || '';
      document.getElementById('quote-contact-phone').value = q.contact_phone || '';
      document.getElementById('quote-contact-email').value = q.contact_email || '';
      document.getElementById('quote-client-address').value = q.client_address || '';
      document.getElementById('quote-description').value = q.description || '';
      document.getElementById('quote-status').value = q.status || 'Draft';
      document.getElementById('quote-notes').value = q.notes || '';
      setInlineEditor('quote-form', 'quote-edit-id', 'quote-submit', q.id, 'Update Quote');
      document.getElementById('quote-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'btn';
    downloadBtn.innerText = 'Download PDF';
    downloadBtn.onclick = () => downloadProtectedResource(`/quotes/${q.id}/download`, `quote-${q.id}.pdf`);
    const uploadBtn = document.createElement('button');
    uploadBtn.className = 'btn';
    uploadBtn.innerText = 'Upload File';
    markMutationAction(uploadBtn);
    uploadBtn.onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.onchange = async (e) => {
        try {
          await uploadEntityFile('quotes', q.id, e.target.files[0]);
          alert('File uploaded');
          await fetchAllData();
        } catch (error) {
          alert(error.message || 'Upload failed');
        }
      };
      input.click();
    };
    const fileBtn = q.file_path ? document.createElement('button') : null;
    if (fileBtn) {
      fileBtn.className = 'btn';
      fileBtn.innerText = 'Download File';
      fileBtn.onclick = () => downloadProtectedResource(`/quotes/${q.id}/file`, `quote-file-${q.id}`);
    }
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('quotes', q.id); await fetchAllData(); };
    li.append(' ', editBtn, ' ', downloadBtn, ' ', uploadBtn);
    if (fileBtn) li.append(' ', fileBtn);
    li.append(' ', del);
    ul.appendChild(li);
  });
}

async function submitInvoice(e) {
  e.preventDefault();
  const payload = {
    client: document.getElementById('invoice-client').value,
    amount: Number(document.getElementById('invoice-amount').value),
    document_number: document.getElementById('invoice-number').value,
    issue_date: document.getElementById('invoice-date').value,
    due_date: document.getElementById('invoice-due-date').value,
    contact_person: document.getElementById('invoice-contact-person').value,
    contact_phone: document.getElementById('invoice-contact-phone').value,
    contact_email: document.getElementById('invoice-contact-email').value,
    client_address: document.getElementById('invoice-client-address').value,
    description: document.getElementById('invoice-description').value,
    status: document.getElementById('invoice-status').value,
    notes: document.getElementById('invoice-notes').value
  };
  const editingId = document.getElementById('invoice-edit-id')?.value;
  if (editingId) await apiPut('invoices', editingId, payload);
  else await apiPost('invoices', payload);
  e.target.reset();
  resetInlineEditor('invoice-form', 'invoice-edit-id', 'invoice-submit');
  await fetchAllData();
}

function renderInvoices() {
  const ul = document.getElementById('invoice-list');
  if (!ul) return;
  ul.innerHTML = '';
  const company = getCompanyRecord();
  const logoSrc = getCompanyLogoSrc();
  if (!state.invoices.length) {
    renderEmptyState(ul, 'No invoices captured yet.');
    return;
  }
  state.invoices.forEach(inv => {
    const li = document.createElement('li');
    li.classList.add('finance-record');
    li.innerHTML = `<div class="finance-record-header"><img class="finance-record-logo" src="${escapeHtml(logoSrc)}" alt="Company logo" /><div><strong>${escapeHtml(company.name || 'Company profile')}</strong><div class="asset-meta">${escapeHtml(company.bank_name || 'Bank not set')} • ${escapeHtml(company.bank_account_number ? maskAccountNumber(company.bank_account_number) : 'Account not set')}</div></div></div><strong>${escapeHtml(inv.document_number || `INV-${String(inv.id).padStart(4, '0')}`)}</strong> • ${escapeHtml(inv.client || 'Client not set')}<br><span class="asset-meta">${escapeHtml(inv.contact_person || 'No contact')} • ${escapeHtml(inv.contact_email || 'No email')} • ${escapeHtml(inv.contact_phone || 'No phone')}</span><br><span class="asset-meta">Issued: ${escapeHtml(inv.issue_date || 'N/A')} • Due: ${escapeHtml(inv.due_date || 'N/A')} • Status: ${escapeHtml(inv.status || 'Unpaid')}</span><br>${escapeHtml(inv.description || 'No description')}<br><strong>${escapeHtml(formatCurrency(inv.amount || 0))}</strong>${inv.notes ? `<br><span class="subtext">${escapeHtml(inv.notes)}</span>` : ''}`;
    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.innerText = 'Edit';
    markMutationAction(editBtn);
    editBtn.onclick = async () => {
      document.getElementById('invoice-client').value = inv.client || '';
      document.getElementById('invoice-amount').value = inv.amount ?? 0;
      document.getElementById('invoice-number').value = inv.document_number || '';
      document.getElementById('invoice-date').value = inv.issue_date || '';
      document.getElementById('invoice-due-date').value = inv.due_date || '';
      document.getElementById('invoice-contact-person').value = inv.contact_person || '';
      document.getElementById('invoice-contact-phone').value = inv.contact_phone || '';
      document.getElementById('invoice-contact-email').value = inv.contact_email || '';
      document.getElementById('invoice-client-address').value = inv.client_address || '';
      document.getElementById('invoice-description').value = inv.description || '';
      document.getElementById('invoice-status').value = inv.status || 'Unpaid';
      document.getElementById('invoice-notes').value = inv.notes || '';
      setInlineEditor('invoice-form', 'invoice-edit-id', 'invoice-submit', inv.id, 'Update Invoice');
      document.getElementById('invoice-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'btn';
    downloadBtn.innerText = 'Download PDF';
    downloadBtn.onclick = () => downloadProtectedResource(`/invoices/${inv.id}/download`, `invoice-${inv.id}.pdf`);
    const uploadBtn = document.createElement('button');
    uploadBtn.className = 'btn';
    uploadBtn.innerText = 'Upload File';
    markMutationAction(uploadBtn);
    uploadBtn.onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.onchange = async (e) => {
        try {
          await uploadEntityFile('invoices', inv.id, e.target.files[0]);
          alert('File uploaded');
          await fetchAllData();
        } catch (error) {
          alert(error.message || 'Upload failed');
        }
      };
      input.click();
    };
    const fileBtn = inv.file_path ? document.createElement('button') : null;
    if (fileBtn) {
      fileBtn.className = 'btn';
      fileBtn.innerText = 'Download File';
      fileBtn.onclick = () => downloadProtectedResource(`/invoices/${inv.id}/file`, `invoice-file-${inv.id}`);
    }
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('invoices', inv.id); await fetchAllData(); };
    li.append(' ', editBtn, ' ', downloadBtn, ' ', uploadBtn);
    if (fileBtn) li.append(' ', fileBtn);
    li.append(' ', del);
    ul.appendChild(li);
  });
}

function submitSocialFollowup(e) {
  e.preventDefault();
  const payload = {
    platform: document.getElementById('sf-platform').value,
    campaign: document.getElementById('sf-campaign').value,
    due_date: document.getElementById('sf-due').value,
    status: document.getElementById('sf-status').value,
    notes: document.getElementById('sf-notes').value
  };
  apiPost('socialfollowups', payload)
    .then(() => { e.target.reset(); fetchAllData(); })
    .catch(err => alert('Failed saving follow-up: ' + err.message));
}

function renderSocialFollowups() {
  const ul = document.getElementById('socialfollowup-list');
  if (!ul) return;
  ul.innerHTML = '';
  state.socialfollowups.forEach(item => {
    const li = document.createElement('li');
    li.innerText = `${item.platform} - ${item.campaign} | Due ${item.due_date} | ${item.status}`;
    const notes = document.createElement('div');
    notes.className = 'subtext';
    notes.innerText = item.notes || 'No notes';
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('socialfollowups', item.id); await fetchAllData(); };
    li.append(' ', del, notes);
    ul.appendChild(li);
  });
}

async function submitCompany(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('company-name').value,
    address: document.getElementById('company-address').value,
    phone: document.getElementById('company-phone').value,
    email: document.getElementById('company-email').value,
    website: document.getElementById('company-website')?.value || '',
    contact_name: document.getElementById('company-contact-name')?.value || '',
    contact_title: document.getElementById('company-contact-title')?.value || '',
    tagline: document.getElementById('company-tagline')?.value || '',
    sync_notes: document.getElementById('company-sync-notes')?.value || '',
    logo_url: document.getElementById('company-logo-url')?.value || '',
    bank_name: document.getElementById('company-bank-name')?.value || '',
    bank_account_name: document.getElementById('company-bank-account-name')?.value || '',
    bank_account_number: document.getElementById('company-bank-account-number')?.value || '',
    bank_branch_code: document.getElementById('company-bank-branch-code')?.value || '',
    bank_account_type: document.getElementById('company-bank-account-type')?.value || '',
    debit_order_reference: document.getElementById('company-debit-order-reference')?.value || '',
    debit_order_day: document.getElementById('company-debit-order-day')?.value || ''
  };
  await apiPost('company', payload);
  await fetchAllData();
}

async function submitTimelinePost(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('timeline-title')?.value?.trim() || '',
    category: document.getElementById('timeline-category')?.value || 'General',
    audience: document.getElementById('timeline-audience')?.value?.trim() || 'All employees',
    body: document.getElementById('timeline-body')?.value?.trim() || ''
  };
  const editingId = document.getElementById('timeline-edit-id')?.value;
  if (editingId) await apiPut('timeline', editingId, payload);
  else await createTimelinePost(payload);
  e.target.reset();
  const audienceInput = document.getElementById('timeline-audience');
  if (audienceInput) audienceInput.value = 'All employees';
  resetInlineEditor('timeline-form', 'timeline-edit-id', 'timeline-submit');
  await fetchAllData();
}

async function createTimelinePost(payload) {
  try {
    const res = await fetch(apiUrl('/timeline'), {
      method: 'POST',
      headers: await prepareHeaders(true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to publish timeline update');
    }
    return res.json();
  } catch (error) {
    console.error('createTimelinePost', error);
    alert(error.message);
    return null;
  }
}

async function submitTimelineComment(postId, body) {
  const trimmed = String(body || '').trim();
  if (!trimmed) return alert('Please enter a comment first.');
  try {
    const res = await fetch(apiUrl(`/timeline/${postId}/comments`), {
      method: 'POST',
      headers: await prepareHeaders(true),
      body: JSON.stringify({ body: trimmed })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to post comment');
    }
    await fetchAllData();
  } catch (error) {
    console.error('submitTimelineComment', error);
    alert(error.message);
  }
}

async function setTimelineReaction(postId, reaction) {
  try {
    const res = await fetch(apiUrl(`/timeline/${postId}/reaction`), {
      method: 'PUT',
      headers: await prepareHeaders(true),
      body: JSON.stringify({ reaction })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save reaction');
    }
    await fetchAllData();
  } catch (error) {
    console.error('setTimelineReaction', error);
    alert(error.message);
  }
}

function renderTimeline() {
  const composerCard = document.getElementById('timeline-composer-card');
  if (composerCard) composerCard.hidden = !canMutateContent();
  const feed = document.getElementById('timeline-feed');
  if (!feed) return;
  feed.innerHTML = '';
  if (!state.timeline.length) {
    renderEmptyState(feed, 'No company updates yet. Publish the first internal letter or business update to start the timeline.');
    return;
  }

  state.timeline.forEach((post) => {
    const card = document.createElement('article');
    card.className = 'timeline-post';
    const reactionEntries = [
      { key: 'like', label: 'Like' },
      { key: 'support', label: 'Support' },
      { key: 'celebrate', label: 'Celebrate' },
      { key: 'insightful', label: 'Insightful' }
    ];
    const commentsHtml = (post.comments || []).map((comment) => `
      <div class="timeline-comment">
        <strong>${escapeHtml(comment.author_name || 'Team member')}</strong>
        <span>${escapeHtml(new Date(comment.created_at).toLocaleString())}</span>
        <p>${escapeHtml(comment.body || '')}</p>
      </div>
    `).join('');
    card.innerHTML = `
      <div class="timeline-post-header">
        <div>
          <div class="metric-row">
            <span class="metric-chip">${escapeHtml(post.category || 'General')}</span>
            <span class="metric-chip">${escapeHtml(post.audience || 'All employees')}</span>
          </div>
          <h3>${escapeHtml(post.title || 'Company update')}</h3>
          <p class="timeline-post-meta">Posted by ${escapeHtml(post.author_name || 'Business')} on ${escapeHtml(new Date(post.created_at).toLocaleString())}</p>
        </div>
      </div>
      <div class="timeline-post-body">${escapeHtml(post.body || '').replace(/\n/g, '<br>')}</div>
      <div class="timeline-reactions"></div>
      <div class="timeline-comments">
        <h4>Comments</h4>
        <div class="timeline-comment-list">${commentsHtml || '<div class="data-empty">No comments yet.</div>'}</div>
        <form class="timeline-comment-form">
          <textarea rows="3" placeholder="Write a comment for the team" data-viewer-allowed="true"></textarea>
          <div class="form-actions">
            <button class="btn btn-secondary" type="submit" data-viewer-allowed="true">Post Comment</button>
          </div>
        </form>
      </div>
    `;
    const reactionWrap = card.querySelector('.timeline-reactions');
    reactionEntries.forEach((entry) => {
      const button = document.createElement('button');
      button.className = 'timeline-reaction-btn';
      button.type = 'button';
      button.dataset.viewerAllowed = 'true';
      if ((post.viewer_reaction || '') === entry.key) button.classList.add('active');
      button.innerHTML = `${entry.label} <span>${Number(post.reactions?.[entry.key] || 0)}</span>`;
      button.onclick = async () => { await setTimelineReaction(post.id, entry.key); };
      reactionWrap.appendChild(button);
    });
    const commentForm = card.querySelector('.timeline-comment-form');
    const commentInput = commentForm?.querySelector('textarea');
    if (commentForm && commentInput) {
      commentForm.onsubmit = async (event) => {
        event.preventDefault();
        await submitTimelineComment(post.id, commentInput.value);
      };
    }
    if (canMutateContent()) {
      const actions = document.createElement('div');
      actions.className = 'form-actions';
      const editBtn = document.createElement('button');
      editBtn.className = 'btn';
      editBtn.type = 'button';
      editBtn.textContent = 'Edit Update';
      markMutationAction(editBtn);
      editBtn.onclick = () => {
        document.getElementById('timeline-title').value = post.title || '';
        document.getElementById('timeline-category').value = post.category || 'General';
        document.getElementById('timeline-audience').value = post.audience || 'All employees';
        document.getElementById('timeline-body').value = post.body || '';
        setInlineEditor('timeline-form', 'timeline-edit-id', 'timeline-submit', post.id, 'Update Post');
        document.getElementById('timeline-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      const delBtn = document.createElement('button');
      delBtn.className = 'btn';
      delBtn.type = 'button';
      delBtn.textContent = 'Delete Update';
      markMutationAction(delBtn);
      delBtn.onclick = async () => {
        await apiDelete('timeline', post.id);
        await fetchAllData();
      };
      actions.append(editBtn, delBtn);
      card.appendChild(actions);
    }
    feed.appendChild(card);
  });
}

async function submitCampaign(e) {
  e.preventDefault();
  const payload = {
    type: document.getElementById('campaign-type').value,
    template_name: document.getElementById('campaign-template-name')?.value || '',
    channel_account: document.getElementById('campaign-channel-account')?.value || '',
    audience: document.getElementById('campaign-audience')?.value || '',
    status: document.getElementById('campaign-status')?.value || 'draft',
    journey_stage: document.getElementById('campaign-journey-stage')?.value || 'Lead Capture',
    scheduled_for: document.getElementById('campaign-scheduled-for')?.value || '',
    ab_test_variant: document.getElementById('campaign-ab-variant')?.value || '',
    unsubscribe_group: document.getElementById('campaign-unsubscribe-group')?.value || '',
    subject: document.getElementById('campaign-subject').value,
    preview_text: document.getElementById('campaign-preview-text')?.value || '',
    cta: document.getElementById('campaign-cta')?.value || '',
    message: document.getElementById('campaign-message').value,
    recipients: document.getElementById('campaign-recipients').value,
    delivery_count: Number(document.getElementById('campaign-delivery-count')?.value || 0),
    open_rate: Number(document.getElementById('campaign-open-rate')?.value || 0),
    click_rate: Number(document.getElementById('campaign-click-rate')?.value || 0),
    replies: Number(document.getElementById('campaign-replies')?.value || 0),
    conversions: Number(document.getElementById('campaign-conversions')?.value || 0),
    notes: document.getElementById('campaign-notes')?.value || ''
  };
  const editingId = document.getElementById('campaign-edit-id')?.value;
  if (editingId) await apiPut('campaigns', editingId, payload);
  else await apiPost('campaigns', payload);
  e.target.reset();
  resetInlineEditor('campaign-form', 'campaign-edit-id', 'campaign-submit');
  await fetchAllData();
}

async function submitCampaignConfig(e) {
  e.preventDefault();
  const payload = {
    email_enabled: document.getElementById('cfg-email-enabled')?.checked || false,
    smtp_host: document.getElementById('cfg-smtp-host')?.value || '',
    smtp_port: Number(document.getElementById('cfg-smtp-port')?.value || 587),
    smtp_secure: document.getElementById('cfg-smtp-secure')?.checked || false,
    smtp_username: document.getElementById('cfg-smtp-username')?.value || '',
    smtp_password: document.getElementById('cfg-smtp-password')?.value || '',
    smtp_from_name: document.getElementById('cfg-smtp-from-name')?.value || '',
    smtp_from_email: document.getElementById('cfg-smtp-from-email')?.value || '',
    smtp_reply_to: document.getElementById('cfg-smtp-reply-to')?.value || '',
    sms_enabled: document.getElementById('cfg-sms-enabled')?.checked || false,
    sms_provider_url: document.getElementById('cfg-sms-provider-url')?.value || '',
    sms_auth_token: document.getElementById('cfg-sms-auth-token')?.value || '',
    sms_sender_id: document.getElementById('cfg-sms-sender-id')?.value || '',
    sms_webhook_headers: document.getElementById('cfg-sms-webhook-headers')?.value || ''
  };
  const token = window.localStorage.getItem('authToken');
  const res = await fetch(apiUrl('/campaign-config'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    alert(body.error || 'Failed to save campaign delivery configuration');
    return;
  }
  state.campaignConfig = { ...state.campaignConfig, ...body };
  renderCampaignConfig();
  alert('Campaign delivery configuration saved.');
}

function renderCampaignConfig() {
  const form = document.getElementById('campaign-config-form');
  if (!form) return;
  const config = state.campaignConfig || {};
  const setValue = (id, value) => {
    const node = document.getElementById(id);
    if (node) node.value = value ?? '';
  };
  const setChecked = (id, value) => {
    const node = document.getElementById(id);
    if (node) node.checked = Boolean(value);
  };

  setChecked('cfg-email-enabled', config.email_enabled);
  setValue('cfg-smtp-host', config.smtp_host);
  setValue('cfg-smtp-port', config.smtp_port || 587);
  setChecked('cfg-smtp-secure', config.smtp_secure);
  setValue('cfg-smtp-username', config.smtp_username);
  setValue('cfg-smtp-password', config.smtp_password);
  setValue('cfg-smtp-from-name', config.smtp_from_name);
  setValue('cfg-smtp-from-email', config.smtp_from_email);
  setValue('cfg-smtp-reply-to', config.smtp_reply_to);
  setChecked('cfg-sms-enabled', config.sms_enabled);
  setValue('cfg-sms-provider-url', config.sms_provider_url);
  setValue('cfg-sms-auth-token', config.sms_auth_token);
  setValue('cfg-sms-sender-id', config.sms_sender_id);
  setValue('cfg-sms-webhook-headers', config.sms_webhook_headers);

  const status = document.getElementById('campaign-config-status');
  if (status) {
    const emailState = config.email_enabled ? 'Email enabled' : 'Email disabled';
    const smsState = config.sms_enabled ? 'SMS enabled' : 'SMS disabled';
    status.textContent = `${emailState} • ${smsState}${config.updated_at ? ` • Updated ${new Date(config.updated_at).toLocaleString()}` : ''}`;
  }
}

function renderCampaigns() {
  renderCampaignConfig();
  const ul = document.getElementById('campaign-list');
  if (!ul) return;
  ul.innerHTML = '';
  const totalSent = state.campaigns.reduce((sum, item) => sum + Number(item.delivery_count || 0), 0);
  const totalReplies = state.campaigns.reduce((sum, item) => sum + Number(item.replies || 0), 0);
  const averageOpen = state.campaigns.length ? state.campaigns.reduce((sum, item) => sum + Number(item.open_rate || 0), 0) / state.campaigns.length : 0;
  const averageClick = state.campaigns.length ? state.campaigns.reduce((sum, item) => sum + Number(item.click_rate || 0), 0) / state.campaigns.length : 0;
  const totalSentNode = document.getElementById('campaign-total-sent');
  if (totalSentNode) totalSentNode.textContent = totalSent.toLocaleString();
  const totalRepliesNode = document.getElementById('campaign-total-replies');
  if (totalRepliesNode) totalRepliesNode.textContent = totalReplies.toLocaleString();
  const avgOpenNode = document.getElementById('campaign-average-open');
  if (avgOpenNode) avgOpenNode.textContent = `${averageOpen.toFixed(1)}%`;
  const avgClickNode = document.getElementById('campaign-average-click');
  if (avgClickNode) avgClickNode.textContent = `${averageClick.toFixed(1)}%`;
  const deliveryCanvas = document.getElementById('campaign-delivery-chart');
  const engagementCanvas = document.getElementById('campaign-engagement-chart');
  const labels = state.campaigns.map((item, index) => item.template_name || item.subject || `Campaign ${index + 1}`);
  drawBarChartFallback(deliveryCanvas, labels, state.campaigns.map((item) => Number(item.delivery_count || 0)));
  drawLineChartFallback(engagementCanvas, labels, state.campaigns.map((item) => Number(item.open_rate || 0)));
  const playbook = document.getElementById('campaign-playbook');
  if (playbook) {
    playbook.innerHTML = '';
    const queued = [...state.campaigns]
      .sort((a, b) => String(a.scheduled_for || '').localeCompare(String(b.scheduled_for || '')))
      .slice(0, 6);
    if (!queued.length) renderEmptyState(playbook, 'Create a campaign to build the send queue.');
    queued.forEach((c) => {
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = (c.status || '').toLowerCase() === 'ready' ? 'good' : 'warn';
      card.innerHTML = `<strong>${escapeHtml(c.subject || 'Untitled campaign')}</strong><small>${escapeHtml((c.type || '').toUpperCase())} • ${escapeHtml(c.journey_stage || 'Lead Capture')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(c.status || 'draft')}</span><span class="metric-chip">${formatDateLabel(c.scheduled_for)}</span><span class="metric-chip">${Number(c.delivery_count || 0)} delivered</span></div><small>${escapeHtml(c.cta || c.preview_text || 'No CTA or preview captured')}</small>`;
      playbook.appendChild(card);
    });
  }

  state.campaigns.forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(String(c.type || '').toUpperCase())}: ${escapeHtml(c.subject || 'Untitled campaign')}</strong><br><span class="asset-meta">${escapeHtml(c.template_name || 'No template')} • ${escapeHtml(c.channel_account || 'No channel account')} • ${escapeHtml(c.audience || 'General audience')}</span><br><span class="asset-meta">Stage: ${escapeHtml(c.journey_stage || 'Lead Capture')} • Status: ${escapeHtml(c.status || 'draft')} • Scheduled: ${escapeHtml(formatDateLabel(c.scheduled_for))}</span><br><span class="asset-meta">Recipients: ${escapeHtml(c.recipients || '')} • Delivered: ${Number(c.delivery_count || 0).toLocaleString()} • Open: ${Number(c.open_rate || 0).toFixed(1)}% • Click: ${Number(c.click_rate || 0).toFixed(1)}% • Replies: ${Number(c.replies || 0)} • Conversions: ${Number(c.conversions || 0)}</span><br>${escapeHtml(c.preview_text || '')}${c.preview_text ? '<br>' : ''}${escapeHtml(c.message || '')}${c.cta ? `<br><span class="asset-meta">CTA: ${escapeHtml(c.cta)}</span>` : ''}<br><span class="subtext">${escapeHtml(c.notes || '')}</span>${c.delivery_summary ? `<br><span class="asset-meta">Delivery: ${escapeHtml(c.delivery_summary)}</span>` : ''}${c.last_error ? `<br><span class="asset-meta" style="color:#b91c1c">Last error: ${escapeHtml(c.last_error)}</span>` : ''}`;
    const sendBtn = document.createElement('button');
    sendBtn.className = 'btn';
    sendBtn.innerText = c.sent_at ? 'Send Again' : 'Send';
    sendBtn.disabled = false;
    sendBtn.dataset.mutation = 'true';
    sendBtn.onclick = async () => {
      const response = await fetch(apiUrl(`/campaigns/${c.id}/send`), { method: 'POST', headers: await prepareHeaders(false) });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        alert(errorBody.error || 'Failed to send campaign');
      }
      await fetchAllData();
    };
    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.innerText = 'Edit';
    markMutationAction(editBtn);
    editBtn.onclick = async () => {
      document.getElementById('campaign-type').value = c.type || 'email';
      document.getElementById('campaign-template-name').value = c.template_name || '';
      document.getElementById('campaign-channel-account').value = c.channel_account || '';
      document.getElementById('campaign-audience').value = c.audience || '';
      document.getElementById('campaign-status').value = c.status || 'draft';
      document.getElementById('campaign-journey-stage').value = c.journey_stage || 'Lead Capture';
      document.getElementById('campaign-scheduled-for').value = c.scheduled_for || '';
      document.getElementById('campaign-ab-variant').value = c.ab_test_variant || '';
      document.getElementById('campaign-unsubscribe-group').value = c.unsubscribe_group || '';
      document.getElementById('campaign-subject').value = c.subject || '';
      document.getElementById('campaign-preview-text').value = c.preview_text || '';
      document.getElementById('campaign-cta').value = c.cta || '';
      document.getElementById('campaign-message').value = c.message || '';
      document.getElementById('campaign-recipients').value = c.recipients || '';
      document.getElementById('campaign-delivery-count').value = c.delivery_count ?? 0;
      document.getElementById('campaign-open-rate').value = c.open_rate ?? 0;
      document.getElementById('campaign-click-rate').value = c.click_rate ?? 0;
      document.getElementById('campaign-replies').value = c.replies ?? 0;
      document.getElementById('campaign-conversions').value = c.conversions ?? 0;
      document.getElementById('campaign-notes').value = c.notes || '';
      setInlineEditor('campaign-form', 'campaign-edit-id', 'campaign-submit', c.id, 'Update Campaign');
      document.getElementById('campaign-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('campaigns', c.id); await fetchAllData(); };
    li.append(' ', editBtn, ' ', sendBtn, ' ', del);
    ul.appendChild(li);
  });
}

function renderResponses() {
  const ul = document.getElementById('response-list');
  if (!ul) return;
  ul.innerHTML = '';
  state.responses.forEach(r => {
    const li = document.createElement('li');
    li.innerText = `From: ${r.from_contact} | ${r.message}`;
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('responses', r.id); await fetchAllData(); };
    li.append(' ', del);
    ul.appendChild(li);
  });
}

async function submitAppointment(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('appt-title').value,
    description: document.getElementById('appt-description').value,
    board: document.getElementById('appt-board')?.value || 'Operations',
    owner: document.getElementById('appt-owner')?.value || '',
    date: document.getElementById('appt-date').value,
    time: document.getElementById('appt-time').value,
    end_time: document.getElementById('appt-end-time')?.value || '',
    type: document.getElementById('appt-type').value,
    status: document.getElementById('appt-status')?.value || 'Scheduled',
    priority: document.getElementById('appt-priority')?.value || 'Normal',
    location: document.getElementById('appt-location')?.value || '',
    linked_client: document.getElementById('appt-client')?.value || '',
    linked_project: document.getElementById('appt-project')?.value || '',
    reminder: document.getElementById('appt-reminder')?.value || 'None',
    participants: document.getElementById('appt-participants').value,
    created_at: new Date().toISOString()
  };
  const editingId = document.getElementById('appointment-edit-id')?.value;
  if (editingId) await apiPut('appointments', editingId, payload);
  else await apiPost('appointments', payload);
  e.target.reset();
  resetInlineEditor('appointment-form', 'appointment-edit-id', 'appointment-submit');
  await fetchAllData();
}

function renderAppointments() {
  const ul = document.getElementById('appointment-list');
  if (!ul) return;
  ul.innerHTML = '';
  const now = new Date();
  const upcoming = state.appointments.filter((item) => new Date(item.date || now) >= now);
  setText('diary-total-upcoming', upcoming.length.toLocaleString());
  setText('diary-high-priority', state.appointments.filter((item) => ['High', 'Urgent'].includes(item.priority)).length.toLocaleString());
  setText('diary-client-linked', state.appointments.filter((item) => String(item.linked_client || '').trim()).length.toLocaleString());
  setText('diary-complete-rate', formatPercent(100 * safeDivide(state.appointments.filter((item) => (item.status || '').toLowerCase() === 'done').length, state.appointments.length || 1)));
  const upcomingList = document.getElementById('appointment-upcoming-list');
  if (upcomingList) {
    upcomingList.innerHTML = '';
    if (!upcoming.length) renderEmptyState(upcomingList, 'No future diary items yet.');
    upcoming
      .sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`))
      .slice(0, 6)
      .forEach((item) => {
        const card = document.createElement('div');
        card.className = 'kanban-item priority-note';
        card.dataset.tone = ['High', 'Urgent'].includes(item.priority) ? 'danger' : 'good';
        card.innerHTML = `<strong>${escapeHtml(item.title || '')}</strong><small>${escapeHtml(item.owner || 'Unassigned')} • ${escapeHtml(item.board || 'Operations')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(item.date || '')}</span><span class="metric-chip">${escapeHtml(item.time || '')}${item.end_time ? ` - ${escapeHtml(item.end_time)}` : ''}</span><span class="metric-chip">${escapeHtml(item.status || 'Scheduled')}</span></div><small>${escapeHtml(item.linked_client || item.linked_project || item.location || 'No linked work')}</small>`;
        upcomingList.appendChild(card);
      });
  }
  renderKanbanBoard('appointment-board-columns', ['Scheduled', 'In Progress', 'Done', 'Blocked', 'Cancelled'].map((status) => ({
    title: status,
    subtitle: `${state.appointments.filter((item) => (item.status || 'Scheduled') === status).length} item(s)`,
    items: state.appointments
      .filter((item) => (item.status || 'Scheduled') === status)
      .map((item) => `<strong>${escapeHtml(item.title || '')}</strong><small>${escapeHtml(item.date || '')} ${escapeHtml(item.time || '')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(item.board || 'Operations')}</span><span class="metric-chip">${escapeHtml(item.priority || 'Normal')}</span></div>`)
  })));
  state.appointments.forEach(a => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(a.title || '')}</strong> (${escapeHtml(a.type || '')}) - ${escapeHtml(a.date || '')} ${escapeHtml(a.time || '')}${a.end_time ? ` to ${escapeHtml(a.end_time)}` : ''}<br><small>${escapeHtml(a.owner || 'Unassigned')} • ${escapeHtml(a.board || 'Operations')} • ${escapeHtml(a.status || 'Scheduled')} • ${escapeHtml(a.priority || 'Normal')}</small><br><small>${escapeHtml(a.location || 'No location')} • ${escapeHtml(a.participants || 'No participants')}</small><br>${escapeHtml(a.linked_client || '')}${a.linked_client && a.linked_project ? ' • ' : ''}${escapeHtml(a.linked_project || '')}<br>${escapeHtml(a.description || '')}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('appt-title').value = a.title || '';
      document.getElementById('appt-description').value = a.description || '';
      document.getElementById('appt-board').value = a.board || 'Operations';
      document.getElementById('appt-owner').value = a.owner || '';
      document.getElementById('appt-date').value = a.date || '';
      document.getElementById('appt-time').value = a.time || '';
      document.getElementById('appt-end-time').value = a.end_time || '';
      document.getElementById('appt-type').value = a.type || 'Meeting';
      document.getElementById('appt-status').value = a.status || 'Scheduled';
      document.getElementById('appt-priority').value = a.priority || 'Normal';
      document.getElementById('appt-location').value = a.location || '';
      document.getElementById('appt-client').value = a.linked_client || '';
      document.getElementById('appt-project').value = a.linked_project || '';
      document.getElementById('appt-reminder').value = a.reminder || 'None';
      document.getElementById('appt-participants').value = a.participants || '';
      setInlineEditor('appointment-form', 'appointment-edit-id', 'appointment-submit', a.id, 'Update Appointment');
      document.getElementById('appointment-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('appointments', a.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

async function submitHumanResource(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('hr-name').value,
    role: document.getElementById('hr-role').value,
    email: document.getElementById('hr-email').value,
    phone: document.getElementById('hr-phone')?.value || '',
    department: document.getElementById('hr-department')?.value || '',
    employee_number: document.getElementById('hr-employee-number')?.value || '',
    location: document.getElementById('hr-location')?.value || '',
    hire_date: document.getElementById('hr-hire-date')?.value || '',
    employment_status: document.getElementById('hr-employment-status')?.value || 'Active',
    employment_type: document.getElementById('hr-employment-type')?.value || 'Full-Time',
    manager: document.getElementById('hr-manager')?.value || '',
    skills: document.getElementById('hr-skills')?.value || '',
    workload: document.getElementById('hr-workload')?.value || 'Balanced',
    performance_status: document.getElementById('hr-performance-status')?.value || 'On Track',
    leave_balance: Number(document.getElementById('hr-leave-balance')?.value || 0),
    next_review_date: document.getElementById('hr-next-review-date')?.value || '',
    emergency_contact_name: document.getElementById('hr-emergency-name')?.value || '',
    emergency_contact_phone: document.getElementById('hr-emergency-phone')?.value || '',
    salary: Number(document.getElementById('hr-salary').value),
    notes: document.getElementById('hr-notes').value
  };
  const editingId = document.getElementById('humanresource-edit-id')?.value;
  if (editingId) await apiPut('human_resources', editingId, payload);
  else await apiPost('human_resources', payload);
  e.target.reset();
  resetInlineEditor('hr-form', 'humanresource-edit-id', 'humanresource-submit');
  await fetchAllData();
}

function renderHumanResources() {
  const ul = document.getElementById('hr-list');
  if (!ul) return;
  const headcountNode = document.getElementById('hr-total-headcount');
  const avgSalaryNode = document.getElementById('hr-average-salary');
  const reviewDueNode = document.getElementById('hr-review-due');
  const lowLeaveNode = document.getElementById('hr-low-leave');
  const count = state.humanresources.length;
  const avgSalary = count ? state.humanresources.reduce((sum, hr) => sum + Number(hr.salary || 0), 0) / count : 0;
  const reviewsDue = state.humanresources.filter((hr) => {
    if (!hr.next_review_date) return false;
    const diff = new Date(hr.next_review_date) - new Date();
    return diff >= 0 && diff <= 1000 * 60 * 60 * 24 * 30;
  }).length;
  const lowLeave = state.humanresources.filter((hr) => Number(hr.leave_balance || 0) <= 5).length;
  if (headcountNode) headcountNode.textContent = count.toLocaleString();
  if (avgSalaryNode) avgSalaryNode.textContent = formatCurrency(avgSalary);
  if (reviewDueNode) reviewDueNode.textContent = reviewsDue.toLocaleString();
  if (lowLeaveNode) lowLeaveNode.textContent = lowLeave.toLocaleString();
  ul.innerHTML = '';
  state.humanresources.forEach(hr => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(hr.name || '')}</strong> (${escapeHtml(hr.role || '')})<br><span class="asset-meta">${escapeHtml(hr.department || 'No department')} • ${escapeHtml(hr.employment_status || 'Active')} • ${escapeHtml(hr.employment_type || 'Full-Time')}</span><br>${escapeHtml(hr.email || 'No email')} • ${escapeHtml(hr.phone || 'No phone')}<br><span class="asset-meta">Manager: ${escapeHtml(hr.manager || 'Unassigned')} • ${escapeHtml(hr.location || 'No location')}</span><br><span class="asset-meta">Salary: ${formatCurrency(hr.salary || 0)} • Leave: ${Number(hr.leave_balance || 0)} days • Next Review: ${escapeHtml(hr.next_review_date || 'TBD')}</span><br>${escapeHtml(hr.skills || '') ? `Skills: ${escapeHtml(hr.skills)}` : ''}${escapeHtml(hr.emergency_contact_name || '') ? `<br>Emergency: ${escapeHtml(hr.emergency_contact_name)} ${escapeHtml(hr.emergency_contact_phone || '')}` : ''}${escapeHtml(hr.notes || '') ? `<br><span class="subtext">${escapeHtml(hr.notes)}</span>` : ''}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('hr-name').value = hr.name || '';
      document.getElementById('hr-role').value = hr.role || '';
      document.getElementById('hr-email').value = hr.email || '';
      document.getElementById('hr-phone').value = hr.phone || '';
      document.getElementById('hr-department').value = hr.department || '';
      document.getElementById('hr-employee-number').value = hr.employee_number || '';
      document.getElementById('hr-location').value = hr.location || '';
      document.getElementById('hr-hire-date').value = hr.hire_date || '';
      document.getElementById('hr-employment-status').value = hr.employment_status || 'Active';
      document.getElementById('hr-employment-type').value = hr.employment_type || 'Full-Time';
      document.getElementById('hr-manager').value = hr.manager || '';
      document.getElementById('hr-skills').value = hr.skills || '';
      document.getElementById('hr-workload').value = hr.workload || 'Balanced';
      document.getElementById('hr-performance-status').value = hr.performance_status || 'On Track';
      document.getElementById('hr-leave-balance').value = hr.leave_balance ?? 0;
      document.getElementById('hr-next-review-date').value = hr.next_review_date || '';
      document.getElementById('hr-emergency-name').value = hr.emergency_contact_name || '';
      document.getElementById('hr-emergency-phone').value = hr.emergency_contact_phone || '';
      document.getElementById('hr-salary').value = hr.salary ?? 0;
      document.getElementById('hr-notes').value = hr.notes || '';
      setInlineEditor('hr-form', 'humanresource-edit-id', 'humanresource-submit', hr.id, 'Update HR Record');
      document.getElementById('hr-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('human_resources', hr.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

function renderAfrisciHousePlans() {
  const ul = document.getElementById('afriscihouseplans-list');
  if (!ul) return;
  ul.innerHTML = '';
  state.afriscihouseplans.forEach((plan) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(plan.project_name || 'Untitled plan')}</strong> (${escapeHtml(plan.status || 'New')})<br>${escapeHtml(plan.client_name || '')} • ${escapeHtml(plan.architect_name || '')}<br>${escapeHtml(plan.location || '')}<br>Budget: ${Number(plan.budget || 0).toLocaleString()}<br>${escapeHtml(formatDateLabel(plan.start_date))} - ${escapeHtml(formatDateLabel(plan.end_date))}<br>${escapeHtml(plan.notes || '')}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('afriscihouseplans-project-name').value = plan.project_name || '';
      document.getElementById('afriscihouseplans-client-name').value = plan.client_name || '';
      document.getElementById('afriscihouseplans-architect-name').value = plan.architect_name || '';
      document.getElementById('afriscihouseplans-location').value = plan.location || '';
      document.getElementById('afriscihouseplans-budget').value = plan.budget ?? 0;
      document.getElementById('afriscihouseplans-status').value = plan.status || 'Planning';
      document.getElementById('afriscihouseplans-start-date').value = plan.start_date || '';
      document.getElementById('afriscihouseplans-end-date').value = plan.end_date || '';
      document.getElementById('afriscihouseplans-notes').value = plan.notes || '';
      setInlineEditor('afriscihouseplans-form', 'afriscihouseplans-edit-id', 'afriscihouseplans-submit', plan.id, 'Update House Plan');
      document.getElementById('afriscihouseplans-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('afriscihouseplans', plan.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

async function submitClient(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('client-name').value,
    contact_person: document.getElementById('client-contact-person')?.value || '',
    company: document.getElementById('client-company').value,
    industry: document.getElementById('client-industry')?.value || '',
    email: document.getElementById('client-email').value,
    phone: document.getElementById('client-phone').value,
    stage: document.getElementById('client-stage')?.value || 'Lead',
    status: document.getElementById('client-status')?.value || 'Open',
    priority: document.getElementById('client-priority')?.value || 'Normal',
    source: document.getElementById('client-source')?.value || '',
    assigned_to: document.getElementById('client-assigned-to')?.value || '',
    deal_value: Number(document.getElementById('client-deal-value')?.value || 0),
    city: document.getElementById('client-city')?.value || '',
    country: document.getElementById('client-country')?.value || '',
    last_contact: document.getElementById('client-last-contact')?.value || '',
    next_follow_up: document.getElementById('client-next-follow-up')?.value || '',
    tags: document.getElementById('client-tags')?.value || '',
    notes: document.getElementById('client-notes').value
  };
  const editingId = document.getElementById('client-edit-id')?.value;
  if (editingId) await apiPut('clients', editingId, payload);
  else await apiPost('clients', payload);
  e.target.reset();
  resetInlineEditor('client-form', 'client-edit-id', 'client-submit');
  await fetchAllData();
}

async function submitAfrisciHousePlans(e) {
  e.preventDefault();
  const payload = {
    project_name: document.getElementById('afriscihouseplans-project-name').value,
    client_name: document.getElementById('afriscihouseplans-client-name').value,
    architect_name: document.getElementById('afriscihouseplans-architect-name')?.value || '',
    location: document.getElementById('afriscihouseplans-location')?.value || '',
    budget: Number(document.getElementById('afriscihouseplans-budget')?.value || 0),
    status: document.getElementById('afriscihouseplans-status')?.value || 'Planning',
    start_date: document.getElementById('afriscihouseplans-start-date')?.value || '',
    end_date: document.getElementById('afriscihouseplans-end-date')?.value || '',
    notes: document.getElementById('afriscihouseplans-notes')?.value || ''
  };
  const editingId = document.getElementById('afriscihouseplans-edit-id')?.value;
  if (editingId) await apiPut('afriscihouseplans', editingId, payload);
  else await apiPost('afriscihouseplans', payload);
  e.target.reset();
  resetInlineEditor('afriscihouseplans-form', 'afriscihouseplans-edit-id', 'afriscihouseplans-submit');
  await fetchAllData();
}

async function submitUser(e) {
  e.preventDefault();
  const payload = {
    username: document.getElementById('user-username').value.trim(),
    password: document.getElementById('user-password').value,
    role: document.getElementById('user-role').value
  };
  if (!payload.username || !payload.password || !payload.role) return alert('username/password/role required');
  await apiPost('users', payload);
  e.target.reset();
  await fetchAllData();
}

function getAssignableRoleOptions(actorRole) {
  return ['admin', 'it'].includes(actorRole)
    ? [
        { value: 'viewer', label: 'Viewer' },
        { value: 'manager', label: 'Manager' },
        { value: 'store', label: 'Online Store' },
        { value: 'director', label: 'Director' },
        { value: 'admin', label: 'Admin' },
        { value: 'it', label: 'IT Department' }
      ]
    : [
        { value: 'viewer', label: 'Viewer' },
        { value: 'manager', label: 'Manager' }
      ];
}

async function updateUserRole(userId, role) {
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return;
  }
  const res = await fetch(apiUrl(`/users/${userId}/role`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ role })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to update user role');
    return;
  }
  await fetchAllData();
}

async function updateUserAccount(userId, username, password) {
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return;
  }
  const res = await fetch(apiUrl(`/users/${userId}/account`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to update account');
    return;
  }
  await fetchAllData();
}

function getAllowedPageOptionsForRole(role) {
  const normalizedRole = String(role || 'viewer').toLowerCase();
  return PAGE_ACCESS_OPTIONS.filter((option) => {
    if (option.value === 'settings') return ['director', 'it'].includes(normalizedRole);
    if (option.value === 'it-control') return normalizedRole === 'it';
    if (option.value === 'users') return ['admin', 'it'].includes(normalizedRole);
    return true;
  });
}

async function updateUserAccess(userId, allowedPages) {
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return;
  }
  const res = await fetch(apiUrl(`/users/${userId}/access`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ allowed_pages: allowedPages })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to update access');
    return;
  }
  await fetchAllData();
}

async function saveUserAccess(userId, payload = {}) {
  const token = window.localStorage.getItem('authToken');
  if (!token) {
    alert('Please log in again.');
    return false;
  }
  const res = await fetch(apiUrl(`/users/${userId}/access`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to update user access');
    return false;
  }
  return true;
}

function getPendingRegistrationUsers() {
  return (state.users || [])
    .filter((user) => !Boolean(user.approved) && !['admin', 'it'].includes(String(user.role || '').toLowerCase()))
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
}

async function approveRegistrationRequest(user) {
  if (!user?.id) return;
  const approved = await saveUserAccess(user.id, {
    allowed_pages: Array.isArray(user.allowed_pages) && user.allowed_pages.length
      ? user.allowed_pages
      : getAllowedPages(String(user.role || 'viewer').toLowerCase()),
    approved: true
  });
  if (!approved) return;
  await fetchAllData();
}

async function declineRegistrationRequest(user) {
  if (!user?.id) return;
  if (!window.confirm(`Decline and delete registration request for "${user.username}"?`)) return;
  await apiDelete('users', user.id);
  await fetchAllData();
}

function renderUsers() {
  const ul = document.getElementById('users-list');
  if (!ul) return;
  ul.innerHTML = '';
  const actorRole = (state.user?.role || 'viewer').toLowerCase();
  const assignableRoles = getAssignableRoleOptions(actorRole);
  const roleSelect = document.getElementById('user-role');
  if (roleSelect) {
    roleSelect.innerHTML = assignableRoles.map((option) => `<option value="${option.value}">${option.label}</option>`).join('');
  }
  (state.users || []).forEach((user) => {
    const li = document.createElement('li');
    li.className = 'admin-user-row';
    const meta = document.createElement('div');
    meta.className = 'admin-user-meta';
    meta.textContent = `${user.username} (${user.role})`;
    li.appendChild(meta);
    const controls = document.createElement('div');
    controls.className = 'admin-user-controls';
    const usernameInput = document.createElement('input');
    usernameInput.type = 'text';
    usernameInput.value = user.username || '';
    const passwordInput = document.createElement('input');
    passwordInput.type = 'password';
    passwordInput.placeholder = 'New password';
    const roleEditor = document.createElement('select');
    assignableRoles.forEach((option) => {
      const opt = document.createElement('option');
      opt.value = option.value;
      opt.innerText = option.label;
      roleEditor.appendChild(opt);
    });
    const targetRole = (user.role || 'viewer').toLowerCase();
    if (!assignableRoles.some((option) => option.value === targetRole)) {
      const opt = document.createElement('option');
      opt.value = targetRole;
      opt.innerText = targetRole.toUpperCase();
      roleEditor.appendChild(opt);
    }
    roleEditor.value = targetRole;
    const pageAccessWrap = document.createElement('div');
    pageAccessWrap.className = 'page-access-grid';
    const selectedPages = new Set(Array.isArray(user.allowed_pages) ? user.allowed_pages : []);
    const accessOptions = getAllowedPageOptionsForRole(targetRole);
    accessOptions.forEach((option) => {
      const label = document.createElement('label');
      label.className = 'checkbox-inline page-access-option';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = option.value;
      checkbox.checked = selectedPages.has(option.value);
      label.append(checkbox, document.createTextNode(option.label));
      pageAccessWrap.appendChild(label);
    });
    const updateBtn = document.createElement('button');
    updateBtn.className = 'btn';
    updateBtn.type = 'button';
    updateBtn.innerText = 'Update Role';
    updateBtn.dataset.mutation = 'true';
    const accountBtn = document.createElement('button');
    accountBtn.className = 'btn';
    accountBtn.type = 'button';
    accountBtn.innerText = 'Save Username/Password';
    accountBtn.dataset.mutation = 'true';
    const del = document.createElement('button');
    del.className = 'btn';
    del.type = 'button';
    del.innerText = 'Delete';
    del.dataset.mutation = 'true';
    const accessBtn = document.createElement('button');
    accessBtn.className = 'btn';
    accessBtn.type = 'button';
    accessBtn.innerText = 'Save Page Access';
    accessBtn.dataset.mutation = 'true';
    const protectedTarget = user.username === 'admin' || user.id === state.user?.id;
    if (protectedTarget) {
      del.disabled = true;
      del.title = 'Protected account';
      updateBtn.disabled = true;
      updateBtn.title = 'Protected account';
      accessBtn.disabled = true;
      accessBtn.title = 'Protected account';
      if (user.id === state.user?.id) {
        accountBtn.disabled = true;
        accountBtn.title = 'Protected account';
        usernameInput.disabled = true;
        passwordInput.disabled = true;
        accountBtn.dataset.roleLocked = 'true';
        usernameInput.dataset.roleLocked = 'true';
        passwordInput.dataset.roleLocked = 'true';
      }
      roleEditor.disabled = true;
      del.dataset.roleLocked = 'true';
      updateBtn.dataset.roleLocked = 'true';
      accessBtn.dataset.roleLocked = 'true';
      roleEditor.dataset.roleLocked = 'true';
      pageAccessWrap.querySelectorAll('input').forEach((input) => {
        input.disabled = true;
      });
    }
    accountBtn.onclick = async () => {
      if (accountBtn.disabled) return;
      if (!usernameInput.value.trim() || !passwordInput.value) {
        alert('Enter both username and password to update this account.');
        return;
      }
      await updateUserAccount(user.id, usernameInput.value.trim(), passwordInput.value);
    };
    updateBtn.onclick = async () => {
      if (updateBtn.disabled) return;
      await updateUserRole(user.id, roleEditor.value);
    };
    accessBtn.onclick = async () => {
      if (accessBtn.disabled) return;
      const checkedPages = Array.from(pageAccessWrap.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value);
      await updateUserAccess(user.id, checkedPages);
    };
    del.onclick = async () => {
      if (del.disabled) return;
      await apiDelete('users', user.id);
      await fetchAllData();
    };
    roleEditor.onchange = () => {
      const nextOptions = getAllowedPageOptionsForRole(roleEditor.value);
      const currentChecked = new Set(Array.from(pageAccessWrap.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value));
      pageAccessWrap.innerHTML = '';
      nextOptions.forEach((option) => {
        const label = document.createElement('label');
        label.className = 'checkbox-inline page-access-option';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = option.value;
        checkbox.checked = currentChecked.has(option.value);
        label.append(checkbox, document.createTextNode(option.label));
        pageAccessWrap.appendChild(label);
      });
    };
    controls.append(usernameInput, passwordInput, roleEditor);
    li.appendChild(controls);
    li.appendChild(pageAccessWrap);
    const actions = document.createElement('div');
    actions.className = 'admin-user-actions';
    actions.append(accountBtn, updateBtn, accessBtn, del);
    li.appendChild(actions);
    ul.appendChild(li);
  });

  const guide = document.getElementById('role-visibility-guide');
  if (guide) {
    guide.innerHTML = '';
    const guideRoles = getCurrentRole() === 'admin'
      ? ['viewer', 'manager', 'store', 'director', 'admin', 'it']
      : ['viewer', 'manager', 'store', 'director', 'it'];
    guideRoles.forEach((roleName) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${roleName.toUpperCase()}</strong><br>${ROLE_BUTTON_SUMMARY[roleName]}<br><span class="asset-meta">Pages: ${getAllowedPages(roleName).join(', ')}</span>`;
      guide.appendChild(li);
    });
  }
}

async function submitOnlineStoreItem(event) {
  event.preventDefault();
  const imageFile = document.getElementById('store-item-image-file')?.files?.[0];
  let imageUrl = document.getElementById('store-item-image-url')?.value.trim() || '';
  if (imageFile) {
    try {
      imageUrl = await uploadStoreImage(imageFile);
    } catch (error) {
      alert(error.message || 'Unable to upload store image');
      return;
    }
  }
  const payload = {
    type: document.getElementById('store-item-type')?.value || 'product',
    title: document.getElementById('store-item-title')?.value.trim() || '',
    category: document.getElementById('store-item-category')?.value.trim() || '',
    description: document.getElementById('store-item-description')?.value.trim() || '',
    price: Number(document.getElementById('store-item-price')?.value || 0),
    currency: (document.getElementById('store-item-currency')?.value || 'USD').trim().toUpperCase(),
    unit_label: document.getElementById('store-item-unit-label')?.value.trim() || '',
    status: document.getElementById('store-item-status')?.value || 'Published',
    image_url: imageUrl,
    contact_link: document.getElementById('store-item-contact-link')?.value.trim() || '',
    featured: Boolean(document.getElementById('store-item-featured')?.checked)
  };
  if (!payload.title) return alert('Title is required.');
  const editingId = document.getElementById('store-item-edit-id')?.value;
  if (editingId) await apiPut('online_store', editingId, payload);
  else await apiPost('online_store', payload);
  event.target.reset();
  const statusInput = document.getElementById('store-item-status');
  if (statusInput) statusInput.value = 'Published';
  const currencyInput = document.getElementById('store-item-currency');
  if (currencyInput) currencyInput.value = 'USD';
  const imageFileInput = document.getElementById('store-item-image-file');
  if (imageFileInput) imageFileInput.value = '';
  resetInlineEditor('online-store-form', 'store-item-edit-id', 'online-store-submit');
  await fetchAllData();
}

function getOnlineStoreFilters() {
  const search = String(document.getElementById('store-search')?.value || '').trim().toLowerCase();
  const sort = document.getElementById('store-sort')?.value || 'featured';
  const activeCategoryButton = document.querySelector('.storefront-filter-chip.active');
  const category = activeCategoryButton?.dataset.category || 'all';
  return { search, sort, category };
}

function bindOnlineStoreControls() {
  const searchInput = document.getElementById('store-search');
  if (searchInput && !searchInput.dataset.bound) {
    searchInput.addEventListener('input', () => renderOnlineStore());
    searchInput.dataset.bound = 'true';
  }
  const sortInput = document.getElementById('store-sort');
  if (sortInput && !sortInput.dataset.bound) {
    sortInput.addEventListener('change', () => renderOnlineStore());
    sortInput.dataset.bound = 'true';
  }
}

function renderOnlineStore() {
  bindOnlineStoreControls();
  const heroCount = document.getElementById('store-hero-count');
  if (heroCount) {
    heroCount.textContent = String((state.onlineStore || []).filter((item) => String(item.status || '').toLowerCase() === 'published').length);
  }

  const listings = state.onlineStore || [];
  const categoryFilterWrap = document.getElementById('store-category-filters');
  if (categoryFilterWrap) {
    const categories = ['all', ...new Set(listings.map((item) => String(item.category || '').trim()).filter(Boolean).map((item) => item.toLowerCase()))];
    const currentActive = document.querySelector('.storefront-filter-chip.active')?.dataset.category || 'all';
    categoryFilterWrap.innerHTML = '';
    categories.forEach((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `storefront-filter-chip${currentActive === category ? ' active' : ''}`;
      button.dataset.category = category;
      button.textContent = category === 'all' ? 'All' : category.replace(/\b\w/g, (char) => char.toUpperCase());
      button.onclick = () => {
        categoryFilterWrap.querySelectorAll('.storefront-filter-chip').forEach((chip) => chip.classList.remove('active'));
        button.classList.add('active');
        renderOnlineStore();
      };
      categoryFilterWrap.appendChild(button);
    });
  }

  const { search, sort, category } = getOnlineStoreFilters();
  const visibleListings = [...listings]
    .filter((item) => {
      const haystack = [item.title, item.description, item.category, item.type].join(' ').toLowerCase();
      const searchMatch = !search || haystack.includes(search);
      const categoryMatch = category === 'all' || String(item.category || '').trim().toLowerCase() === category;
      return searchMatch && categoryMatch;
    })
    .sort((a, b) => {
      if (sort === 'price-low') return Number(a.price || 0) - Number(b.price || 0);
      if (sort === 'price-high') return Number(b.price || 0) - Number(a.price || 0);
      if (sort === 'latest') return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
      if (sort === 'type') return String(a.type || '').localeCompare(String(b.type || ''));
      const featuredDelta = Number(b.featured || 0) - Number(a.featured || 0);
      if (featuredDelta) return featuredDelta;
      return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
    });

  const metrics = document.getElementById('store-metrics');
  if (metrics) {
    const products = listings.filter((item) => String(item.type || '').toLowerCase() === 'product').length;
    const services = listings.filter((item) => String(item.type || '').toLowerCase() === 'service').length;
    const published = listings.filter((item) => String(item.status || '').toLowerCase() === 'published').length;
    const featured = listings.filter((item) => Number(item.featured || 0) === 1).length;
    metrics.innerHTML = `
      <div class="operations-metric"><strong>${listings.length}</strong><span>Total listings</span></div>
      <div class="operations-metric"><strong>${products}</strong><span>Products</span></div>
      <div class="operations-metric"><strong>${services}</strong><span>Services</span></div>
      <div class="operations-metric"><strong>${published}</strong><span>Published</span></div>
      <div class="operations-metric"><strong>${featured}</strong><span>Featured</span></div>
    `;
  }

  const priorityList = document.getElementById('store-priority-list');
  if (priorityList) {
    priorityList.innerHTML = '';
    const recentItems = [...listings].slice(0, 5);
    if (!recentItems.length) {
      renderEmptyState(priorityList, 'No products or services have been published yet.');
    } else {
      recentItems.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'kanban-item';
        card.innerHTML = `
          <strong>${escapeHtml(item.title || 'Untitled')}</strong>
          <div class="asset-meta">${escapeHtml(String(item.type || 'listing').toUpperCase())} • ${escapeHtml(item.status || 'Draft')}</div>
          <div>${formatCurrency(item.price)}${item.unit_label ? ` • ${escapeHtml(item.unit_label)}` : ''}</div>
        `;
        priorityList.appendChild(card);
      });
    }
  }

  const list = document.getElementById('online-store-list');
  if (!list) return;
  list.innerHTML = '';
  if (!listings.length) {
    renderEmptyState(list, 'No store listings yet. Add your first product or service above.');
    return;
  }
  if (!visibleListings.length) {
    renderEmptyState(list, 'No listings match the current search or category filter.');
    return;
  }
  visibleListings.forEach((item) => {
    const card = document.createElement('article');
    card.className = `card storefront-item-card${Number(item.featured || 0) === 1 ? ' storefront-item-featured' : ''}`;
    const imageMarkup = item.image_url
      ? `<div class="store-item-media"><img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title || 'Store item')}" class="it-preview-inline-media storefront-item-image" /></div>`
      : `<div class="store-item-media storefront-item-placeholder"><span>${escapeHtml(String(item.type || 'offer').toUpperCase())}</span></div>`;
    const featuredRibbon = Number(item.featured || 0) === 1 ? '<div class="storefront-feature-ribbon">Featured</div>' : '';
    const statusTone = String(item.status || '').toLowerCase() === 'published' ? 'Published' : escapeHtml(item.status || 'Draft');
    card.innerHTML = `
      ${featuredRibbon}
      ${imageMarkup}
      <div class="metric-row storefront-card-tags"><span class="metric-chip">${escapeHtml(String(item.type || 'listing').toUpperCase())}</span><span class="metric-chip">${statusTone}</span><span class="metric-chip">${escapeHtml(item.category || 'General')}</span></div>
      <div class="storefront-card-header">
        <h3>${escapeHtml(item.title || 'Untitled')}</h3>
        <div class="storefront-price-block">
          <strong>${formatCurrency(item.price)}</strong>
          <span>${item.unit_label ? `per ${escapeHtml(item.unit_label)}` : escapeHtml(item.currency || 'USD')}</span>
        </div>
      </div>
      <p class="storefront-card-copy">${escapeHtml(item.description || 'No description added yet.')}</p>
      <div class="asset-meta storefront-card-meta">Updated ${escapeHtml(formatDateLabel(item.updated_at || item.created_at))} • Currency ${escapeHtml(item.currency || 'USD')}</div>
      <div class="storefront-signal-row">
        <span class="storefront-signal-pill">Fast Response</span>
        <span class="storefront-signal-pill">Secure Enquiry</span>
        <span class="storefront-signal-pill">Popular Choice</span>
      </div>
      <div class="form-actions storefront-card-actions"></div>
    `;
    const actions = card.querySelector('.storefront-card-actions');
    if (item.contact_link && actions) {
      const link = document.createElement('a');
      link.className = 'btn';
      link.href = item.contact_link;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = String(item.type || '').toLowerCase() === 'service' ? 'Request Service' : 'Buy Now';
      actions.appendChild(link);
    }
    if (actions) {
      const cartBtn = document.createElement('button');
      cartBtn.className = 'btn btn-secondary';
      cartBtn.type = 'button';
      cartBtn.textContent = 'Add to Cart';
      cartBtn.dataset.viewerAllowed = 'true';
      cartBtn.onclick = () => alert(`${item.title || 'This item'} has been added to your shortlist cart.`);

      const chatBtn = document.createElement('button');
      chatBtn.className = 'btn btn-secondary';
      chatBtn.type = 'button';
      chatBtn.textContent = 'Chat';
      chatBtn.dataset.viewerAllowed = 'true';
      chatBtn.onclick = () => alert(`Open chat for ${item.title || 'this listing'} using the contact link or your sales workflow.`);

      const saveBtn = document.createElement('button');
      saveBtn.className = 'btn btn-secondary';
      saveBtn.type = 'button';
      saveBtn.textContent = 'Save';
      saveBtn.dataset.viewerAllowed = 'true';
      saveBtn.onclick = () => alert(`${item.title || 'This listing'} has been saved to favourites.`);

      const shareBtn = document.createElement('button');
      shareBtn.className = 'btn btn-secondary';
      shareBtn.type = 'button';
      shareBtn.textContent = 'Share';
      shareBtn.dataset.viewerAllowed = 'true';
      shareBtn.onclick = async () => {
        const shareUrl = item.contact_link || window.location.href;
        if (navigator.share) {
          try {
            await navigator.share({ title: item.title || 'Online Store Listing', text: item.description || '', url: shareUrl });
            return;
          } catch {}
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          alert('Link copied to clipboard.');
        } catch {
          alert(shareUrl);
        }
      };
      actions.append(cartBtn, chatBtn, saveBtn, shareBtn);
    }
    const edit = document.createElement('button');
    edit.className = 'btn btn-secondary';
    edit.type = 'button';
    edit.textContent = 'Edit';
    markMutationAction(edit);
    edit.onclick = () => {
      document.getElementById('store-item-type').value = item.type || 'product';
      document.getElementById('store-item-title').value = item.title || '';
      document.getElementById('store-item-category').value = item.category || '';
      document.getElementById('store-item-description').value = item.description || '';
      document.getElementById('store-item-price').value = Number(item.price || 0);
      document.getElementById('store-item-currency').value = item.currency || 'USD';
      document.getElementById('store-item-unit-label').value = item.unit_label || '';
      document.getElementById('store-item-status').value = item.status || 'Published';
      document.getElementById('store-item-image-url').value = item.image_url || '';
      document.getElementById('store-item-image-file').value = '';
      document.getElementById('store-item-contact-link').value = item.contact_link || '';
      document.getElementById('store-item-featured').checked = Number(item.featured || 0) === 1;
      setInlineEditor('online-store-form', 'store-item-edit-id', 'online-store-submit', item.id, 'Update Listing');
      document.getElementById('online-store-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn btn-secondary';
    del.type = 'button';
    del.textContent = 'Delete';
    markMutationAction(del);
    del.onclick = async () => {
      await apiDelete('online_store', item.id);
      await fetchAllData();
    };
    if (actions) actions.append(edit, del);
    list.appendChild(card);
  });
}

function renderClients() {
  const ul = document.getElementById('client-list');
  if (!ul) return;
  ul.innerHTML = '';
  const followupList = document.getElementById('client-followup-list');
  if (followupList) {
    followupList.innerHTML = '';
    const items = [...state.clients]
      .filter((client) => String(client.next_follow_up || '').trim())
      .sort((a, b) => String(a.next_follow_up || '').localeCompare(String(b.next_follow_up || '')));
    if (!items.length) renderEmptyState(followupList, 'No client follow-ups have been scheduled yet.');
    items.slice(0, 6).forEach((client) => {
      const card = document.createElement('div');
      card.className = 'kanban-item priority-note';
      card.dataset.tone = client.priority === 'VIP' ? 'danger' : 'good';
      card.innerHTML = `<strong>${escapeHtml(client.name || '')}</strong><small>${escapeHtml(client.company || 'No company')} • ${escapeHtml(client.assigned_to || 'Unassigned')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(client.stage || 'Lead')}</span><span class="metric-chip">${escapeHtml(client.next_follow_up || '')}</span><span class="metric-chip">${formatCurrency(client.deal_value || 0)}</span></div><small>${escapeHtml(client.source || 'No source')} • ${escapeHtml(client.status || 'Open')}</small>`;
      followupList.appendChild(card);
    });
  }
  renderKanbanBoard('client-stage-board', ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Active Client', 'Dormant'].map((stage) => ({
    title: stage,
    subtitle: `${state.clients.filter((item) => (item.stage || 'Lead') === stage).length} client(s)`,
    items: state.clients
      .filter((item) => (item.stage || 'Lead') === stage)
      .map((item) => `<strong>${escapeHtml(item.name || '')}</strong><small>${escapeHtml(item.company || 'No company')}</small><div class="metric-row"><span class="metric-chip">${escapeHtml(item.priority || 'Normal')}</span><span class="metric-chip">${formatCurrency(item.deal_value || 0)}</span></div>`)
  })));
  state.clients.forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(c.name || '')}</strong> (${escapeHtml(c.company || 'N/A')})<br><span class="asset-meta">${escapeHtml(c.contact_person || 'No contact person')} • ${escapeHtml(c.industry || 'No industry')} • ${escapeHtml(c.city || '')} ${c.city && c.country ? ',' : ''} ${escapeHtml(c.country || '')}</span><br><span class="asset-meta">${escapeHtml(c.stage || 'Lead')} • ${escapeHtml(c.status || 'Open')} • ${escapeHtml(c.priority || 'Normal')} • ${formatCurrency(c.deal_value || 0)}</span><br>${escapeHtml(c.email || '')} ${escapeHtml(c.phone || '')}<br>${escapeHtml(c.notes || '')}`;
    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.innerText = 'Edit';
    markMutationAction(edit);
    edit.onclick = async () => {
      document.getElementById('client-name').value = c.name || '';
      document.getElementById('client-contact-person').value = c.contact_person || '';
      document.getElementById('client-company').value = c.company || '';
      document.getElementById('client-industry').value = c.industry || '';
      document.getElementById('client-email').value = c.email || '';
      document.getElementById('client-phone').value = c.phone || '';
      document.getElementById('client-stage').value = c.stage || 'Lead';
      document.getElementById('client-status').value = c.status || 'Open';
      document.getElementById('client-priority').value = c.priority || 'Normal';
      document.getElementById('client-source').value = c.source || '';
      document.getElementById('client-assigned-to').value = c.assigned_to || '';
      document.getElementById('client-deal-value').value = c.deal_value ?? 0;
      document.getElementById('client-city').value = c.city || '';
      document.getElementById('client-country').value = c.country || '';
      document.getElementById('client-last-contact').value = c.last_contact || '';
      document.getElementById('client-next-follow-up').value = c.next_follow_up || '';
      document.getElementById('client-tags').value = c.tags || '';
      document.getElementById('client-notes').value = c.notes || '';
      setInlineEditor('client-form', 'client-edit-id', 'client-submit', c.id, 'Update Client');
      document.getElementById('client-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const del = document.createElement('button');
    del.className = 'btn';
    del.innerText = 'Delete';
    markMutationAction(del);
    del.onclick = async () => { await apiDelete('clients', c.id); await fetchAllData(); };
    li.append(' ', edit, ' ', del);
    ul.appendChild(li);
  });
}

function renderCompany() {
  const company = getCompanyRecord();
  const nameNode = document.getElementById('company-current-name');
  const addressNode = document.getElementById('company-current-address');
  const phoneNode = document.getElementById('company-current-phone');
  const emailNode = document.getElementById('company-current-email');
  const websiteNode = document.getElementById('company-current-website');
  const contactNode = document.getElementById('company-current-contact');
  const taglineNode = document.getElementById('company-current-tagline');
  const syncNotesNode = document.getElementById('company-current-sync-notes');
  const logoNode = document.getElementById('company-current-logo');
  const bankNode = document.getElementById('company-current-bank');
  const debitNode = document.getElementById('company-current-debit-order');
  if (nameNode) nameNode.innerText = company.name || 'Not set';
  if (addressNode) addressNode.innerText = company.address || 'Not set';
  if (phoneNode) phoneNode.innerText = company.phone || 'Not set';
  if (emailNode) emailNode.innerText = company.email || 'Not set';
  if (websiteNode) websiteNode.innerText = company.website || 'Not set';
  if (contactNode) contactNode.innerText = company.contact_name || 'Not set';
  if (taglineNode) taglineNode.innerText = company.tagline || '';
  if (syncNotesNode) syncNotesNode.innerText = company.sync_notes || '';
  if (logoNode) logoNode.innerText = company.logo_url || 'Default company logo';
  if (bankNode) bankNode.innerText = [company.bank_name || 'Bank not set', company.bank_account_name || '', company.bank_account_number ? `Acct ${maskAccountNumber(company.bank_account_number)}` : ''].filter(Boolean).join(' • ');
  if (debitNode) debitNode.innerText = [company.debit_order_reference || 'Reference not set', company.debit_order_day ? `Run day ${company.debit_order_day}` : ''].filter(Boolean).join(' • ');
  const nameInput = document.getElementById('company-name');
  const addressInput = document.getElementById('company-address');
  const phoneInput = document.getElementById('company-phone');
  const emailInput = document.getElementById('company-email');
  const websiteInput = document.getElementById('company-website');
  const contactNameInput = document.getElementById('company-contact-name');
  const contactTitleInput = document.getElementById('company-contact-title');
  const taglineInput = document.getElementById('company-tagline');
  const syncNotesInput = document.getElementById('company-sync-notes');
  const logoInput = document.getElementById('company-logo-url');
  const bankNameInput = document.getElementById('company-bank-name');
  const bankAccountNameInput = document.getElementById('company-bank-account-name');
  const bankAccountNumberInput = document.getElementById('company-bank-account-number');
  const bankBranchCodeInput = document.getElementById('company-bank-branch-code');
  const bankAccountTypeInput = document.getElementById('company-bank-account-type');
  const debitOrderReferenceInput = document.getElementById('company-debit-order-reference');
  const debitOrderDayInput = document.getElementById('company-debit-order-day');
  if (nameInput) nameInput.value = company.name || '';
  if (addressInput) addressInput.value = company.address || '';
  if (phoneInput) phoneInput.value = company.phone || '';
  if (emailInput) emailInput.value = company.email || '';
  if (websiteInput) websiteInput.value = company.website || '';
  if (contactNameInput) contactNameInput.value = company.contact_name || '';
  if (contactTitleInput) contactTitleInput.value = company.contact_title || '';
  if (taglineInput) taglineInput.value = company.tagline || '';
  if (syncNotesInput) syncNotesInput.value = company.sync_notes || '';
  if (logoInput) logoInput.value = company.logo_url || '';
  if (bankNameInput) bankNameInput.value = company.bank_name || '';
  if (bankAccountNameInput) bankAccountNameInput.value = company.bank_account_name || '';
  if (bankAccountNumberInput) bankAccountNumberInput.value = company.bank_account_number || '';
  if (bankBranchCodeInput) bankBranchCodeInput.value = company.bank_branch_code || '';
  if (bankAccountTypeInput) bankAccountTypeInput.value = company.bank_account_type || '';
  if (debitOrderReferenceInput) debitOrderReferenceInput.value = company.debit_order_reference || '';
  if (debitOrderDayInput) debitOrderDayInput.value = company.debit_order_day || '';
}

function animateLiveContent(page = getCurrentPage()) {
  const section = document.getElementById(page);
  if (!section) return;
  const targets = section.querySelectorAll('.card, .admin-list li, .table tbody tr, ul li, .it-card, .operations-metric');
  targets.forEach((node, index) => {
    node.classList.remove('live-item', 'metric-spotlight');
    void node.offsetWidth;
    node.style.setProperty('--live-index', String(index));
    node.classList.add('live-item');
    if (node.classList.contains('card') || node.classList.contains('operations-metric')) {
      node.classList.add('metric-spotlight');
    }
  });
}

function renderDashboard() {
  const userCount = state.employees.length;
  const projectCount = state.projects.length;
  const salesTotal = state.invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  document.getElementById('card-users').innerText = `Users: ${userCount}`;
  document.getElementById('card-projects').innerText = `Projects: ${projectCount}`;
  document.getElementById('card-sales').innerText = `Sales: $${salesTotal.toFixed(2)}`;

  const salesByClient = state.invoices.reduce((acc, inv) => {
    const client = inv.client || 'Unknown';
    acc[client] = (acc[client] || 0) + Number(inv.amount || 0);
    return acc;
  }, {});

  const ctx = document.getElementById('sales-chart');
  if (ctx && window.Chart) {
    const labels = Object.keys(salesByClient);
    const data = Object.values(salesByClient);
    if (window.salesChart) window.salesChart.destroy();
    window.salesChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Sales by Client',
          data,
          backgroundColor: 'rgba(66, 152, 255, 0.7)',
          borderColor: 'rgba(66, 152, 255, 1)',
          borderWidth: 1
        }]
      },
      options: { responsive: true, scales: { y: { beginAtZero: true } } }
    });
  } else {
    drawBarChartFallback(ctx, Object.keys(salesByClient), Object.values(salesByClient));
  }

  const trendCanvas = document.getElementById('trend-chart');
  const trendData = state.invoices.slice(-7).map((invoice) => Number(invoice.amount || 0));
  const trendLabels = state.invoices.slice(-7).map((invoice, index) => invoice.client || `Invoice ${index + 1}`);
  drawLineChartFallback(trendCanvas, trendLabels, trendData);

  const constructionMetrics = document.getElementById('construction-metrics');
  if (constructionMetrics) {
    constructionMetrics.innerHTML = '';
    const metrics = [
      { value: state.projects.filter((item) => ['In Progress', 'Review', 'Blocked'].includes(String(item.status || ''))).length, label: 'Live delivery jobs', detail: 'Projects currently moving through execution' },
      { value: state.appointments.filter((item) => String(item.type || '').toLowerCase() === 'site visit').length, label: 'Site visits', detail: 'Tracked field appointments' },
      { value: state.quotes.length, label: 'Tender / quote records', detail: 'Commercial opportunities in the system' },
      { value: state.employees.filter((item) => ['Busy', 'Overloaded'].includes(String(item.workload || ''))).length, label: 'Busy crew members', detail: 'People nearing capacity' }
    ];
    metrics.forEach((metric) => {
      const card = document.createElement('div');
      card.className = 'operations-metric';
      card.innerHTML = `<strong>${escapeHtml(String(metric.value))}</strong><span>${escapeHtml(metric.label)}</span><small>${escapeHtml(metric.detail)}</small>`;
      constructionMetrics.appendChild(card);
    });
  }
  const businessUnitList = document.getElementById('business-unit-list');
  if (businessUnitList) {
    businessUnitList.innerHTML = '';
    [
      { title: 'Engineering delivery', detail: 'Projects, diary boards, and employee workload manage active jobs.' },
      { title: 'Commercial operations', detail: 'Clients, quotes, invoices, email campaigns, and marketing handle pipeline and revenue.' },
      { title: 'Field and office control', detail: 'IT themes, website publishing, sessions, and system health keep the platform managed.' }
    ].forEach((item) => {
      const block = document.createElement('div');
      block.className = 'published-block';
      block.innerHTML = `<strong>${escapeHtml(item.title)}</strong><div>${escapeHtml(item.detail)}</div>`;
      businessUnitList.appendChild(block);
    });
  }
}

function renderAll() {
  const page = getCurrentPage();
  if (page === 'login') return;
  renderPageDetails(page);
  renderOperationalWorkbench(page);
  if (page === 'dashboard') {
    renderDashboard();
    renderCompany();
  } else if (page === 'timeline') {
    renderTimeline();
  } else if (page === 'marketing') {
    renderMarketing();
  } else if (page === 'advertising') {
    renderAds();
  } else if (page === 'socialmedia') {
    renderSocialMedia();
    renderSocialFollowups();
  } else if (page === 'campaigns') {
    renderCampaigns();
    renderResponses();
  } else if (page === 'appointments') {
    renderAppointments();
  } else if (page === 'humanresources') {
    renderHumanResources();
  } else if (page === 'clients') {
    renderClients();
  } else if (page === 'afriscihouseplans') {
    renderAfrisciHousePlans();
  } else if (page === 'users') {
    renderUsers();
  } else if (page === 'projects') {
    renderProjects();
  } else if (page === 'employees') {
    renderEmployees();
  } else if (page === 'finance') {
    renderFinanceOverview();
    renderQuotes();
    renderInvoices();
    renderPayrollRuns();
    renderDebitOrders();
    renderFinanceGrowth();
  } else if (page === 'online-store') {
    renderOnlineStore();
  } else if (page === 'settings') {
    renderCompany();
  } else if (page === 'it-control') {
    renderITControl();
  }
  showRoleControls();
  animateLiveContent(page);
  postActivity(`render:${page}`);
}

(function init() {
  applyManagedAppearance(getDefaultITContent());
  setPageChrome();
  hydrateLoginApiRoot();
  bindIfExists('login-form', 'onsubmit', login);
  bindIfExists('register-form', 'onsubmit', registerUser);
  bindIfExists('timeline-form', 'onsubmit', submitTimelinePost);
  bindIfExists('marketing-form', 'onsubmit', submitMarketing);
  bindIfExists('advertising-form', 'onsubmit', submitAdvertising);
  bindIfExists('socialmedia-form', 'onsubmit', submitSocialMedia);
  bindIfExists('it-content-form', 'onsubmit', submitITContent);
  bindIfExists('it-block-form', 'onsubmit', submitITBlock);
  bindIfExists('website-section-form', 'onsubmit', submitWebsiteSection);
  bindIfExists('project-form', 'onsubmit', submitProject);
  bindIfExists('employee-form', 'onsubmit', submitEmployee);
  bindIfExists('campaign-form', 'onsubmit', submitCampaign);
  bindIfExists('campaign-config-form', 'onsubmit', submitCampaignConfig);
  bindIfExists('appointment-form', 'onsubmit', submitAppointment);
  bindIfExists('hr-form', 'onsubmit', submitHumanResource);
  bindIfExists('client-form', 'onsubmit', submitClient);
  bindIfExists('afriscihouseplans-form', 'onsubmit', submitAfrisciHousePlans);
  bindIfExists('user-form', 'onsubmit', submitUser);
  bindIfExists('online-store-form', 'onsubmit', submitOnlineStoreItem);
  bindIfExists('quote-form', 'onsubmit', submitQuote);
  bindIfExists('invoice-form', 'onsubmit', submitInvoice);
  bindIfExists('payroll-form', 'onsubmit', submitPayrollRun);
  bindIfExists('debit-order-form', 'onsubmit', submitDebitOrder);
  bindIfExists('socialfollowup-form', 'onsubmit', submitSocialFollowup);
  bindIfExists('company-form', 'onsubmit', submitCompany);
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.onclick = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
      const currentIndex = THEME_OPTIONS.indexOf(currentTheme);
      const nextTheme = THEME_OPTIONS[(currentIndex + 1) % THEME_OPTIONS.length] || 'light';
      state.itcontent = { ...(state.itcontent || getDefaultITContent()), theme: nextTheme };
      applyManagedAppearance(state.itcontent);
    };
  }
  const itUploadBtn = document.getElementById('it-upload-btn');
  if (itUploadBtn) {
    itUploadBtn.dataset.mutation = 'true';
    itUploadBtn.onclick = uploadITMedia;
  }
  const usernameInput = document.getElementById('username');
  if (usernameInput) {
    usernameInput.addEventListener('input', syncApiRootLoginVisibility);
    usernameInput.addEventListener('change', syncApiRootLoginVisibility);
  }
  const registerToggleBtn = document.getElementById('register-toggle-btn');
  if (registerToggleBtn) {
    registerToggleBtn.onclick = () => toggleRegisterPanel();
  }
  toggleRegisterPanel(false);
  syncApiRootLoginVisibility();
  const quoteList = document.getElementById('quote-list');
  if (quoteList) quoteList.innerHTML = '';
  const invoiceList = document.getElementById('invoice-list');
  if (invoiceList) invoiceList.innerHTML = '';

  history.replaceState(null, '', window.location.pathname);

  (async () => {
    await restoreSession();
    if (state.user) {
      setHidden('login', true);
      setHidden('app-shell', false);
      renderActiveUserProfile();
      await fetchAllData();
      renderAll();
      setInterval(() => {
        if (state.user) {
          postActivity('heartbeat');
        }
      }, 30000);
    } else {
      setHidden('login', false);
      setHidden('app-shell', true);
      renderActiveUserProfile();
    }
  })();

  window.addEventListener('popstate', () => {
    if (!state.user) {
      setHidden('login', false);
      setHidden('app-shell', true);
      return;
    }
    window.location.href = `${getDefaultLandingPage()}.html`;
  });
})();
