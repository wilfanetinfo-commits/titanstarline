/* ══ PRODUCT DATA — Edit freely ══════════════════
   To add a product: copy one object, change values.
   Categories: instock | soon
   Set inStock:false for products that are currently
   out of stock — they render dimmed with a disabled
   "add to enquiry" button. `img` is a photo; swap in
   real species photography as it becomes available.
   ════════════════════════════════════════════════ */
const PLACEHOLDER_PHOTO = "assets/placeholder-photo.jpg";

/* == PHOTO CAROUSEL DATA -- each image stored once, rows built by JS == */
const TILE_TRAWLER = "assets/tile-trawler.jpg";
const TILE_MACKEREL = "assets/tile-mackerel.jpg";
const TILE_BOX1 = "assets/tile-box1.jpg";
const TILE_BOX2 = "assets/tile-box2.jpg";

/* The 4 scrolling "journey" photos are admin-editable (Site Admin →
   Site Photos → Journey Strip). Labels/alt text stay fixed since they
   describe a fixed 4-step story; only the photo in each step swaps.
   JOURNEY_KEYS is the order in which uploaded replacements are stored
   (in ADMIN_DATA / Firestore settings) and matched back to a slot. */
const JOURNEY_KEYS = ['journeyImg1', 'journeyImg2', 'journeyImg3', 'journeyImg4'];
const DEFAULT_PHOTO_TILES = [
  { img: TILE_TRAWLER,  alt: "Fishing trawler hauling a net of mackerel", label: "1. Caught at Sea — Pacific Ocean Trawlers" },
  { img: TILE_MACKEREL, alt: "Fresh mackerel on ice", label: "2. Graded AAA on Ice" },
  { img: TILE_BOX1,     alt: "Titanstarline branded mackerel carton", label: "3. Sealed in Branded Cartons" },
  { img: TILE_BOX2,     alt: "Titanstarline product carton detail", label: "4. Ready for Export – Held at –18°C" },
];

// Returns the tile list with any admin-uploaded photos swapped in,
// checking (in priority order) the live Firebase settings snapshot,
// then this browser's local admin data, then the built-in defaults.
function getPhotoTiles(overrideSource) {
  const source = overrideSource || ADMIN_DATA || {};
  return DEFAULT_PHOTO_TILES.map((tile, i) => {
    const key = JOURNEY_KEYS[i];
    return source[key] ? { ...tile, img: source[key] } : tile;
  });
}

function renderPhotoWall(overrideSource) {
  const tiles = getPhotoTiles(overrideSource);
  const tileHtml = t => `
    <div class="pw-tile"><img src="${t.img}" alt="${t.alt}" loading="lazy"/><div class="pw-label">${t.label}</div></div>`;
  document.getElementById('pwRowLeft').innerHTML  = [...tiles, ...tiles].map(tileHtml).join('');
}
const DEFAULT_PRODUCTS = [
  { name:"Whole Frozen Mackerel", img:"assets/mackerel-product.jpg", cat:"instock", inStock:true,  badge:"In Stock — Grade AAA", badgeClass:"p-tag-fresh", price:"Container Pricing", unit:"min. 1 x 28MT", desc:"Grade AAA whole frozen mackerel, 300–500g size range, sourced from the Pacific Ocean. Packed 10kg net weight per carton, kept at –18°C or below." },
  { name:"Yellowfin Tuna",        img:PLACEHOLDER_PHOTO, cat:"soon", inStock:false, badge:"Coming Soon", badgeClass:"p-tag-soon", price:"—", unit:"TBC", desc:"Currently out of stock. Enquire to be notified when this product becomes available." },
  { name:"King Prawns",           img:PLACEHOLDER_PHOTO, cat:"soon", inStock:false, badge:"Coming Soon", badgeClass:"p-tag-soon", price:"—", unit:"TBC", desc:"Currently out of stock. Enquire to be notified when this product becomes available." },
  { name:"Red Snapper",           img:PLACEHOLDER_PHOTO, cat:"soon", inStock:false, badge:"Coming Soon", badgeClass:"p-tag-soon", price:"—", unit:"TBC", desc:"Currently out of stock. Enquire to be notified when this product becomes available." },
  { name:"Squid",                 img:PLACEHOLDER_PHOTO, cat:"soon", inStock:false, badge:"Coming Soon", badgeClass:"p-tag-soon", price:"—", unit:"TBC", desc:"Currently out of stock. Enquire to be notified when this product becomes available." },
];

