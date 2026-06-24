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
    const descHtml = $('[data-hook="post-description"]').html();
    if (descHtml) {
      const idx = descHtml.indexOf('<table');
      if (idx !== -1) {
        console.log('Found <table! Index:', idx);
        console.log(descHtml.substring(idx, idx + 1000));
      } else {
        console.log('No <table in html! But wait, is there table or grid tags?');
        // Let's print out the text or structure where Hanky Code list is.
        // Let's look for text like "Azul Marinho" or "Fisting"
        const idx2 = descHtml.indexOf('Azul Marinho');
        if (idx2 !== -1) {
          console.log('Found "Azul Marinho" at index:', idx2);
          console.log(descHtml.substring(idx2 - 200, idx2 + 1000));
        }
      }
    }
  } catch (err) {
    console.error(err);
  }
}

run();
