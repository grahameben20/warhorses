const https = require('https');

const UPSTASH_URL = 'https://ultimate-panda-108936.upstash.io';
const UPSTASH_TOKEN = 'gQAAAAAAAamIAAIgcDFmMDI2YTIzOTMyZmI0NzM4OWQ1NGZmZDFjYTk3ZWU0MQ';

function redis(cmd) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(cmd);
    const url = new URL(UPSTASH_URL);
    const req = https.request({
      hostname: url.hostname,
      path: '/',
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + UPSTASH_TOKEN,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end('Method not allowed');
  try {
    const { code, groupName, leaderName, expiresAt } = req.body;
    if (!code || !groupName) return res.status(400).json({ error: 'Missing fields' });

    const session = { code, groupName, leaderName, createdAt: Date.now(), expiresAt, closed: false, submissions: [] };
    const ttl = Math.max(60, Math.floor((expiresAt - Date.now()) / 1000));
    const result = await redis(['SET', 'sma:' + code, JSON.stringify(session), 'EX', ttl]);

    res.status(200).json({ ok: true, result });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