/* ══════════════════════════════════════════════════
   DATA SOURCE — Firebase Firestore when configured
   (real-time, synced across every visitor and device),
   otherwise falls back to this browser's localStorage
   exactly as before. See the <script type="module">
   block near the top of <head> to add your Firebase
   config and switch this on.
   ══════════════════════════════════════════════════ */
const ADMIN_KEY = 'titanstarline_admin_v1';
function loadAdminData() {
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function saveAdminData(data) {
  try { localStorage.setItem(ADMIN_KEY, JSON.stringify(data)); return true; }
  catch (e) { alert('Could not save — your browser storage may be full or disabled.'); return false; }
}
let ADMIN_DATA = loadAdminData();
let PRODUCTS = (ADMIN_DATA && ADMIN_DATA.products) ? ADMIN_DATA.products : DEFAULT_PRODUCTS;
let USING_FIREBASE = false;

/* ══ ENGAGEMENT TRACKING ═══════════════════════════
   Fires on key interactions (see calls below). Writes
   to Firestore ("analyticsEvents") when connected; else
   falls back to a simple localStorage counter so the
   Reports tab still shows something useful offline. ═ */
/* ══ HTML ESCAPING ═══════════════════════════════
   Anything that came from a form (wholesale quotes,
   general enquiries) or the database is untrusted and
   must be escaped before being inserted via innerHTML —
   otherwise a submitted "company name" of e.g.
   <img src=x onerror=...> would execute in the admin's
   browser when viewed in Reports. Always wrap dynamic
   text in esc() before interpolating into a template. */
function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const EVENT_COUNTS_KEY = 'titanstarline_event_counts';
function trackEvent(name, meta) {
  if (window.fb && window.fb.configured) {
    window.fb.logEvent(name, meta || null).catch(() => {});
    return;
  }
  try {
    const counts = JSON.parse(localStorage.getItem(EVENT_COUNTS_KEY) || '{}');
    counts[name] = (counts[name] || 0) + 1;
    localStorage.setItem(EVENT_COUNTS_KEY, JSON.stringify(counts));
  } catch (e) {}
}
// Log the page view once Firebase has had a chance to finish connecting
// (or immediately, to the local fallback, if it's not configured).
if (window.__firebaseReady) trackEvent('page_view');
else window.addEventListener('firebase-ready', () => trackEvent('page_view'), { once: true });
let adminUser = null; // set when Firebase Auth confirms a logged-in staff account

function applyAdminImages() {
  if (!ADMIN_DATA) return;
  if (ADMIN_DATA.logoImg) {
    ['navLogoImg', 'footerLogoImg'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.src = ADMIN_DATA.logoImg;
    });
  }
  renderPhotoWall(ADMIN_DATA);
}
applyAdminImages();

/* ══ FIREBASE BOOT — safe regardless of script load order ══ */
/* ══ REPORTS DATA (populated live once Firebase connects) ══ */
let QUOTES_DATA = [];
let ENQUIRIES_DATA = [];
let EVENTS_DATA = [];
let firstQuotesLoad = true;
let firstEnquiriesLoad = true;

function bumpReportsBadge() {
  const badge = document.getElementById('reportsBadge');
  if (!badge) return;
  const panelOpen = document.getElementById('adminPanel').style.display === 'flex';
  const reportsTabOpen = panelOpen && document.getElementById('adminTabReports').style.display !== 'none';
  if (reportsTabOpen) return; // already looking at it
  const n = (parseInt(badge.textContent, 10) || 0) + 1;
  badge.textContent = n;
  badge.style.display = 'inline-block';
}

