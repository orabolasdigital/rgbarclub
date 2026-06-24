import https from 'https';
import fs from 'fs';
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
    const html = await fetchPage('https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar');
    const $ = cheerio.load(html);
    const descHtml = $('[data-hook="post-description"]').html();
    if (descHtml) {
      fs.writeFileSync('hanky_desc.html', descHtml);
      console.log('Saved hanky_desc.html');
    }
  } catch (err) {
    console.error(err);
  }
}

run();
