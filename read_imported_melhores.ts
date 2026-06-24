import fs from 'fs';

try {
  const data = JSON.parse(fs.readFileSync('imported_guides.json', 'utf-8'));
  const item = data.find((item: any) => item.slug === 'melhoresdiasnorgbarclub' || item.title?.toLowerCase().includes('melhores dias') || item.slug?.includes('melhores-dias'));
  if (item) {
    console.log('Found Melhores Dias in imported_guides.json!');
    console.log('Title:', item.title);
    console.log('Slug:', item.slug);
    console.log('Content preview around any chart or iframe:\n');
    const content = item.content || '';
    // Search for chart, iframe, table, or custom HTML
    const idx = content.indexOf('<div');
    if (idx !== -1) {
      console.log('Has divs. Full content length:', content.length);
      console.log('Content HTML:\n', content);
    } else {
      console.log('No divs. Content:\n', content);
    }
  } else {
    console.log('Melhores Dias not found in imported_guides.json');
  }
} catch (e) {
  console.error('Error:', e);
}
