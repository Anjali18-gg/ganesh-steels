// ============================================================
//  Shri Ganesh Steels — Main Website JavaScript
//  Handles: DB calls, forms, reviews display
// ============================================================

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyWx1T7GgEiz1YBjkr6WkFWQwNfTzpKGPjMD3X2fLeXCwfJzdw59F3vRK5wTZ0Cr3U/exec";

// ---- POST helper ----
async function postData(payload) {
  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.json();
}

// ---- Build a review card HTML ----
function makeReviewCard(r) {
  return `
    <div class="testimonial-card">
      <div class="stars">${'⭐'.repeat(parseInt(r.rating) || 0)}</div>
      <p class="testimonial-text">"${r.text}"</p>
      <p class="testimonial-author">${r.name}</p>
      ${r.company ? `<p class="testimonial-role">${r.company}</p>` : ''}
      <p style="color:#aaa;font-size:0.78rem;margin-top:8px;">${r.date || ''}</p>
    </div>
  `;
}

// ---- Load reviews from DB ----
//   homeListId  : element id for homepage testimonials (pass null if not on home page)
//   reviewListId: element id for reviews page list     (pass null if not on reviews page)
async function loadReviews(homeListId, reviewListId) {
  const homeEl   = homeListId   ? document.getElementById(homeListId)   : null;
  const reviewEl = reviewListId ? document.getElementById(reviewListId) : null;

  try {
    const res  = await fetch(SCRIPT_URL + '?action=get_reviews');
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      if (homeEl)   homeEl.innerHTML   = '<div class="no-reviews-message" style="grid-column:1/-1;">No reviews yet.</div>';
      if (reviewEl) reviewEl.innerHTML = '<div class="no-reviews-message">No reviews yet. Be the first!</div>';
      return;
    }
    if (homeEl)   homeEl.innerHTML   = data.slice(0, 3).map(makeReviewCard).join('');
    if (reviewEl) reviewEl.innerHTML = data.map(makeReviewCard).join('');
  } catch (e) {
    if (homeEl)   homeEl.innerHTML   = '<div class="no-reviews-message" style="grid-column:1/-1;">Could not load reviews.</div>';
    if (reviewEl) reviewEl.innerHTML = '<div class="no-reviews-message">Could not load reviews.</div>';
  }
}

// ---- Contact / Enquiry Form ----
async function handleFormSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  const msg = document.getElementById('formMessage');
  btn.disabled = true;
  btn.textContent = 'Sending...';
  try {
    await postData({
      type:         'lead',
      name:         document.getElementById('name').value,
      email:        document.getElementById('email').value,
      phone:        document.getElementById('phone').value,
      company:      document.getElementById('company').value,
      inquiry_type: document.getElementById('inquiryType').value,
      message:      document.getElementById('message').value
    });
    msg.textContent = '✓ Enquiry submitted! We will contact you soon.';
    msg.className   = 'form-message success';
    document.getElementById('enquiryForm').reset();
  } catch (err) {
    msg.textContent = '✗ Error submitting. Please check your connection and try again.';
    msg.className   = 'form-message error';
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Send Enquiry →';
  }
}

// ---- Review Submission Form ----
async function handleReviewSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('reviewSubmitBtn');
  const msg = document.getElementById('reviewMessage');
  btn.disabled = true;
  btn.textContent = 'Submitting...';
  try {
    await postData({
      type:    'review',
      name:    document.getElementById('reviewName').value,
      company: document.getElementById('reviewCompany').value,
      rating:  parseInt(document.getElementById('reviewRating').value),
      text:    document.getElementById('reviewText').value
    });
    msg.textContent = '✓ Review submitted! Thank you.';
    msg.className   = 'form-message success';
    document.getElementById('reviewForm').reset();
    await loadReviews(null, 'reviewsList');
    setTimeout(() => msg.className = 'form-message', 4000);
  } catch (err) {
    msg.textContent = '✗ Error submitting. Please try again.';
    msg.className   = 'form-message error';
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Submit Review';
  }
}
