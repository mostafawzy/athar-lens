const records = [
  { name: 'Hippopotamus (“William”)', ar: 'تمثال فرس النهر «ويليام»', id: '17.9.1', atlasId: 'hippo', period: 'Middle Kingdom · Dynasty 12', english: 'A faience hippopotamus figurine from Meir in Middle Egypt.', arabic: 'تمثال صغير لفرس النهر من الفيانس، عُثر عليه في مير بمصر الوسطى.', source: 'https://www.metmuseum.org/de/perspectives/how-william-hippo-got-his-name', terms: ['hippopotamus','hippo','william','17.9.1','فرس النهر','ويليام'] },
  { name: 'Shabti', ar: 'تمثال الأوشابتي', id: '26.2.33', atlasId: 'shabti', period: 'New Kingdom · Ramesside', english: 'A faience funerary figurine from Saqqara in the Memphite region.', arabic: 'تمثال جنائزي صغير من الفيانس من منطقة سقارة.', source: 'https://www.metmuseum.org/art/collection/search/569784', terms: ['shabti','ushabti','saqqara','اوشابتي','شابتي','سقاره','جنائزي'] }
];
const get = id => document.getElementById(id);
const scene = get('scene');
const photo = get('photo');
const pin = get('pin');
const feedback = get('feedback');
let active = 0;
let mode = 'display';
let localUrl;
function showRecord(id) {
  active = id;
  const rec = records[id];
  get('accession').textContent = rec.id;
  get('accession').hidden = !rec.id;
  get('result').innerHTML = `<h2>${rec.name}</h2><p class="sub">${rec.period}</p>
    <div class="record"><strong>English · Catalog summary</strong><p>${rec.english}</p><a href="${rec.source}" target="_blank" rel="noopener">Open The Met source</a></div>
    <div class="record arabic" lang="ar" dir="rtl"><strong>العربية · ترجمة توضيحية</strong><p>${rec.arabic}</p></div>
    <div class="object-actions"><button class="atlas-button" data-details="${rec.atlasId}">Collection details</button><button class="atlas-button" data-journey="${rec.atlasId}">Trace on map</button></div>`;
  document.querySelectorAll('.region').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.id) === active));
}
function setMode(next) {
  mode = next;
  scene.className = 'scene ' + mode;
  const names = { display: 'Sample display · Illustrated scene', catalog: 'Sample catalog · Parallel captions', legend: 'Sample panel · Numbered legend' };
  if (localUrl) { URL.revokeObjectURL(localUrl); localUrl = undefined; }
  photo.src = 'vitrine.jpg';
  photo.alt = 'Illustrated display with a blue hippopotamus on the left and a standing figurine on the right';
  get('sceneName').textContent = names[mode];
  get('instruction').textContent = 'Select an outlined object';
  get('labels').innerHTML = mode === 'display' ? '' : records.map((rec, index) => `<div class="layout-card"><span>${mode === 'legend' ? '0' + (index + 1) + ' · ' : ''}${rec.name}</span><br><span lang="ar" dir="rtl">${rec.ar}</span></div>`).join('');
  document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  pin.hidden = true;
  feedback.textContent = '';
  showRecord(active);
}
function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}
function search(value) {
  const query = normalize(value);
  const hits = records.map((rec, id) => ({ id, score: rec.terms.reduce((score, term) => score + Number(query.includes(normalize(term))), 0) })).sort((a,b) => b.score - a.score);
  if (!hits[0].score || hits[0].score === hits[1].score) {
    feedback.textContent = 'No single match. Try an object name or a more specific clue.';
    return;
  }
  showRecord(hits[0].id);
  feedback.textContent = mode === 'custom' ? 'Sample catalog match from your text query.' : 'Matched in the sample catalog.';
}
document.querySelectorAll('[data-mode]').forEach(button => button.onclick = () => setMode(button.dataset.mode));
document.querySelectorAll('.region').forEach(button => button.onclick = () => { feedback.textContent = ''; showRecord(Number(button.dataset.id)); });
document.querySelectorAll('[data-query]').forEach(button => button.onclick = () => { get('query').value = button.dataset.query; search(button.dataset.query); });
get('queryForm').onsubmit = event => { event.preventDefault(); search(get('query').value); };
get('upload').onclick = () => get('file').click();
get('file').onchange = event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  if (!file.type.startsWith('image/')) { feedback.textContent = 'Choose an image file.'; return; }
  const candidate = URL.createObjectURL(file);
  const probe = new Image();
  probe.onerror = () => { URL.revokeObjectURL(candidate); feedback.textContent = 'This image could not be opened. Try JPG, PNG, or WebP.'; };
  probe.onload = () => {
    if (localUrl) URL.revokeObjectURL(localUrl);
    localUrl = candidate;
    mode = 'custom';
    scene.className = 'scene custom';
    photo.src = localUrl;
    photo.alt = 'Your uploaded image';
    get('sceneName').textContent = file.name;
    get('instruction').textContent = 'Tap the image to mark a point';
    get('labels').replaceChildren();
    pin.hidden = true;
    get('accession').hidden = true;
    get('result').innerHTML = '<p class="notice">Mark a point to inspect your photo. Sample catalog lookup is available below.</p>';
    feedback.textContent = '';
    document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', 'false'));
  };
  probe.src = candidate;
};
photo.onclick = event => {
  if (mode !== 'custom') return;
  const bounds = photo.getBoundingClientRect();
  pin.style.left = (event.clientX - bounds.left) + 'px';
  pin.style.top = (event.clientY - bounds.top) + 'px';
  pin.hidden = false;
  get('instruction').textContent = 'Point marked';
};
setMode('display');
