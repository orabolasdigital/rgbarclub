import { EVENTS_DB } from './src/data/events.ts';
const slugInfo = { titleSlug: 'hot-men' };
const normalizedTarget = slugInfo.titleSlug.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const EVENTS_DB_MAP = EVENTS_DB;
let foundEvent = null;
for (const key of Object.keys(EVENTS_DB_MAP)) {
  const wixEv = EVENTS_DB_MAP[key];
  const normalizedTitle = (wixEv.name || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (normalizedTitle === normalizedTarget) {
     foundEvent = wixEv;
     break;
  }
}
console.log(foundEvent ? foundEvent.name : 'Not found');
