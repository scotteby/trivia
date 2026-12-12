const https = require('https');

const SUPABASE_URL = 'https://hfyanydnihumfcsgsxzf.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhmeWFueWRuaWh1bWZjc2dzeHpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1NDI5MTIsImV4cCI6MjA5MjExODkxMn0.LimVOp7XksHiCSxAA_Bil7ruw8Vm0YRdOvuOQy03Gdc';
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FEEDBACK_EMAIL = process.env.FEEDBACK_EMAIL;

function httpsPost(hostname, path, headers, body) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(body);
    const req = https.request(
      { hostname, path, method: 'POST', headers: { ...headers, 'Content-Length': Buffer.byteLength(bodyStr) } },
      res => {
        let raw = '';
        res.on('data', c => raw += c);
        res.on('end', () => {
          try { resolve({ status: res.statusCode, data: JSON.parse(raw) }); }
          catch { resolve({ status: res.statusCode, data: raw }); }
        });
      }
    );
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { rating, message, email, page, game_id } = req.body || {};

  if (!rating) return res.status(400).json({ error: 'rating required' });

  // Save to Supabase
  try {
    await httpsPost(
      SUPABASE_URL.replace('https://', ''),
      '/rest/v1/feedback',
      {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      },
      { rating, message: message || null, email: email || null, page: page || null, game_id: game_id || null, created_at: new Date().toISOString() }
    );
  } catch (e) {
    console.error('[feedback] Supabase insert error:', e.message);
  }

  // Send email notification via Resend
  if (RESEND_API_KEY && FEEDBACK_EMAIL) {
    try {
      const ratingEmoji = rating === 'up' ? '👍' : '👎';
      const html = `
        <p><strong>Rating:</strong> ${ratingEmoji} ${rating}</p>
        ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
        ${email ? `<p><strong>Their email:</strong> ${email}</p>` : ''}
        ${page ? `<p><strong>Page:</strong> ${page}</p>` : ''}
        ${game_id ? `<p><strong>Game ID:</strong> ${game_id}</p>` : ''}
        <p style="color:#94a3b8;font-size:12px;">Submitted at ${new Date().toUTCString()}</p>
      `;
      await httpsPost(
        'api.resend.com',
        '/emails',
        { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        {
          from: 'Quizzli Feedback <feedback@quizzli.app>',
          to: [FEEDBACK_EMAIL],
          subject: `${ratingEmoji} New Quizzli feedback${message ? ': ' + message.slice(0, 60) : ''}`,
          html,
        }
      );
    } catch (e) {
      console.error('[feedback] Resend error:', e.message);
    }
  }

  return res.status(200).json({ ok: true });
};
