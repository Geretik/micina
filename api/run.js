// POST /api/run — called when a flight starts. The token records the start time.
const crypto = require('crypto');
const { sign, configured } = require('../lib/token');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!configured()) return res.status(503).json({ error: 'unavailable' });
  res.status(200).json({ token: sign({ at: Date.now(), run: crypto.randomUUID() }) });
};
