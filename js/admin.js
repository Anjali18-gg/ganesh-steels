// ============================================================
//  Shri Ganesh Steels — Admin Panel JavaScript
// ============================================================

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyWx1T7GgEiz1YBjkr6WkFWQwNfTzpKGPjMD3X2fLeXCwfJzdw59F3vRK5wTZ0Cr3U/exec";
const ADMIN_PASS = "GaneshAdmin@2024"; // Change this!

let allLeads = [], leadsFilter = 'all', leadsSearch = '';

// ---- Date in topbar ----
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('topbarDate').textContent = new Date().toLocaleString('en-IN', {
    weekday:'short', year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'
  });
  document.getElementById('adminPassword').addEventListener('keydown', e => {
    if (e.key === 'Enter') doLogin();
  });
});

// ---- API helpers ----
async function apiGet(action) {
  const r = await fetch(SCRIPT_URL + '?action=' + action);
  return r.json();
}
async function apiPost(data) {
  const r = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(data) });
  return r.json();
}

// ---- Login / Logout ----
function doLogin() {
  if (document.getElementById('adminPassword').value === ADMIN_PASS) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminApp').style.display    = 'flex';
    loadStats();
    loadLeads();
    loadReviews();
  } else {
    document.getElementById('loginError').style.display = 'block';
    document.getElementById('adminPassword').value = '';
  }
}

function doLogout() {
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('adminApp').style.display    = 'none';
  document.getElementById('adminPassword').value       = '';
  document.getElementById('loginError').style.display  = 'none';
}

// ---- Tab switch ----
function switchTab(id, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b  => b.classList.remove('active'));
  document.getElementById('panel' + id.charAt(0).toUpperCase() + id.slice(1)).classList.add('active');
  if (btn) btn.classList.add('active');
  const titles = { dashboard: 'Dashboard', leads: 'All Leads & Enquiries', reviews: 'Customer Reviews' };
  document.getElementById('topbarTitle').textContent = titles[id] || '';
  if (id === 'leads')   loadLeads();
  if (id === 'reviews') loadReviews();
}

// ---- Dashboard Stats ----
async function loadStats() {
  try {
    const s = await apiGet('get_stats');
    document.getElementById('statLeads').textContent  = s.totalLeads   ?? '–';
    document.getElementById('statNew').textContent    = s.newLeads     ?? '–';
    document.getElementById('statRevs').textContent   = s.totalReviews ?? '–';
    document.getElementById('statRating').textContent = s.avgRating    ?? '–';
  } catch (e) {
    document.getElementById('statLeads').textContent = '!';
  }
  // Recent 5 leads
  try {
    allLeads = await apiGet('get_leads');
    const recent = allLeads.slice(0, 5);
    const rc = document.getElementById('recentLeads');
    if (!recent.length) { rc.innerHTML = '<p class="empty-msg">No leads yet.</p>'; return; }
    rc.innerHTML = recent.map(l => `
      <div class="recent-item">
        <div class="recent-info">
          <span class="recent-name">${l.name}</span>
          <span class="tag">${l.inquiry_type || '–'}</span>
          <span class="badge badge-${l.status || 'new'}">${l.status || 'new'}</span>
        </div>
        <span class="recent-date">${l.date || '–'}</span>
      </div>
    `).join('');
  } catch (e) {
    document.getElementById('recentLeads').innerHTML = '<p class="empty-msg error-msg">Could not load. Check Script URL.</p>';
  }
}

// ---- Leads ----
async function loadLeads() {
  const body = document.getElementById('leadsBody');
  body.innerHTML = '<tr><td colspan="8" class="loading-cell"><span class="spinner"></span> Loading...</td></tr>';
  try {
    allLeads = await apiGet('get_leads');
    renderLeads();
  } catch (e) {
    body.innerHTML = `<tr><td colspan="8" class="loading-cell error-msg">Error: ${e.message}</td></tr>`;
  }
}

