import https from 'https';
import * as cheerio from 'cheerio';

function fetchPage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function run() {
  try {
    const html = await fetchPage('https://orabolasdigital.wixsite.com/rgbarclub/post/melhoresdiasnorgbarclub');
    const $ = cheerio.load(html);
    const desc = $('[data-hook="post-description"]');
    console.log('--- LIVE TEXT CONTENT ---');
    console.log(desc.text().trim());
  } catch (err) {
    console.error(err);
  }
}

run();
