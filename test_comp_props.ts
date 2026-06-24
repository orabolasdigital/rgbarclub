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
    
    console.log('--- SEARCHING FOR COMPONENT ID comp-mn5mihuh ---');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.includes('comp-mn5mihuh')) {
        console.log(`Script ${i} contains comp-mn5mihuh! Length: ${text.length}`);
        
        // Let's find occurrences of comp-mn5mihuh in this script text
        let pos = 0;
        while (true) {
          pos = text.indexOf('comp-mn5mihuh', pos);
          if (pos === -1) break;
          console.log(`Match at pos ${pos}:`);
          console.log(text.substring(Math.max(0, pos - 100), Math.min(text.length, pos + 1000)));
          pos += 13;
        }
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
