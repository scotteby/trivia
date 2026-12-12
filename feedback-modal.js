(function () {
  let _rating = null;

  function injectStyles() {
    if (document.getElementById('qzFbStyles')) return;
    const s = document.createElement('style');
    s.id = 'qzFbStyles';
    s.textContent = `
      #qzFeedbackModal { position:fixed;inset:0;background:rgba(15,23,42,0.85);z-index:9999;display:flex;align-items:flex-end;justify-content:center;padding:16px; }
      #qzFbSheet { background:#1e293b;border:1px solid #334155;border-radius:16px 16px 12px 12px;padding:20px;width:100%;max-width:480px;animation:qzSlideUp .25s ease; }
      @keyframes qzSlideUp { from{transform:translateY(40px);opacity:0} to{transform:translateY(0);opacity:1} }
      .qz-thumb { background:#0f172a;border:2px solid #334155;border-radius:12px;padding:10px 20px;font-size:28px;cursor:pointer;transition:border-color .15s,background .15s; }
      .qz-thumb.sel-up   { border-color:#34d399;background:rgba(52,211,153,0.15); }
      .qz-thumb.sel-down { border-color:#f87171;background:rgba(248,113,113,0.15); }
      #qzFbFooter { text-align:center;padding:20px 0 12px; }
      #qzFbFooter a { color:#94a3b8;text-decoration:none;font-size:14px;border:1px solid #334155;border-radius:8px;padding:8px 18px;display:inline-block; }
      #qzFbFooter a:hover { color:#e2e8f0;border-color:#475569; }
    `;
    document.head.appendChild(s);
  }

  function sheetHTML() {
    return `
      <div id="qzFbSheet">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <div style="font-size:15px;font-weight:500;color:#e2e8f0;">How's Quizzli working for you?</div>
          <button onclick="window.closeFeedbackModal()" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:20px;line-height:1;padding:0 2px;">✕</button>
        </div>
        <div style="display:flex;gap:16px;justify-content:center;margin-bottom:16px;">
          <button class="qz-thumb" id="qzThumbUp"   onclick="window.qzSetRating('up')">👍</button>
          <button class="qz-thumb" id="qzThumbDown" onclick="window.qzSetRating('down')">👎</button>
        </div>
        <textarea id="qzFbMsg" rows="3" placeholder="Anything we should fix or add? (optional)"
          style="width:100%;background:#0f172a;border:1px solid #334155;border-radius:8px;padding:10px 12px;font-size:13px;color:#e2e8f0;resize:none;outline:none;margin-bottom:8px;font-family:inherit;"></textarea>
        <input id="qzFbEmail" type="email" placeholder="your@email.com (optional — for a reply)"
          style="width:100%;background:#0f172a;border:1px solid #334155;border-radius:8px;padding:10px 12px;font-size:13px;color:#e2e8f0;outline:none;margin-bottom:12px;font-family:inherit;" />
        <button id="qzFbSend" onclick="window.qzSubmitFeedback()"
          style="width:100%;background:#0ea5e9;border:none;border-radius:10px;padding:11px;font-size:14px;font-weight:500;color:#fff;cursor:pointer;opacity:.4;pointer-events:none;">Send feedback</button>
        <div id="qzFbStatus" style="text-align:center;font-size:13px;min-height:18px;margin-top:8px;"></div>
      </div>`;
  }

  window.openFeedbackModal = function (opts) {
    _rating = null;
    injectStyles();
    let modal = document.getElementById('qzFeedbackModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'qzFeedbackModal';
      modal.onclick = function (e) { if (e.target === modal) window.closeFeedbackModal(); };
      document.body.appendChild(modal);
    }
    modal.innerHTML = sheetHTML();
    modal._opts = opts || {};
    modal.style.display = 'flex';
  };

  window.closeFeedbackModal = function () {
    const m = document.getElementById('qzFeedbackModal');
    if (m) m.style.display = 'none';
    _rating = null;
  };

  window.qzSetRating = function (r) {
    _rating = r;
    const up   = document.getElementById('qzThumbUp');
    const down = document.getElementById('qzThumbDown');
    const send = document.getElementById('qzFbSend');
    if (up)   up.className   = 'qz-thumb' + (r === 'up'   ? ' sel-up'   : '');
    if (down) down.className = 'qz-thumb' + (r === 'down' ? ' sel-down' : '');
    if (send) { send.style.opacity = '1'; send.style.pointerEvents = ''; }
  };

  window.qzSubmitFeedback = async function () {
    if (!_rating) return;
    const msg   = document.getElementById('qzFbMsg')?.value?.trim() || '';
    const email = document.getElementById('qzFbEmail')?.value?.trim() || '';
    const statusEl = document.getElementById('qzFbStatus');
    const sendBtn  = document.getElementById('qzFbSend');
    if (statusEl) statusEl.textContent = 'Sending…';
    if (sendBtn)  sendBtn.disabled = true;

    const modal = document.getElementById('qzFeedbackModal');
    const opts  = modal?._opts || {};

    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: _rating,
          message: msg || null,
          email: email || null,
          page: opts.page || window.location.pathname,
          game_id: opts.game_id || null,
        }),
      });
      if (statusEl) { statusEl.textContent = '✓ Thanks for the feedback!'; statusEl.style.color = '#34d399'; }
      setTimeout(() => window.closeFeedbackModal(), 1800);
    } catch (e) {
      if (statusEl) { statusEl.textContent = '✓ Thanks for the feedback!'; statusEl.style.color = '#34d399'; }
      setTimeout(() => window.closeFeedbackModal(), 1800);
    }
  };

  // Inject footer link once DOM is ready
  function injectFooter() {
    if (document.getElementById('qzFbFooter')) return;
    injectStyles();
    const footer = document.createElement('div');
    footer.id = 'qzFbFooter';
    footer.innerHTML = '<a href="#" onclick="event.preventDefault();window.openFeedbackModal()">Feedback</a>';
    document.body.appendChild(footer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFooter);
  } else {
    injectFooter();
  }
})();
