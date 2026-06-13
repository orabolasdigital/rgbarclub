const https = require('https');

const urls = [
"https://www.guiagaysaopaulo.com.br/agenda/hot/rg-bar-club-quinta",
"https://www.guiagaysaopaulo.com.br/agenda/hot/fist-club",
"https://www.guiagaysaopaulo.com.br/agenda/hot/petplay",
"https://www.guiagaysaopaulo.com.br/agenda/hot/encontro-bzr-pig-fetish",
"https://www.guiagaysaopaulo.com.br/noticias/acontece/clube-de-sexo-de-sao-paulo-aluga-consolos.-tem-ate-de-40-cm",
"https://www.guiagaysaopaulo.com.br/noticias/acontece/prazer-pig-clube-de-sexo-de-sao-paulo-tem-festa-de-scat",
"https://www.guiagaysaopaulo.com.br/noticias//mesmo-restrita-cena-leather-de-sao-paulo-e-avaliada-como-positiva",
"https://www.guiagaysaopaulo.com.br/noticias//leitores-do-guia-gay-sao-paulo-escolhem-os-melhores-de-2014",
"https://www.guiagaysaopaulo.com.br/noticias//veja-os-melhores-locais-eventos-e-obras-lgbt-de-sao-paulo-em-2015",
"https://www.guiagaysaopaulo.com.br/noticias/acontece/vote-no-premio-melhores-2025-do-guia-gay-sao-paulo"
];

async function fetchOg(url) {
    return new Promise((resolve) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const titleMatch = data.match(/<meta property="og:title" content="(.*?)"/);
                const imgMatch = data.match(/<meta property="og:image" content="(.*?)"/);
                const descMatch = data.match(/<meta property="og:description" content="(.*?)"/);
                resolve({
                    url,
                    title: titleMatch ? titleMatch[1] : 'Guia Gay São Paulo',
                    img: imgMatch ? imgMatch[1] : 'https://www.guiagaysaopaulo.com.br/images/share.jpg',
                    desc: descMatch ? descMatch[1] : ''
                });
            });
        }).on('error', () => resolve({url, title: 'Guia Gay São Paulo', img: 'https://www.guiagaysaopaulo.com.br/images/share.jpg', desc: ''}));
    });
}

async function run() {
    for (const u of urls) {
        const res = await fetchOg(u);
        console.log(JSON.stringify(res));
    }
}
run();