function bootFirebase() {
  if (!window.fb || !window.fb.configured) {
    console.info('Firebase not configured yet — running in local-only mode. See <head> for setup.');
    return;
  }
  USING_FIREBASE = true;
  window.fb.subscribeProducts(items => {
    if (items.length) { PRODUCTS = items; renderProducts(currentFilter); }
  });
  window.fb.subscribeSettings(settings => {
    if (settings.logoImg) {
      ['navLogoImg', 'footerLogoImg'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.src = settings.logoImg;
      });
    }
    renderPhotoWall(settings);
  });
  window.fb.onAuthChange(user => { adminUser = user; });

  // Live reports data — kept warm in the background so the "new lead"
  // badge works even when the admin panel isn't open.
  window.fb.subscribeLeads('wholesaleQuotes', items => {
    if (!firstQuotesLoad && items.length > QUOTES_DATA.length) bumpReportsBadge();
    firstQuotesLoad = false;
    QUOTES_DATA = items;
    if (document.getElementById('adminTabReports').style.display !== 'none') renderReportsTab();
  });
  window.fb.subscribeLeads('generalEnquiries', items => {
    if (!firstEnquiriesLoad && items.length > ENQUIRIES_DATA.length) bumpReportsBadge();
    firstEnquiriesLoad = false;
    ENQUIRIES_DATA = items;
    if (document.getElementById('adminTabReports').style.display !== 'none') renderReportsTab();
  });
  window.fb.subscribeEvents(items => {
    EVENTS_DATA = items;
    if (document.getElementById('adminTabReports').style.display !== 'none') renderReportsTab();
  });
}
if (window.__firebaseReady) bootFirebase();
else window.addEventListener('firebase-ready', bootFirebase);

