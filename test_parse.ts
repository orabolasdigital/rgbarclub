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
    
    console.log('--- HEADINGS ---');
    $('h1, h2, h3').slice(0, 10).each((i, el) => {
      console.log($(el).prop('tagName'), ':', $(el).text().trim());
    });

    console.log('--- CONTENT PREVIEW ---');
    const desc = $('[data-hook="post-description"]');
    console.log('Has post-description element:', desc.length > 0);
    console.log('Text content length:', desc.text().length);
    console.log('HTML content length:', desc.html()?.length || 0);
    
    // Find if there is an html component
    console.log('Has html-component:', html.includes('html-component'));
    // Find all occurrences of html-component or iframes
    $('[data-hook]').each((i, el) => {
      const hook = $(el).attr('data-hook');
      if (hook && hook.includes('html')) {
        console.log('Found hook:', hook);
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
