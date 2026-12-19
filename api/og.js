const fs = require('fs');
const path = require('path');
module.exports = (req, res) => {
  try {
    const b64 = fs.readFileSync(path.join(process.cwd(), 'og.jpg'), 'utf8').trim();
    const buf = Buffer.from(b64, 'base64');
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(buf);
  } catch (e) {
    res.status(500).send('og error');
  }
};