function renderProducts(cat = 'all') {
  const grid = document.getElementById('productsGrid');
  const filtered = cat === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.cat === cat);
  grid.innerHTML = filtered.map(p => `
    <div class="p-card reveal ${p.inStock ? '' : 'oos'}">
      <div class="p-thumb">
        ${p.badge ? `<div class="p-badge ${p.badgeClass}">${esc(p.badge)}</div>` : ''}
        <img src="${p.img}" alt="${esc(p.name)}" class="p-thumb-img"/>
      </div>
      <div class="p-body">
        <div class="p-name">${esc(p.name)}</div>
        <div class="p-desc">${esc(p.desc)}</div>
        <div class="p-foot">
          <div class="p-price">${esc(p.price)} <small>${esc(p.unit)}</small></div>
          <button class="p-add" onclick="${p.inStock ? `addToEnquiry('${esc(p.name).replace(/'/g, "\\'")}')` : ''}" title="${p.inStock ? 'Add to enquiry' : 'Out of stock'}" ${p.inStock ? '' : 'disabled'}>+</button>
        </div>
      </div>
    </div>`).join('');
  observeAll();
}

function addToEnquiry(name) {
  document.getElementById('wq-volume')?.focus();
  document.getElementById('wholesale').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Filter buttons
let currentFilter = 'all';
document.getElementById('filterBar').addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = btn.dataset.cat;
  renderProducts(currentFilter);
});

/* ══ NAV SCROLL ══════════════════════════════════ */
const navEl = document.getElementById('nav');
window.addEventListener('scroll', () => navEl.classList.toggle('stuck', scrollY > 60));

/* ══ SCROLLSPY — highlight current section in nav ═ */
const spySections = ['hero','features','products','process','trust','wholesale','contact']
  .map(id => document.getElementById(id)).filter(Boolean);
const spyLinks = document.querySelectorAll('.nav-links a, .dot-nav a');
function updateSpy() {
  let current = spySections[0]?.id;
  const pos = scrollY + window.innerHeight * 0.35;
  for (const sec of spySections) {
    if (sec.offsetTop <= pos) current = sec.id;
  }
  spyLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
}
window.addEventListener('scroll', updateSpy);
updateSpy();

/* ══ MOBILE MENU ═════════════════════════════════ */
function openMob() { document.getElementById('mobMenu').classList.add('open'); }
function closeMob() { document.getElementById('mobMenu').classList.remove('open'); }

/* ══ THEME TOGGLE (light / dark) ═══════════════════
   Saved to localStorage so it persists on return visits.
   Defaults to light — the site's primary look. ══════ */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('titanstarline_theme', theme); } catch (e) {}
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}
(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('titanstarline_theme'); } catch (e) {}
  if (saved === 'dark') applyTheme('dark');
})();

/* ══ REVEAL ON SCROLL ════════════════════════════ */
function observeAll() {
  document.querySelectorAll('.reveal:not([data-obs]), .reveal-left:not([data-obs])').forEach((el, i) => {
    el.setAttribute('data-obs','1');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setTimeout(() => el.classList.add('in'), i % 5 * 90); io.disconnect(); }
    }, { threshold: 0.1 });
    io.observe(el);
  });
}

/* ══ FORM SUBMIT ══════════════════════════════════
   Writes to Firestore ("generalEnquiries" / "wholesaleQuotes")
   when Firebase is configured, so submissions land in your
   Firebase Console instead of vanishing. Without Firebase
   configured, forms still show the confirmation UI but the
   data isn't sent anywhere — connect Firebase to fix that. */
async function submitOrder() {
  const name = document.getElementById('fn').value.trim();
  const email = document.getElementById('em').value.trim();
  if (!name || !email) { alert('Please enter your name and email address.'); return; }

  const lead = {
    firstName: name,
    lastName: document.getElementById('ln').value.trim(),
    email,
    phone: document.getElementById('ph').value.trim(),
    enquiryType: document.getElementById('ot').value,
    message: document.getElementById('msg').value.trim(),
  };
  if (window.fb && window.fb.configured) {
    try { await window.fb.submitLead('generalEnquiries', lead); }
    catch (err) { console.error('Could not save enquiry to Firebase:', err); }
  }

  document.getElementById('generalThanksName').textContent = `, ${name}`;
  document.getElementById('generalForm').style.display = 'none';
  document.getElementById('generalThanks').style.display = 'block';
  trackEvent('general_form_submit');
}

/* ══ WHOLESALE QUOTE FORM SUBMIT ══════════════════ */
async function submitWholesale() {
  const required = {
    'Company / Business Name': 'wq-company',
    'Contact Person Name': 'wq-contact',
    'Phone Number / WhatsApp': 'wq-phone',
    'Target Market / Country': 'wq-market',
    'Requested Order Volume': 'wq-volume',
  };
  for (const [label, id] of Object.entries(required)) {
    if (!document.getElementById(id).value.trim()) {
      alert(`Please fill in: ${label}`);
      return;
    }
  }
  const pack15 = document.getElementById('wq-pack15').checked;
  const pack20 = document.getElementById('wq-pack20').checked;
  if (!pack15 && !pack20) { alert('Please select at least one preferred packaging option.'); return; }

  const lead = {
    company: document.getElementById('wq-company').value.trim(),
    contactPerson: document.getElementById('wq-contact').value.trim(),
    phone: document.getElementById('wq-phone').value.trim(),
    targetMarket: document.getElementById('wq-market').value.trim(),
    volume: document.getElementById('wq-volume').value.trim(),
    packaging: [pack15 ? '15kg' : null, pack20 ? '20kg' : null].filter(Boolean),
    notes: document.getElementById('wq-notes').value.trim(),
  };
  if (window.fb && window.fb.configured) {
    try { await window.fb.submitLead('wholesaleQuotes', lead); }
    catch (err) { console.error('Could not save wholesale quote to Firebase:', err); }
  }

  document.getElementById('wholesaleForm').style.display = 'none';
  document.getElementById('wholesaleThanks').style.display = 'block';
  document.getElementById('wholesaleThanks').scrollIntoView({ behavior: 'smooth', block: 'center' });
  trackEvent('wholesale_form_submit');
}

/* ══════════════════════════════════════════════════
   ADMIN PANEL LOGIC
   Without Firebase configured: a plain password check
   (change ADMIN_PASSWORD below). This runs in the
   visitor's browser, so anyone who views page source
   can read it — fine for keeping casual visitors out,
   NOT real security.
   With Firebase configured: real email/password login
   via Firebase Authentication instead — create a staff
   user under Firebase Console → Authentication → Users.
   ══════════════════════════════════════════════════ */
const DEFAULT_ADMIN_PASSWORD = "titanstarline2026"; // starting password — change it from Site Admin → Account
// Once the admin sets their own password (Account tab), it's stored in
// ADMIN_DATA.adminPassword and this default is no longer used.
function getLocalAdminPassword() {
  return (ADMIN_DATA && ADMIN_DATA.adminPassword) || DEFAULT_ADMIN_PASSWORD;
}
let adminWorkingData = null; // draft copy edited in the panel, only saved on "Save & Publish"

function openAdminLogin() {
  const usingFB = window.fb && window.fb.configured;
  document.getElementById('adminEmailField').style.display = usingFB ? 'block' : 'none';
  document.getElementById('adminLoginNote').textContent = usingFB
    ? 'Log in with the staff account you created in Firebase Authentication.'
    : 'Manage product listings and site photos. This uses a simple shared password — connect Firebase for real per-person logins.';
  document.getElementById('adminLoginModal').style.display = 'flex';
  document.getElementById('adminLoginError').style.display = 'none';
  document.getElementById('adminPass').value = '';
}
function closeAdminLogin() { document.getElementById('adminLoginModal').style.display = 'none'; }

async function tryAdminLogin() {
  const pass = document.getElementById('adminPass').value;
  const errEl = document.getElementById('adminLoginError');
  if (window.fb && window.fb.configured) {
    const email = document.getElementById('adminEmail').value.trim();
    try {
      await window.fb.signIn(email, pass);
      closeAdminLogin();
      openAdminPanel();
    } catch (err) {
      errEl.textContent = 'Login failed: ' + (err.message || 'check your email and password.');
      errEl.style.display = 'block';
    }
    return;
  }
  // Local fallback (no Firebase configured)
  if (pass === getLocalAdminPassword()) {
    closeAdminLogin();
    openAdminPanel();
  } else {
    errEl.textContent = 'Incorrect password.';
    errEl.style.display = 'block';
  }
}

/* ══ ACCOUNT TAB — change the admin login password ══
   Local mode: the new password replaces DEFAULT_ADMIN_PASSWORD
   and is saved to this browser's localStorage immediately (not
   part of the "Save & Publish" batch — a security setting like
   this shouldn't be discardable/lost).
   Firebase mode: uses Firebase Auth's real password-change flow,
   which requires re-entering the current password first. ══ */
async function adminChangePassword() {
  const current = document.getElementById('acctCurrentPass').value;
  const next = document.getElementById('acctNewPass').value;
  const confirmVal = document.getElementById('acctConfirmPass').value;

  if (!next || next.length < 8) {
    return showAcctStatus('New password must be at least 8 characters.', true);
  }
  if (next !== confirmVal) {
    return showAcctStatus('New password and confirmation don\'t match.', true);
  }
  if (!current) {
    return showAcctStatus('Enter your current password to confirm.', true);
  }

  if (window.fb && window.fb.configured) {
    try {
      await window.fb.changePassword(current, next);
      showAcctStatus('Password updated — use it next time you log in.', false);
      clearAcctFields();
    } catch (err) {
      showAcctStatus('Could not update password: ' + (err.message || 'check your current password.'), true);
    }
    return;
  }

  if (current !== getLocalAdminPassword()) {
    return showAcctStatus('Current password is incorrect.', true);
  }
  ADMIN_DATA = ADMIN_DATA || {};
  ADMIN_DATA.adminPassword = next;
  if (!saveAdminData(ADMIN_DATA)) return;
  showAcctStatus('Password updated for this browser — use it next time you log in.', false);
  clearAcctFields();
}
function clearAcctFields() {
  ['acctCurrentPass', 'acctNewPass', 'acctConfirmPass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}
function showAcctStatus(message, isError) {
  const el = document.getElementById('acctPassStatus');
  if (!el) return;
  el.textContent = message;
  el.style.color = isError ? '#e0245e' : '#1a9c5e';
  el.style.display = 'block';
}

function openAdminPanel() {
  adminWorkingData = {
    products: JSON.parse(JSON.stringify(PRODUCTS)),
    logoImg: (ADMIN_DATA && ADMIN_DATA.logoImg) || null,
  };
  JOURNEY_KEYS.forEach((key, i) => {
    adminWorkingData[key] = (ADMIN_DATA && ADMIN_DATA[key]) || null;
  });
  renderAdminProductsList();
  const logoPrev = document.getElementById('adminLogoPreview');
  logoPrev.src = adminWorkingData.logoImg || document.getElementById('navLogoImg').src;
  refreshJourneyPreviews();
  document.getElementById('adminPanel').style.display = 'flex';
}
// Fills the 4 "Journey Strip" preview thumbnails in the admin panel
// with either the admin's uploaded photo or the built-in default.
function refreshJourneyPreviews() {
  JOURNEY_KEYS.forEach((key, i) => {
    const el = document.getElementById('adminJourneyPreview' + (i + 1));
    if (el) el.src = adminWorkingData[key] || DEFAULT_PHOTO_TILES[i].img;
  });
}
function closeAdminPanel() { document.getElementById('adminPanel').style.display = 'none'; }

function switchAdminTab(tab) {
  document.getElementById('adminTabProducts').style.display = tab === 'products' ? 'block' : 'none';
  document.getElementById('adminTabImages').style.display = tab === 'images' ? 'block' : 'none';
  document.getElementById('adminTabReports').style.display = tab === 'reports' ? 'block' : 'none';
  document.getElementById('adminTabAccount').style.display = tab === 'account' ? 'block' : 'none';
  document.getElementById('tabBtnProducts').classList.toggle('active', tab === 'products');
  document.getElementById('tabBtnImages').classList.toggle('active', tab === 'images');
  document.getElementById('tabBtnReports').classList.toggle('active', tab === 'reports');
  document.getElementById('tabBtnAccount').classList.toggle('active', tab === 'account');
  if (tab === 'account') {
    const usingFB = window.fb && window.fb.configured;
    document.getElementById('acctFirebaseNote').style.display = usingFB ? 'block' : 'none';
    document.getElementById('acctLocalNote').style.display = usingFB ? 'none' : 'block';
  }
  // Reports and Account are immediate-action tabs — the Save/Export/Reset
  // bar underneath only applies to Products & Photos.
  document.getElementById('adminActionsBar').style.display = (tab === 'reports' || tab === 'account') ? 'none' : 'flex';
  if (tab === 'reports') {
    document.getElementById('reportsBadge').style.display = 'none';
    renderReportsTab();
  }
}

/* ══ REPORTS TAB — engagement stats + live lead lists ══ */
const EVENT_LABELS = {
  page_view: 'Page Views',
  whatsapp_click: 'WhatsApp Clicks',
  cta_browse_products: '"Browse Products" Clicks',
  cta_get_quote: '"Get a Bulk Quote" Clicks',
  wholesale_form_start: 'Quote Forms Started',
  wholesale_form_submit: 'Quote Forms Submitted',
  general_form_submit: 'Enquiries Submitted',
};

function fmtTimestamp(ts) {
  try {
    const d = ts && ts.toDate ? ts.toDate() : (ts ? new Date(ts) : null);
    if (!d) return 'Just now';
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function waForwardLink(title, lines) {
  const text = encodeURIComponent(`*${title}*\n` + lines.filter(Boolean).join('\n'));
  return `https://wa.me/233248811561?text=${text}`;
}

