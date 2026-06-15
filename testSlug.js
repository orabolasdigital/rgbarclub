
const parseSlug = (slugStr) => {
  if (!slugStr) return null;
  const parts = slugStr.split('-');
  if (parts.length < 4) return null;
  
  const year = parts[parts.length - 1];
  const month = parts[parts.length - 2];
  const day = parts[parts.length - 3];
  
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) {
    return { titleSlug: slugStr };
  }
  
  const parsedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const evTitleParts = parts.slice(0, parts.length - 4);
  const titleSlug = evTitleParts.join('-');
  
  return {
    date: parsedDate,
    titleSlug: titleSlug
  };
};

console.log(parseSlug('festa-do-teste-sabado-15-06-2026'));
console.log(parseSlug('fist-friday-sexta-15-11-2026'));
console.log(parseSlug('12312312'));
