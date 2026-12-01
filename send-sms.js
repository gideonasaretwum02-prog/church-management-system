// netlify/functions/send-sms.js
//
// This is the piece that actually talks to mNotify. It runs on Netlify's
// servers, not in the visitor's browser, so your API key never appears in
// anything a visitor (or "view source") can see.
//
// It reads two values from Netlify's Environment Variables (set these in
// Site settings -> Environment variables in the Netlify dashboard, then
// redeploy):
//   MNOTIFY_API_KEY   - your mNotify API key
//   MNOTIFY_SENDER_ID - your mNotify Sender ID (must be pre-approved/
//                       registered with mNotify - usually your church's
//                       short name, max 11 characters, not a phone number)

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed.' }) };
  }

  const API_KEY = process.env.MNOTIFY_API_KEY;
  const SENDER_ID = process.env.MNOTIFY_SENDER_ID;

  if (!API_KEY || !SENDER_ID) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server is missing MNOTIFY_API_KEY or MNOTIFY_SENDER_ID. Set them in Netlify > Site settings > Environment variables, then redeploy.' })
    };
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body.' }) };
  }

  const { recipients, message } = data;
  if (!Array.isArray(recipients) || recipients.length === 0 || !message) {
    return { statusCode: 400, body: JSON.stringify({ error: 'recipients (a non-empty array) and message are required.' }) };
  }

  // Normalises Ghana numbers like "024xxxxxxx" to the "233xxxxxxxxx" format
  // mNotify expects. Already-international numbers pass through unchanged.
  const normalize = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('233')) return digits;
    if (digits.startsWith('0')) return '233' + digits.slice(1);
    return digits;
  };

  const toNumbers = [...new Set(recipients.map(normalize).filter(Boolean))];
  if (toNumbers.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: 'No valid phone numbers were found in recipients.' }) };
  }

  try {
    const mnotifyRes = await fetch(`https://api.mnotify.com/api/sms/quick?key=${encodeURIComponent(API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: toNumbers,
        sender: SENDER_ID,
        message,
        is_schedule: 'false',
        schedule_date: ''
      })
    });

    const result = await mnotifyRes.json().catch(() => ({}));

    if (!mnotifyRes.ok) {
      return {
        statusCode: 502,
        body: JSON.stringify({ error: 'mNotify rejected the request.', detail: result })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, sent: toNumbers.length, detail: result })
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'Could not reach mNotify.', detail: String(err && err.message || err) })
    };
  }
};
