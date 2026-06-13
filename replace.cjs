const fs = require('fs');
const path = require('path');

const searchString = 'className="flex bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded transition-colors px-4 py-2 items-center gap-2 font-oswald tracking-widest text-sm uppercase"';
const replaceString = 'className="border-2 border-[#ff4d00] text-[#ff4d00] bg-black hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold"';

const searchString2 = 'className="bg-white/5 border border-white/10 text-white px-4 py-2 hover:bg-white/10 rounded transition-colors"';
const replaceString2 = 'className="border-2 border-[#ff4d00] text-[#ff4d00] bg-black hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold"';

function readdirSync(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(readdirSync(file));
        } else if (file.endsWith('.tsx')) {
            results.push(file);
        }
    });
    return results;
}

readdirSync('src/components/admin').forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;
    
    if (content.includes(searchString)) {
        content = content.replace(new RegExp(searchString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replaceString);
        changed = true;
    }
    
    if (content.includes(searchString2)) {
        content = content.replace(new RegExp(searchString2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replaceString2);
        changed = true;
    }

    if (changed) {
        fs.writeFileSync(file, content);
        console.log('Updated ' + file);
    }
});
