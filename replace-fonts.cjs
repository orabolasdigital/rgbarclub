const fs = require('fs');
const path = require('path');

function replaceInDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      replaceInDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      // Only replace if it doesn't already have font-oswald md:font-alfa to avoid double replacement
      if (content.includes('font-alfa') && !content.includes('font-oswald md:font-alfa font-bold')) {
        content = content.replace(/\bfont-alfa\b/g, 'font-oswald md:font-alfa font-bold');
        fs.writeFileSync(fullPath, content);
      }
    }
  }
}

replaceInDir('src/pages/pdv');
replaceInDir('src/components/admin');
