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
    
    console.log('Searching scripts for post ID or slug...');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.includes('816b5f16-7587-47cf-a86c-08c013e98d10') || text.includes('codigohankydorgbar')) {
        console.log(`Script ${i} matches! Length: ${text.length}`);
        // Let's print out the first 1000 characters and write it to a file for analysis
        console.log(text.substring(0, 1000));
        
        // Let's search if it contains "Azul" or other words (maybe case-insensitive or Unicode escaped like \u0041\u007a\u0075\u006c or hex)
        console.log('Contains "Azul" (case insensitive):', text.toLowerCase().includes('azul'));
        console.log('Contains "Anal" (case insensitive):', text.toLowerCase().includes('anal'));
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
