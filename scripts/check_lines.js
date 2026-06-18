import * as fs from 'fs';

function validateFile(filename) {
    if (fs.existsSync(filename)) {
        const lines = fs.readFileSync(filename, 'utf8').split(/\r?\n/);
        console.log(`${filename} tem ${lines.length} linhas.`);
    } else {
        console.log(`${filename} não encontrado.`);
    }
}

validateFile('whatsapp.csv');
validateFile('vouchers.csv');
validateFile('ingressos.csv');
validateFile('pdv.csv');
validateFile('contacts_new.tsv');
validateFile('contacts_part1.txt');
validateFile('contacts_part2.txt');
validateFile('contacts_part3.txt');
