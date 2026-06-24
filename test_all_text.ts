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
    const html = await fetchPage('https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar');
    const $ = cheerio.load(html);
    const bodyText = $('body').text();
    
    console.log('Body length:', bodyText.length);
    
    let index = 0;
    while (true) {
      const idx = bodyText.toLowerCase().indexOf('hanky', index);
      if (idx === -1) break;
      console.log(`--- MATCH AT INDEX ${idx} ---`);
      console.log(bodyText.substring(Math.max(0, idx - 100), Math.min(bodyText.length, idx + 400)));
      index = idx + 5;
    }
    
  } catch (err) {
    console.error(err);
  }
}

run();
