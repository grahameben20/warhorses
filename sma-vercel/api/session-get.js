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
  const code = (req.query.code || '').toUpperCase();
  if (!code) return res.status(400).json({ error: 'Missing code' });
  try {
    const result = await redis(['GET', 'sma:' + code]);
    if (!result.result) return res.status(200).json({ found: false });
    const session = JSON.parse(result.result);
    res.status(200).json({ found: true, session });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
