const https = require('https');
https.get('https://api.microlink.io?url=https://twitter.com/fernando_brutto/status/1716185885065060462/photo/1', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log(data));
});
