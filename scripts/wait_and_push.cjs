const fs = require('fs');
const http = require('http');

function check() {
    if (fs.existsSync('import_report.md') && fs.existsSync('imported_guides.json')) {
        console.log("Files found. Sending POST to import-local-guides...");
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/api/admin/import-local-guides',
            method: 'POST'
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                console.log("Response:", data);
            });
        });
        req.on('error', e => console.error(e));
        req.end();
    } else {
        setTimeout(check, 10000);
    }
}
check();