function renderLeads() {
  let data = allLeads;
  if (leadsFilter !== 'all') data = data.filter(l => l.status === leadsFilter);
  if (leadsSearch) {
    const s = leadsSearch.toLowerCase();
    data = data.filter(l =>
      (l.name    || '').toLowerCase().includes(s) ||
      (l.email   || '').toLowerCase().includes(s) ||
      (l.phone   || '').includes(s) ||
      (l.company || '').toLowerCase().includes(s)
    );
  }
  const body = document.getElementById('leadsBody');
  if (!data.length) {
    body.innerHTML = '<tr><td colspan="8" class="loading-cell">No leads found.</td></tr>';
    return;
  }
  body.innerHTML = data.map(l => `
    <tr>
      <td><strong style="color:#ddd">${l.name}</strong><br><small style="color:#666">${l.email}</small></td>
      <td>${l.phone}</td>
      <td>${l.company || '–'}</td>
      <td><span class="tag">${l.inquiry_type || '–'}</span></td>
      <td style="max-width:180px"><p style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${l.message}">${l.message || '–'}</p></td>
      <td>
        <select class="status-select" onchange="updateStatus('${l.id}', this.value)">
          <option value="new"       ${l.status === 'new'       ? 'selected' : ''}>🔵 New</option>
          <option value="contacted" ${l.status === 'contacted' ? 'selected' : ''}>🟡 Contacted</option>
          <option value="converted" ${l.status === 'converted' ? 'selected' : ''}>🟢 Converted</option>
          <option value="closed"    ${l.status === 'closed'    ? 'selected' : ''}>⚫ Closed</option>
        </select>
      </td>
      <td style="color:#666;font-size:0.8rem;white-space:nowrap">${l.date || '–'}</td>
      <td>
        <div class="action-row">
          <button class="btn-view"   onclick="viewLead('${l.id}')">View</button>
          <button class="btn-delete" onclick="deleteLead('${l.id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function setFilter(f, el) {
  leadsFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderLeads();
}

function searchLeads(v) { leadsSearch = v; renderLeads(); }

async function updateStatus(id, status) {
  try {
    await apiPost({ type: 'update_status', id, status });
    const l = allLeads.find(x => x.id === id);
    if (l) l.status = status;
    loadStats();
    toast('Status updated!', 'success');
  } catch (e) { toast('Error: ' + e.message, 'error'); }
}

async function deleteLead(id) {
  if (!confirm('Delete this lead permanently?')) return;
  try {
    await apiPost({ type: 'delete_lead', id });
    allLeads = allLeads.filter(l => l.id !== id);
    renderLeads();
    loadStats();
    toast('Lead deleted.', 'success');
  } catch (e) { toast('Error: ' + e.message, 'error'); }
}

function viewLead(id) {
  const l = allLeads.find(x => x.id === id);
  if (!l) return;
  document.getElementById('modalContent').innerHTML = `
    <h2 style="color:#fff;margin-bottom:20px;font-size:1.2rem;">📋 Lead Details</h2>
    <div class="detail-grid">
      <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value">${l.name}</span></div>
      <div class="detail-item"><span class="detail-label">Email</span><span class="detail-value"><a href="mailto:${l.email}" style="color:#ff8c00">${l.email}</a></span></div>
      <div class="detail-item"><span class="detail-label">Phone</span><span class="detail-value"><a href="tel:${l.phone}" style="color:#ff8c00">${l.phone}</a></span></div>
      <div class="detail-item"><span class="detail-label">Company</span><span class="detail-value">${l.company || '–'}</span></div>
      <div class="detail-item"><span class="detail-label">Enquiry Type</span><span class="detail-value"><span class="tag">${l.inquiry_type || '–'}</span></span></div>
      <div class="detail-item"><span class="detail-label">Status</span><span class="detail-value"><span class="badge badge-${l.status}">${l.status}</span></span></div>
      <div class="detail-item"><span class="detail-label">Date</span><span class="detail-value">${l.date || '–'}</span></div>
      <div class="detail-item full"><span class="detail-label">Message</span><span class="detail-value">${l.message || '–'}</span></div>
    </div>
    <div class="modal-actions">
      <a href="mailto:${l.email}" style="background:linear-gradient(135deg,#ff8c00,#e67e00);color:#fff;padding:10px 20px;border-radius:8px;font-weight:700;text-decoration:none;">📧 Reply by Email</a>
      <a href="tel:${l.phone}"   style="background:rgba(255,255,255,0.08);color:#ddd;border:1px solid rgba(255,255,255,0.1);padding:10px 20px;border-radius:8px;font-weight:700;text-decoration:none;">📞 Call</a>
    </div>
  `;
  document.getElementById('leadModal').classList.add('open');
}

function closeModal() { document.getElementById('leadModal').classList.remove('open'); }

// ---- Reviews ----
async function loadReviews() {
  const c = document.getElementById('reviewsContainer');
  c.innerHTML = '<p class="empty-msg"><span class="spinner"></span> Loading...</p>';
  try {
    const reviews = await apiGet('get_reviews');
    if (!reviews.length) { c.innerHTML = '<p class="empty-msg">No reviews yet.</p>'; return; }
    c.innerHTML = reviews.map(r => `
      <div class="review-card">
        <div class="review-card-hdr">
          <div>
            <div class="review-stars">${'⭐'.repeat(parseInt(r.rating) || 0)}</div>
            <div class="review-author">${r.name}${r.company ? ` <span style="color:#666;font-weight:400">– ${r.company}</span>` : ''}</div>
            <div class="review-date">${r.date || ''}</div>
          </div>
          <button class="btn-delete" onclick="deleteReview('${r.id}')">Delete</button>
        </div>
        <p class="review-text">"${r.text}"</p>
      </div>
    `).join('');
  } catch (e) {
    c.innerHTML = `<p class="empty-msg error-msg">Error: ${e.message}</p>`;
  }
}

async function deleteReview(id) {
  if (!confirm('Delete this review?')) return;
  try {
    await apiPost({ type: 'delete_review', id });
    toast('Review deleted.', 'success');
    loadReviews();
    loadStats();
  } catch (e) { toast('Error: ' + e.message, 'error'); }
}

// ---- Export CSV ----
function exportCSV() {
  if (!allLeads.length) { toast('No leads to export.', 'error'); return; }
  const h = ['Name','Email','Phone','Company','Enquiry Type','Message','Status','Date'];
  const rows = allLeads.map(l => [
    `"${l.name || ''}"`, `"${l.email || ''}"`, `"${l.phone || ''}"`,
    `"${l.company || ''}"`, `"${l.inquiry_type || ''}"`,
    `"${(l.message || '').replace(/"/g, '""')}"`,
    `"${l.status || ''}"`, `"${l.date || ''}"`
  ]);
  const csv = [h, ...rows].map(r => r.join(',')).join('\n');
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })),
    download: `leads-${new Date().toISOString().slice(0, 10)}.csv`
  });
  a.click();
  toast('Exported!', 'success');
}

// ---- Toast ----
function toast(msg, type) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className   = 'toast show ' + type;
  setTimeout(() => el.className = 'toast', 2500);
}
