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
    const descHtml = $('[data-hook="post-description"]').html();
    if (descHtml) {
      console.log('--- DESCRIPTION HTML KEY PARTS ---');
      // Look for any elements with class containing 'Ty9C4' or similar, which was the container for the html-component
      // Let's find any occurrences of "html-component" or iframes, or custom divs inside descHtml
      const $desc = cheerio.load(descHtml);
      console.log('Widgets inside descHtml count:', $desc('[data-hook]').length);
      $desc('[data-hook]').each((i, el) => {
        console.log('Widget hook:', $desc(el).attr('data-hook'), 'outerHTML:', $desc(el).prop('outerHTML')?.substring(0, 300));
      });
    }
  } catch (err) {
    console.error(err);
  }
}

run();