function renderReportsTab() {
  const configured = !!(window.fb && window.fb.configured);
  document.getElementById('reportsFirebaseNote').style.display = configured ? 'none' : 'block';

  // Engagement stats — from Firestore if connected, else the local fallback counter
  let counts = {};
  if (configured) {
    EVENTS_DATA.forEach(e => { counts[e.event] = (counts[e.event] || 0) + 1; });
  } else {
    try { counts = JSON.parse(localStorage.getItem(EVENT_COUNTS_KEY) || '{}'); } catch (e) {}
  }
  const statGrid = document.getElementById('engagementStats');
  const knownKeys = Object.keys(EVENT_LABELS);
  statGrid.innerHTML = knownKeys.map(k => `
    <div class="admin-stat-card"><div class="num">${counts[k] || 0}</div><div class="lbl">${EVENT_LABELS[k]}</div></div>
  `).join('');

  // Wholesale quotes
  document.getElementById('quoteCount').textContent = configured ? `(${QUOTES_DATA.length})` : '';
  const quotesList = document.getElementById('quotesList');
  if (!configured) {
    quotesList.innerHTML = '<div class="admin-empty">Connect Firebase to start collecting quote requests here.</div>';
  } else if (!QUOTES_DATA.length) {
    quotesList.innerHTML = '<div class="admin-empty">No wholesale quote requests yet.</div>';
  } else {
    quotesList.innerHTML = QUOTES_DATA.map(q => `
      <div class="admin-report-card">
        <div class="arc-top"><span class="arc-name">${esc(q.company) || 'Unknown company'}</span><span class="arc-time">${fmtTimestamp(q.submittedAt)}</span></div>
        <div class="arc-row">Contact: ${esc(q.contactPerson) || '—'} · ${esc(q.phone) || '—'}</div>
        <div class="arc-row">Market: ${esc(q.targetMarket) || '—'} · Volume: ${esc(q.volume) || '—'}</div>
        <div class="arc-row">Packaging: ${esc((q.packaging || []).join(', ')) || '—'}</div>
        ${q.notes ? `<div class="arc-row">Notes: ${esc(q.notes)}</div>` : ''}
        <div class="arc-actions">
          <a class="arc-wa" target="_blank" href="${waForwardLink('New Wholesale Quote Request', [
            `Company: ${q.company || '—'}`, `Contact: ${q.contactPerson || '—'} (${q.phone || '—'})`,
            `Market: ${q.targetMarket || '—'}`, `Volume: ${q.volume || '—'}`,
            `Packaging: ${(q.packaging || []).join(', ') || '—'}`, q.notes ? `Notes: ${q.notes}` : ''
          ])}"><svg class="icon"><use href="#i-chat"/></svg> Notify via WhatsApp</a>
          <button class="arc-del" onclick="adminDeleteLead('wholesaleQuotes','${esc(q.id)}')"><svg class="icon"><use href="#i-close"/></svg> Delete</button>
        </div>
      </div>
    `).join('');
  }

  // General enquiries
  document.getElementById('enquiryCount').textContent = configured ? `(${ENQUIRIES_DATA.length})` : '';
  const enqList = document.getElementById('enquiriesList');
  if (!configured) {
    enqList.innerHTML = '<div class="admin-empty">Connect Firebase to start collecting general enquiries here.</div>';
  } else if (!ENQUIRIES_DATA.length) {
    enqList.innerHTML = '<div class="admin-empty">No general enquiries yet.</div>';
  } else {
    enqList.innerHTML = ENQUIRIES_DATA.map(q => `
      <div class="admin-report-card">
        <div class="arc-top"><span class="arc-name">${esc(q.firstName)} ${esc(q.lastName)}</span><span class="arc-time">${fmtTimestamp(q.submittedAt)}</span></div>
        <div class="arc-row">${esc(q.email) || '—'} · ${esc(q.phone) || '—'}</div>
        <div class="arc-row">Type: ${esc(q.enquiryType) || 'General Enquiry'}</div>
        ${q.message ? `<div class="arc-row">Message: ${esc(q.message)}</div>` : ''}
        <div class="arc-actions">
          <a class="arc-wa" target="_blank" href="${waForwardLink('New Website Enquiry', [
            `From: ${q.firstName || ''} ${q.lastName || ''}`, `Contact: ${q.email || '—'} / ${q.phone || '—'}`,
            `Type: ${q.enquiryType || 'General Enquiry'}`, q.message ? `Message: ${q.message}` : ''
          ])}"><svg class="icon"><use href="#i-chat"/></svg> Notify via WhatsApp</a>
          <button class="arc-del" onclick="adminDeleteLead('generalEnquiries','${esc(q.id)}')"><svg class="icon"><use href="#i-close"/></svg> Delete</button>
        </div>
      </div>
    `).join('');
  }
}

