export const catalog = [
  { id: 'hippo', name: 'Hippopotamus (“William”)', ar: 'فرس النهر «ويليام»', accession: '17.9.1',
    en: 'A faience hippopotamus figurine from Meir in Middle Egypt.',
    summaryAr: 'تمثال صغير لفرس النهر من الفيانس، عُثر عليه في مير بمصر الوسطى.',
    aliases: 'hippo william 17.9.1 فرس النهر حيوان ازرق مير blue river horse water animal',
    source: 'https://www.metmuseum.org/de/perspectives/how-william-hippo-got-his-name' },
  { id: 'shabti', name: 'Shabti', ar: 'تمثال الأوشابتي', accession: '',
    en: 'A faience funerary figurine from Saqqara in the Memphite region.',
    summaryAr: 'تمثال جنائزي صغير من الفيانس من منطقة سقارة.',
    aliases: 'ushabti shawabti سقاره اوشابتي شابتي تمثال واقف جنازي standing worker burial servant saqqarah',
    source: 'https://www.metmuseum.org/art/collection/search/569784' },
];
function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}
function tokens(value) {
  return normalize(value).match(/[\p{Letter}\p{Number}]+/gu) || [];
}
const frequencies = new Map();
const names = catalog.map(item => tokens(item.name + ' ' + item.ar + ' ' + item.accession));
for (const word of new Set(catalog.flatMap(item => tokens(item.name + ' ' + item.ar + ' ' + item.en + ' ' + item.summaryAr + ' ' + item.aliases)))) {
  frequencies.set(word, catalog.filter(item => tokens(Object.values(item).slice(1, 7).join(' ')).includes(word)).length);
}
export const variants = ['titles', 'evidence', 'multilingual', 'multimodal'];
export function descriptor(pixels, stride) {
  const bins = Array(64).fill(0);
  const cells = Array(9).fill(0);
  for (let y=0;y<24;y++) for (let x=0;x<24;x++) {
    const offset = (24*y+x)*stride;
    const [r,g,b] = [pixels[offset],pixels[offset+1],pixels[offset+2]];
    bins[(r>>6)*16+(g>>6)*4+(b>>6)] += 1/576;
    if (g-r>15 && b-r>12) cells[Math.floor(y/8)*3+Math.floor(x/8)] += 1/64;
  }
  return [...bins,...cells];
}
export function retrieve(query, variant, image = null, references = {}) {
  const words = [...new Set(tokens(query))];
  return catalog.map((item,index) => {
    const docs = variant === 'titles' ? names[index] : tokens([item.name,item.ar,item.accession,item.en,item.summaryAr, variants.indexOf(variant)>=2 ? item.aliases : ''].join(' '));
    const text = words.reduce((total, word) => total + (docs.includes(word) ? 1/(1+(frequencies.get(word)||0)) : 0), 0);
    const reference = references[item.id];
    let visual = 0;
    if (variant === 'multimodal' && image && reference) {
      const distance = image.reduce((sum,value,i) => sum + Math.abs(value-reference[i]),0);
      visual = Math.max(0, 1-distance/4);
    }
    return { ...item, text, visual, score: text + visual * 1.2 };
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
}
export function answer(query, ranked) {
  const [first,second] = ranked;
  if (!first || (second && first.score-second.score<0.02)) return { text: 'The evidence is inconclusive. Try an object name or select a tighter crop.', item:null };
  return { item:first, text:/\p{Script=Arabic}/u.test(query) ? first.summaryAr : first.en };
}
