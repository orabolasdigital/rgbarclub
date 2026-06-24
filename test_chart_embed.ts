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
    
    console.log('--- SEARCHING SCRIPT TAGS FOR GRAPH/CHART EMBED CONTENT ---');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.includes('comp-mn5mihuh') || text.includes('htmlComponent') || text.includes('iframe') || text.includes('comp-') || text.includes('Ty9C4')) {
        // Let's print out snippets that look like component parameters
        let pos = text.indexOf('comp-m');
        while (pos !== -1) {
          const snip = text.substring(pos, pos + 200);
          if (snip.includes('src') || snip.includes('source') || snip.includes('html')) {
            console.log('Match:', snip);
          }
          pos = text.indexOf('comp-m', pos + 1);
        }
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
