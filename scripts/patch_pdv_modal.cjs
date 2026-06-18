const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, '../src/pages/pdv/tabs/PDVCrmSearchModal.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// Fix the corrupted block after the voucher warning end tag and before the Tipo de Entrada section
const wrongPattern = /<\/div>\s*\)\s*\}\s*[\s\r\n]*<div>\s*<\/div>\s*[\s\r\n]*\{<div>\s*<label className="block font-oswald uppercase/;

if (wrongPattern.test(content)) {
  console.log("Matched the incorrect JSX block pattern!");
  content = content.replace(wrongPattern, `</div>
                  )}

                 <div>
                    <label className="block font-oswald uppercase`);
} else {
  // Try a looser match on the corrupted area
  console.log("Loose mismatch search...");
  content = content.replace(/<\/div>\s*\)\s*\}\s*[\s\r\n]*<div>\s*<\/div>\s*[\s\r\n]*\{<div>/g, `</div>
                  )}

                 <div>`);
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log("PDVCrmSearchModal brace syntax fix completed!");
