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
    
    console.log('--- SEARCHING SCRIPT TAGS FOR "comp-mn5mihuh" OR "Ty9C4" OR "html-component" ---');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.includes('comp-mn5mihuh') || text.includes('Ty9C4') || text.includes('html-component')) {
        console.log(`Script ${i} matches, length: ${text.length}`);
        // Find indices
        let idx = text.indexOf('comp-mn5mihuh');
        while (idx !== -1) {
          console.log(`  comp-mn5mihuh found at ${idx}`);
          // Let's print out 500 characters around it
          console.log(text.substring(Math.max(0, idx - 200), Math.min(text.length, idx + 800)));
          idx = text.indexOf('comp-mn5mihuh', idx + 1);
        }
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
