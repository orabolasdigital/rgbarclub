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
    
    console.log('--- IFRAME TAGS ---');
    $('iframe').each((i, el) => {
      console.log('Iframe:', i, 'src:', $(el).attr('src'));
    });
    
    console.log('--- WARMUP / CONFIG DATA ---');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.includes('HtmlComponent') || text.includes('htmlComponent')) {
        console.log(`Script ${i} matches HtmlComponent! Length: ${text.length}`);
        // Let's search if it has html content
        const idx = text.indexOf('HtmlComponent');
        console.log('Snippet around HtmlComponent:', text.substring(idx - 100, idx + 500));
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
