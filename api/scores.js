// GET  /api/scores?player=<uuid>  — the top ten and the caller's own standing.
// POST /api/scores                — submit a finished flight, or only rename the player.
const crypto = require('crypto');
const { verify } = require('../lib/token');
const { maxScore } = require('../lib/rules');
const { getStore } = require('../lib/store');

const TOP = 10;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const NAME_MIN = 2, NAME_MAX = 16;
const TOKEN_LIFETIME = 2 * 60 * 60 * 1000;
// The token is issued a moment after the flight begins, so allow for a slow connection.
const CLOCK_SLACK = 5;
const NEW_PLAYERS_PER_HOUR = 20;

function cleanName(value) {
  if (typeof value !== 'string') return '';
  const tidy = value.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(tidy).slice(0, NAME_MAX).join('').trim();
}

// Only a salted hash of the address is stored, and only to limit bulk sign-ups.
function addressHash(req) {
  const address = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  return crypto.createHash('sha256').update(address + '|' + (process.env.LEADERBOARD_SECRET || '')).digest('hex');
}

async function board(store, player) {
  const rows = await store.top(TOP);
  return {
    top: rows.map(row => ({ name: row.name, score: row.score, age: Number(row.age), me: row.player === player })),
    me: player ? await store.standing(player) : null,
  };
}

// Returns a rejection reason, or null for a flight that could have happened.
function implausible(run, body) {
  if (!run || typeof run.at !== 'number') return 'token';
  const elapsed = (Date.now() - run.at) / 1000;
  if (elapsed < 0 || elapsed * 1000 > TOKEN_LIFETIME) return 'token';
  const { score, age } = body;
  if (!Number.isInteger(score) || score < 0) return 'score';
  if (typeof age !== 'number' || !Number.isFinite(age) || age < 0) return 'age';
  // Play time never runs faster than real time, and pauses only make it shorter.
  if (age > elapsed + CLOCK_SLACK) return 'age';
  if (score > maxScore(age)) return 'score';
  return null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const store = getStore();
  if (!store) return res.status(503).json({ error: 'unavailable' });
  try {
    if (req.method === 'GET') {
      const player = String((req.query && req.query.player) || '').toLowerCase();
      return res.status(200).json(await board(store, UUID.test(player) ? player : ''));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const player = String(body.player || '').toLowerCase();
    const name = cleanName(body.name);
    if (!UUID.test(player)) return res.status(400).json({ error: 'player' });
    if (Array.from(name).length < NAME_MIN) return res.status(400).json({ error: 'name' });

    // Without a token this is a rename of a player who is already on the board.
    if (body.token === undefined) {
      await store.rename(player, name);
      return res.status(200).json(await board(store, player));
    }

    const reason = implausible(verify(body.token), body);
    if (reason) return res.status(400).json({ error: reason });
    const ipHash = addressHash(req);
    if (!(await store.has(player)) && (await store.newPlayers(ipHash)) >= NEW_PLAYERS_PER_HOUR) {
      return res.status(429).json({ error: 'slow down' });
    }
    await store.submit({ player, name, score: body.score, age: Math.round(body.age * 100) / 100, ipHash });
    return res.status(200).json(await board(store, player));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'server' });
  }
};
