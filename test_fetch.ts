import https from 'https';

https.get('https://orabolasdigital.wixsite.com/rgbarclub/post/trocatrocadecuecas', (res) => {
  console.log('Status code:', res.statusCode);
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('Data length:', data.length);
    console.log('Preview:', data.substring(0, 500));
  });
}).on('error', (err) => {
  console.error('Error fetching:', err);
});