async function adminDeleteLead(colName, id) {
  if (!confirm('Delete this entry? This cannot be undone.')) return;
  try { await window.fb.deleteLead(colName, id); }
  catch (err) { alert('Could not delete: ' + err.message); }
}

function renderAdminProductsList() {
  const list = document.getElementById('adminProductsList');
  list.innerHTML = adminWorkingData.products.map((p, i) => `
    <div class="admin-product-row">
      <button class="admin-remove-btn" onclick="adminRemoveProduct(${i})">Remove</button>
      <div class="form-row">
        <div><label>Name</label><input value="${esc(p.name)}" onchange="adminUpdateProduct(${i},'name',this.value)"/></div>
        <div><label>Status</label>
          <select onchange="adminUpdateProduct(${i},'inStock',this.value === 'true')">
            <option value="true" ${p.inStock ? 'selected' : ''}>In Stock</option>
            <option value="false" ${!p.inStock ? 'selected' : ''}>Coming Soon / Out of Stock</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div><label>Price</label><input value="${esc(p.price)}" onchange="adminUpdateProduct(${i},'price',this.value)"/></div>
        <div><label>Unit / Note</label><input value="${esc(p.unit)}" onchange="adminUpdateProduct(${i},'unit',this.value)"/></div>
      </div>
      <label>Description</label>
      <textarea onchange="adminUpdateProduct(${i},'desc',this.value)">${esc(p.desc)}</textarea>
      <label style="margin-top:12px;">Photo</label>
      <input type="file" accept="image/*" onchange="adminUploadProductImage(event, ${i})"/>
      <img src="${p.img}" class="admin-img-preview" style="max-height:80px;"/>
    </div>
  `).join('');
}

