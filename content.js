function text(el) { return (el && el.textContent || '').trim(); }
function q(sel) { return document.querySelector(sel); }
function qa(sel) { return Array.from(document.querySelectorAll(sel)); }

function guessRole() {
  // Common title headers
  const candidates = [
    'h1.top-card-layout__title',
    'h1.topcard__title',
    'h1.jobs-unified-top-card__job-title',
    'h1.jobs-unified-top-card__title',
    'h1'
  ];
  for (const sel of candidates) {
    const v = text(q(sel));
    if (v) return v;
  }
  // Meta tags / title
  const og = q('meta[property="og:title"]')?.getAttribute('content') || '';
  if (og) {
    // Often like: "Artificial Intelligence Engineer - Zensar Technologies | LinkedIn"
    const cleaned = og.replace(/\s*\|\s*LinkedIn.*/i, '');
    const parts = cleaned.split(/\s+[-–—]\s+/); // split by dash-like
    if (parts.length >= 2) return parts[0].trim();
    return cleaned.trim();
  }
  const docTitle = document.title.replace(/\s*\|\s*LinkedIn.*/i, '');
  return docTitle;
}

function guessCompany() {
  const candidates = [
    'a.topcard__org-name-link',
    'a.top-card-layout__company-url',
    '.topcard__org-name-link',
    '.top-card-layout__entity-info a',
    'a.jobs-unified-top-card__company-name',
    'a[href*="/company/"]'
  ];
  for (const sel of candidates) {
    const el = q(sel);
    const v = text(el);
    if (v) return v;
  }
  const og = q('meta[property="og:title"]')?.getAttribute('content') || '';
  if (og && og.includes(' - ')) {
    const cleaned = og.replace(/\s*\|\s*LinkedIn.*/i, '');
    const parts = cleaned.split(/\s+[-–—]\s+/);
    if (parts.length >= 2) return parts[1].trim();
  }
  const ogSite = q('meta[property="og:site_name"]')?.getAttribute('content') || '';
  if (ogSite) return ogSite;
  // As a last resort, pick first /company/ link text
  const firstCompany = qa('a[href*="/company/"]').map(e => text(e)).find(Boolean);
  return firstCompany || '';
}

function guessLocation() {
  const candidates = [
    '.top-card__flavor--bullet',
    '.top-card__flavor',
    '.jobs-unified-top-card__bullet',
    '.jobs-unified-top-card__workplace-type',
    '[data-test-id="job-details"] [class*="location"]'
  ];
  for (const sel of candidates) {
    const v = text(q(sel));
    if (v) return v;
  }
  return '';
}

function getJobData() {
  const role = guessRole();
  const company = guessCompany();
  const locationTxt = guessLocation();
  return {
    company,
    role,
    location: locationTxt,
    link: location.href,
    status: 'Applied',
    source: 'LinkedIn'
  };
}

async function saveToJobTracker() {
  const data = getJobData();

  // Prompt if missing values (prevents 400s)
  if (!data.company) {
    const manual = prompt("Company not detected. Enter company name:");
    if (manual) data.company = manual.trim();
  }
  if (!data.role) {
    const manual = prompt("Role not detected. Enter job title:");
    if (manual) data.role = manual.trim();
  }
  if (!data.company || !data.role) {
    alert('Could not determine company/role. Please fill them manually.');
    return;
  }

  const cfg = await chrome.storage.sync.get(["JT_API_URL", "JT_JWT"]);
  const base = (cfg.JT_API_URL || '').replace(/\/+$/, '');
  const token = cfg.JT_JWT || '';

  if (!base || !token) {
    alert('Set API URL and JWT token first in the extension Options.');
    chrome.runtime.openOptionsPage();
    return;
  }

  try {
    const res = await fetch(`${base}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`API error: ${res.status} ${t}`);
    }
    showToast('Saved to Job Tracker ✅');
  } catch (e) {
    console.error(e);
    alert('Failed to save: ' + e.message);
  }
}

function addFloatingButton() {
  if (document.getElementById('jt-save-btn')) return;
  const btn = document.createElement('button');
  btn.id = 'jt-save-btn';
  btn.textContent = 'Save to Job Tracker';
  btn.addEventListener('click', saveToJobTracker);
  document.body.appendChild(btn);
}

function showToast(msg) {
  let el = document.createElement('div');
  el.className = 'jt-toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(()=>{ el.classList.add('show'); }, 10);
  setTimeout(()=>{ el.classList.remove('show'); el.remove(); }, 2500);
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'SAVE_JOB_NOW') saveToJobTracker();
});

addFloatingButton();
