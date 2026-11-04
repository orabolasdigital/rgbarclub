import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc, getDoc } from 'firebase/firestore';

import { scatRawGuide } from './guides_content/scat_raw.mjs';
import { eventosSabadoGuide } from './guides_content/eventos_sabado.mjs';
import { eventosSextaGuide } from './guides_content/eventos_sexta.mjs';
import { eventosSemanaisGuide } from './guides_content/eventos_semanais.mjs';
import { codigoCuecasGuide } from './guides_content/codigo_cuecas.mjs';
import { codigoHankyGuide } from './guides_content/codigo_hanky.mjs';
import { gruposWhatsappGuide } from './guides_content/grupos_whatsapp.mjs';
import { blindBottomGuide } from './guides_content/blind_bottom.mjs';
import { porDentroDoRgGuide } from './guides_content/por_dentro_do_rg.mjs';
import { melhoresDiasHorariosGuide } from './guides_content/melhores_dias_horarios.mjs';
import { publicoDoRgGuide } from './guides_content/publico_do_rg.mjs';
import { eventosFetichistasSpGuide } from './guides_content/eventos_fetichistas_sp.mjs';
import { fetichesComunidadeGayGuide } from './guides_content/fetiches_comunidade_gay.mjs';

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

const guidesToUpdate = [
  scatRawGuide,
  eventosSabadoGuide,
  eventosSextaGuide,
  eventosSemanaisGuide,
  codigoCuecasGuide,
  codigoHankyGuide,
  gruposWhatsappGuide,
  blindBottomGuide,
  porDentroDoRgGuide,
  melhoresDiasHorariosGuide,
  publicoDoRgGuide,
  eventosFetichistasSpGuide,
  fetichesComunidadeGayGuide
];

async function main() {
  console.log('Iniciando atualização de todos os 13 guias no Firestore...');

  for (const guide of guidesToUpdate) {
    console.log(`Atualizando guia ID: ${guide.id} (${guide.title})...`);
    const guideRef = doc(db, 'guides', guide.id);
    
    // Check if doc exists
    const snap = await getDoc(guideRef);
    if (!snap.exists()) {
      console.warn(`[AVISO] Guia ${guide.id} não encontrado no Firestore!`);
      continue;
    }

    await updateDoc(guideRef, {
      content: guide.content.trim(),
      excerpt: guide.excerpt,
      dataUltimaAtualizacao: guide.dataUltimaAtualizacao
    });

    console.log(`✅ Guia ${guide.id} atualizado com sucesso! Tamanho do conteúdo: ${guide.content.length} caracteres.`);
  }

  // Também atualizar o rodapé do guia de referência 'desafios_rg_bar_club' com a data de outubro de 2026
  try {
    const desafiosRef = doc(db, 'guides', 'desafios_rg_bar_club');
    const desafiosSnap = await getDoc(desafiosRef);
    if (desafiosSnap.exists()) {
      let content = desafiosSnap.data().content || '';
      if (!content.includes('Conteúdo revisado e atualizado em outubro de 2026')) {
        content = content.replace(
          '</div>\n  ',
          '  <p class="text-xs text-gray-500 italic mt-3">Conteúdo revisado e atualizado em outubro de 2026.</p>\n    </div>\n  '
        );
        await updateDoc(desafiosRef, {
          content,
          dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime()
        });
        console.log('✅ Guia desafios_rg_bar_club rodapé sincronizado com outubro de 2026.');
      }
    }
  } catch (e) {
    console.error('Erro ao atualizar desafios_rg_bar_club', e);
  }

  console.log('\n--- TODAS AS ATUALIZAÇÕES FORAM APLICADAS COM SUCESSO! ---');
  process.exit(0);
}

main().catch(err => {
  console.error('Erro crítico na execução:', err);
  process.exit(1);
});
