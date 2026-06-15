import https from 'https';

https.get('https://firestore.googleapis.com/v1/projects/rgbarclub/databases/(default)/documents/settings?key=AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log(data);
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