function adminUpdateProduct(i, field, value) {
  adminWorkingData.products[i][field] = value;
  if (field === 'inStock') {
    adminWorkingData.products[i].badge = value ? 'In Stock' : 'Coming Soon';
    adminWorkingData.products[i].badgeClass = value ? 'p-tag-fresh' : 'p-tag-soon';
    adminWorkingData.products[i].cat = value ? 'instock' : 'soon';
  }
}
function adminRemoveProduct(i) {
  const removed = adminWorkingData.products[i];
  if (removed.id) {
    adminWorkingData.deletedIds = adminWorkingData.deletedIds || [];
    adminWorkingData.deletedIds.push(removed.id);
  }
  adminWorkingData.products.splice(i, 1);
  renderAdminProductsList();
}
function adminAddProduct() {
  adminWorkingData.products.push({
    name: 'New Product', img: PLACEHOLDER_PHOTO, cat: 'soon', inStock: false,
    badge: 'Coming Soon', badgeClass: 'p-tag-soon', price: '—', unit: 'TBC',
    desc: 'Describe this product here.'
  });
  renderAdminProductsList();
}
async function adminUploadProductImage(event, i) {
  const file = event.target.files[0];
  if (!file) return;
  if (window.fb && window.fb.configured) {
    try {
      adminWorkingData.products[i].img = await window.fb.uploadImage(file, 'products/');
      renderAdminProductsList();
    } catch (err) { alert('Upload failed: ' + err.message); }
    return;
  }
  const reader = new FileReader();
  reader.onload = e => {
    adminWorkingData.products[i].img = e.target.result;
    renderAdminProductsList();
  };
  reader.readAsDataURL(file);
}
async function adminUploadImage(event, key, previewId) {
  const file = event.target.files[0];
  if (!file) return;
  previewId = previewId || 'adminLogoPreview';
  if (window.fb && window.fb.configured) {
    try {
      adminWorkingData[key] = await window.fb.uploadImage(file, 'site/' + key + '_');
      document.getElementById(previewId).src = adminWorkingData[key];
    } catch (err) { alert('Upload failed: ' + err.message); }
    return;
  }
  const reader = new FileReader();
  reader.onload = e => {
    adminWorkingData[key] = e.target.result;
    document.getElementById(previewId).src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function adminSave() {
  if (window.fb && window.fb.configured) {
    if (!adminUser) { alert('You were logged out — please log in again before saving.'); return; }
    try {
      // Write every product (updates existing docs by id, creates new ones)
      for (const p of adminWorkingData.products) {
        const { id, ...data } = p;
        await window.fb.saveProduct(id || null, data);
      }
      // Delete any removed while editing
      for (const id of (adminWorkingData.deletedIds || [])) {
        await window.fb.deleteProduct(id);
      }
      const settingsToSave = { logoImg: adminWorkingData.logoImg || null };
      JOURNEY_KEYS.forEach(key => { settingsToSave[key] = adminWorkingData[key] || null; });
      await window.fb.saveSettings(settingsToSave);
      closeAdminPanel();
      alert('Saved to Firebase — this is now live for every visitor.');
    } catch (err) {
      alert('Save failed: ' + err.message);
    }
    return;
  }
  // Local fallback (no Firebase configured)
  ADMIN_DATA = adminWorkingData;
  if (!saveAdminData(ADMIN_DATA)) return;
  PRODUCTS = ADMIN_DATA.products;
  applyAdminImages();
  renderProducts();
  closeAdminPanel();
  alert('Saved to this browser. Changes are now live on the page — but only here, on this device/browser.');
}

function adminExport() {
  const blob = new Blob([JSON.stringify(adminWorkingData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'titanstarline-site-data.json';
  a.click();
  URL.revokeObjectURL(url);
}
function adminImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      adminWorkingData = JSON.parse(e.target.result);
      renderAdminProductsList();
      document.getElementById('adminLogoPreview').src = adminWorkingData.logoImg || document.getElementById('navLogoImg').src;
      refreshJourneyPreviews();
      alert('Backup loaded — click "Save & Publish" to apply it.');
    } catch (err) {
      alert('That file could not be read as a valid backup.');
    }
  };
  reader.readAsText(file);
}
function adminReset() {
  if (window.fb && window.fb.configured) {
    alert('You\'re connected to Firebase, which is the real source of truth — there\'s no local cache to reset here. To restore defaults, edit or delete documents directly in the Firebase Console.');
    return;
  }
  if (!confirm('Reset all products and photos back to the defaults built into this file? This cannot be undone.')) return;
  localStorage.removeItem(ADMIN_KEY);
  ADMIN_DATA = null;
  PRODUCTS = DEFAULT_PRODUCTS;
  location.reload();
}

/* ══ INIT ════════════════════════════════════════
   renderPhotoWall() was already called once above (from
   applyAdminImages(), and again from the Firebase settings
   listener once it connects) so any admin-uploaded journey
   photos are already showing — this call is only the
   fallback for the fully-default, no-admin-data case. */
renderProducts();
if (!ADMIN_DATA) renderPhotoWall();
observeAll();
