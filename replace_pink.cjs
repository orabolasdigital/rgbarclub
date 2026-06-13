const fs = require('fs');
function replacePink(file) {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/#f22288|text-rg-pink|bg-rg-pink/g, '#ff4d00');
    fs.writeFileSync(file, content);
}

replacePink('src/components/admin/AdminVoucherConfig.tsx');
replacePink('src/components/admin/AdminContatosConfig.tsx');
// check AdminDashboard.tsx
try {
  replacePink('src/pages/AdminDashboard.tsx');
} catch(e) {}
