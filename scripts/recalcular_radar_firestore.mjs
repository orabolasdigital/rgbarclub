import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'rgbarclub',
  appId: '1:dummy:web:dummy'
};
const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

// Importar as novas regras
export const DOW_HORARIOS_PADRAO = {
  0: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Domingo: 16h às 00h
  1: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Segunda: 16h às 00h
  2: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Terça: 16h às 00h
  3: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Quarta: 16h às 00h
  4: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Quinta: 16h às 00h
  5: { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Sexta: 16h às 00h
  6: { start: 16, end: 28, aberturaOficial: 18, encerramentoOficial: 26 }, // Sábado: 16h às 04h (28 = 04:00)
};

export function redistribuirHorariosClientes(rawCounts) {
  const result = {};
  for (let h = 0; h < 24; h++) {
    result[h] = Math.round(rawCounts[h] || 0);
  }

  // 1. Horários das 04h até as 10h (horas 4, 5, 6, 7, 8, 9)
  let totalMadrugada = 0;
  for (let h = 4; h < 10; h++) {
    totalMadrugada += result[h] || 0;
    result[h] = 0;
  }
  const partMadrugada1 = Math.round(totalMadrugada / 2);
  const partMadrugada2 = totalMadrugada - partMadrugada1;
  result[2] = Math.round((result[2] || 0) + partMadrugada1);
  result[3] = Math.round((result[3] || 0) + partMadrugada2);

  // 2. Horários das 10h até as 16h (horas 10, 11, 12, 13, 14, 15)
  let totalDia = 0;
  for (let h = 10; h < 16; h++) {
    totalDia += result[h] || 0;
    result[h] = 0;
  }
  const partDia1 = Math.round(totalDia / 2);
  const partDia2 = totalDia - partDia1;
  result[16] = Math.round((result[16] || 0) + partDia1);
  result[17] = Math.round((result[17] || 0) + partDia2);

  return result;
}

export function atribuirVibeDinamica(pct, isFirst, isLast, isAscending, rawH) {
  if (rawH !== undefined && (rawH === 16 || rawH === 17)) {
    return pct > 40 ? '🔥 Começou a animação' : '✨ Aquecimento & Preparação';
  }
  if (isLast && pct <= 45) return '👋 Despedidas';
  if (isFirst && pct <= 35) return '🔥 Começou a animação';
  if (pct >= 90) return '🌋 Tá fervendo';
  if (pct >= 75) return '💥 Pegando fogo';
  if (pct >= 50) return isAscending ? '🥵 Tá quente o negócio' : '🌡️ Clima segue quente';
  if (pct >= 30) return isAscending ? '🌡️ Temperatura aumentou' : '✨ Movimento constante';
  return '🔥 Começou a animação';
}

export function calcularGradeHorariaRadar(hourlyCounts, dow, fallbackCounts) {
  const config = DOW_HORARIOS_PADRAO[dow] || { start: 16, end: 24 };
  const bars = [];

  const redistributedHourly = redistribuirHorariosClientes(hourlyCounts);
  const redistributedFallback = fallbackCounts ? redistribuirHorariosClientes(fallbackCounts) : undefined;

  const totalSamples = Object.values(redistributedHourly).reduce((a, b) => a + b, 0);
  const useFallback = totalSamples < 4 && redistributedFallback && Object.keys(redistributedFallback).length > 0;

  const effectiveCounts = {};
  for (let h = config.start; h <= config.end; h++) {
    const rawH = h % 24;
    let count = redistributedHourly[rawH] || 0;
    if (useFallback && redistributedFallback) {
      const fb = redistributedFallback[rawH] || 0;
      count = count > 0 ? (count * 0.6 + fb * 0.4) : fb;
    }
    effectiveCounts[h] = Math.round(count);
  }

  let maxCount = Math.max(...Object.values(effectiveCounts), 0);
  if (maxCount === 0) maxCount = 1;

  let peakH = config.start;
  for (let h = config.start; h <= config.end; h++) {
    if (effectiveCounts[h] === maxCount) {
      peakH = h;
      break;
    }
  }

  const hoursList = [];
  for (let h = config.start; h <= config.end; h++) {
    hoursList.push(h);
  }

  hoursList.forEach((h, idx) => {
    const rawH = h % 24;
    const nextH = (h + 1) % 24;
    const startStr = `${String(rawH).padStart(2, '0')}:00`;
    const endStr = `${String(nextH).padStart(2, '0')}:00`;
    const timeLabel = rawH === 0 ? '00h' : `${rawH}h`;

    const count = effectiveCounts[h] || 0;
    let pct = Math.round((count / maxCount) * 100);
    if (pct < 15) pct = 15;
    if (pct > 98) pct = 98;

    const isFirst = idx === 0;
    const isLast = idx === hoursList.length - 1;
    const isAscending = h <= peakH;

    const vibe = atribuirVibeDinamica(pct, isFirst, isLast, isAscending, rawH);

    bars.push({
      start_time: startStr,
      end_time: endStr,
      time: timeLabel,
      pct,
      vibe,
      val: rawH
    });
  });

  return bars;
}

async function recalcular() {
  console.log('Lendo comandas do Firestore...');
  const comandasSnap = await getDocs(collection(db, 'comandas'));
  console.log(`Total de comandas lidas: ${comandasSnap.size}`);

  const byMonthAndDow = {};
  const byDowAllTime = {};

  comandasSnap.docs.forEach(docSnap => {
    const c = docSnap.data();
    if (!c.horaEntrada || c.status === 'cancelada') return;

    const entrada = new Date(c.horaEntrada);
    if (isNaN(entrada.getTime())) return;

    const mKey = `${entrada.getFullYear()}-${String(entrada.getMonth() + 1).padStart(2, '0')}`;
    const dow = entrada.getDay();

    if (!byMonthAndDow[mKey]) byMonthAndDow[mKey] = {};
    if (!byMonthAndDow[mKey][dow]) byMonthAndDow[mKey][dow] = {};
    if (!byDowAllTime[dow]) byDowAllTime[dow] = {};

    const saida = c.horaSaida ? new Date(c.horaSaida) : null;
    const startH = entrada.getHours();

    let durHours = 2.5;
    if (saida && !isNaN(saida.getTime())) {
      durHours = (saida.getTime() - entrada.getTime()) / (1000 * 3600);
      if (durHours > 12) durHours = 3.5;
      if (durHours < 0.5) durHours = 1;
    }

    const totalSlots = Math.min(Math.ceil(durHours), 8);
    for (let h = 0; h <= totalSlots; h++) {
      const slot = (startH + h) % 24;
      byMonthAndDow[mKey][dow][slot] = (byMonthAndDow[mKey][dow][slot] || 0) + 1;
      byDowAllTime[dow][slot] = (byDowAllTime[dow][slot] || 0) + 1;
    }
  });

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const radarMonthlySchedule = {};
  const allMonths = new Set(Object.keys(byMonthAndDow));
  allMonths.add(currentMonthKey);

  allMonths.forEach(mKey => {
    radarMonthlySchedule[mKey] = {};
    for (let dow = 0; dow <= 6; dow++) {
      const hourlyCounts = byMonthAndDow[mKey]?.[dow] || {};
      const fallbackCounts = byDowAllTime[dow] || {};
      radarMonthlySchedule[mKey][dow.toString()] = calcularGradeHorariaRadar(
        hourlyCounts,
        dow,
        fallbackCounts
      );
    }
  });

  const currentMonthSchedule = radarMonthlySchedule[currentMonthKey] || {};

  console.log('--- AMOSTRA RECÁLCULO ATUAL ---');
  console.log('Quarta (DOW 3):', JSON.stringify(currentMonthSchedule['3']?.map(b => `${b.time}(${b.pct}%)`)));
  console.log('Sexta (DOW 5):', JSON.stringify(currentMonthSchedule['5']?.map(b => `${b.time}(${b.pct}%)`)));
  console.log('Sábado (DOW 6):', JSON.stringify(currentMonthSchedule['6']?.map(b => `${b.time}(${b.pct}%)`)));
  console.log('Domingo (DOW 0):', JSON.stringify(currentMonthSchedule['0']?.map(b => `${b.time}(${b.pct}%)`)));

  const homeConfigRef = doc(db, 'settings', 'home_config');
  const updatePayload = {
    radarMonthlySchedule,
    radarWeeklySchedule: currentMonthSchedule,
    radarUltimaAtualizacao: new Date().toISOString()
  };

  await updateDoc(homeConfigRef, updatePayload);
  console.log('settings/home_config atualizado com sucesso no Firestore!');
  process.exit(0);
}

recalcular().catch(err => {
  console.error('Erro no recálculo:', err);
  process.exit(1);
});
