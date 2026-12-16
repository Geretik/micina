// Signed run tokens. The server hands one out when a flight starts, so a submitted
// score can be checked against the real time that has passed since.
const crypto = require('crypto');

// The in-memory mode is for local play and tests only and gets a fixed secret.
function secret() {
  return process.env.LEADERBOARD_SECRET || (process.env.LEADERBOARD_MEMORY === '1' ? 'local-only' : '');
}

function mac(body) {
  return crypto.createHmac('sha256', secret()).update(body).digest('base64url');
}

function sign(data) {
  if (!secret()) throw new Error('LEADERBOARD_SECRET is not set');
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + mac(body);
}

// Returns the signed data, or null for anything that was not issued by sign().
function verify(token) {
  if (!secret() || typeof token !== 'string') return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = Buffer.from(mac(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch {
    return null;
  }
}

module.exports = { sign, verify, configured: () => Boolean(secret()) };
