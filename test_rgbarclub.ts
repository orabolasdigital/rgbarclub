import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc, doc, addDoc, writeBatch } from 'firebase/firestore';
import * as cheerio from "cheerio";

const firebaseConfig = {
  apiKey: "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI",
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

async function scrapeWixPost(url: string) {
  const res = await fetch(url);
  const html = await res.text();
  const $ = cheerio.load(html);
  
  const title = $('h1').first().text().trim() || url.split('/').pop()?.replace(/-/g, ' ') || 'Sem título';
  const image = $('meta[property="og:image"]').attr('content') || '';
  const dateStr = $('meta[property="article:published_time"]').attr('content') || new Date().toISOString();
  
  let contentHtml = '';
  const postDesc = $('[data-hook="post-description"]').html();
  if (postDesc) {
    contentHtml = postDesc;
  } else {
    contentHtml = $('article').html() || $('body').html() || '';
  }

  return { title, image, contentHtml, dateStr };
}

async function run() {
  try {
    const urls = [
      "https://orabolasdigital.wixsite.com/rgbarclub/post/trocatrocadecuecas",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/grupos-de-whatsapp-do-brasil",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/scat-raw-o-que-voc%C3%AA-precisa-saber",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/aluguel-de-toys-e-acess%C3%B3rios-no-rg",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/benef%C3%ADcios-membros-do-rg-bar-club",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/sabado-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/sextas-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/semana-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/blindbottomrgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%C3%AAncia",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/melhoresdiasnorgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-p%C3%BAblico-do-rg-bar-club-diversidade-e-fraternidade",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-universo-do-fetiche-e-bdsm-para-o-p%C3%BAblico-gay-em-s%C3%A3o-paulo",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/compara%C3%A7%C3%A3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-que-%C3%A9-fetiche-origem-ramifica%C3%A7%C3%B5es-e-rela%C3%A7%C3%A3o-com-o-mundo-bdsm"
    ];

    console.log("Deleting old guides...");
    const snap = await getDocs(collection(db, 'guides'));
    
    // Batch delete limits to 500, we have ~18 so it's fine.
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.delete(d.ref);
    });
    await batch.commit();
    console.log("Deleted", snap.size, "guides.");

    for (const url of urls) {
      console.log("Scraping", url);
      const { title, image, contentHtml, dateStr } = await scrapeWixPost(url);
      const timeMs = new Date(dateStr).getTime();
      const newDoc = {
        title,
        imageUrl: image,
        image: image, // set both just in case
        content: contentHtml,
        category: 'Curiosidades',
        author: 'Rick Guerra',
        createdAt: timeMs,
        dataPublicacaoOriginal: timeMs,
        dataUltimaAtualizacao: timeMs,
        status: 'PUBLICADO',
        slug: url.split('/').pop() || '',
        views: 0,
        likes: 0,
        visible: true
      };
      await addDoc(collection(db, 'guides'), newDoc);
      console.log("Added:", title);
    }
    console.log("Done!");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
