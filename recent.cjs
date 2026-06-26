const fs = require('fs');
const path = require('path');

function getRecentFiles(dir, maxCount = 10) {
  let filesList = [];
  function walk(currentDir) {
    const files = fs.readdirSync(currentDir);
    for (const file of files) {
      if (['node_modules', '.git', 'dist'].includes(file)) continue;
      const fullPath = path.join(currentDir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else {
        filesList.push({ path: fullPath, mtime: stat.mtimeMs });
      }
    }
  }
  walk(dir);
  filesList.sort((a, b) => b.mtime - a.mtime);
  return filesList.slice(0, maxCount);
}

console.log(getRecentFiles('.'));
