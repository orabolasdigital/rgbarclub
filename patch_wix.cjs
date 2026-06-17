const fs = require('fs');
const https = require('https');
const path = require('path');

const wixUrlRegex = /https:\/\/static\.wixstatic\.com\/media\/[a-zA-Z0-9_~]+\.(jpeg|jpg|png|gif|webp)/g;
const tsFiles = ['src/lib/homeLogic.ts', 'src/lib/homeLogic2.ts', 'src/components/layout/Header.tsx', 'src/components/layout/Layout.tsx'];

const publicDir = path.join(__dirname, 'public', 'media');
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

async function download(url, dest) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            if (res.statusCode !== 200) return reject(new Error('Status ' + res.statusCode));
            const file = fs.createWriteStream(dest);
            res.pipe(file);
            file.on('finish', () => { file.close(); resolve(); });
        }).on('error', reject);
    });
}

async function run() {
    let urlMap = {};
    for (const file of tsFiles) {
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, 'utf8');
        const matches = content.match(wixUrlRegex);
        if (matches) {
            for (const url of Array.from(new Set(matches))) {
                if (urlMap[url]) continue;
                const ext = url.split('.').pop() || 'webp';
                const filename = `wix_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                const dest = path.join(publicDir, filename);
                try {
                    console.log('Downloading', url);
                    await download(url, dest);
                    urlMap[url] = `/media/${filename}`;
                } catch(e) {
                    console.error('Failed', url, e.message);
                }
            }
        }
    }
    
    for (const file of tsFiles) {
        if (!fs.existsSync(file)) continue;
        let content = fs.readFileSync(file, 'utf8');
        let mod = false;
        for (const url in urlMap) {
            if (content.includes(url)) {
                content = content.split(url).join(urlMap[url]);
                mod = true;
            }
        }
        if (mod) {
            fs.writeFileSync(file, content);
            console.log('Updated', file);
        }
    }
}
run();
