import fs from 'fs';

try {
  const data = JSON.parse(fs.readFileSync('imported_guides.json', 'utf-8'));
  console.log('Total items in imported_guides.json:', data.length);
  const hanky = data.find((item: any) => item.slug === 'codigohankydorgbar' || item.title?.toLowerCase().includes('hanky'));
  if (hanky) {
    console.log('Found Hanky in imported_guides.json!');
    console.log('Title:', hanky.title);
    console.log('Slug:', hanky.slug);
    console.log('Excerpt:', hanky.excerpt);
    console.log('Content preview (first 1500 chars):\n', hanky.content?.substring(0, 1500));
    console.log('Content has table:', hanky.content?.includes('<table'));
    if (hanky.content?.includes('<table')) {
      const idx = hanky.content.indexOf('<table');
      console.log('Table preview:\n', hanky.content.substring(idx, idx + 1000));
    }
  } else {
    console.log('Hanky not found in imported_guides.json');
  }
} catch (e) {
  console.error('Error:', e);
}
