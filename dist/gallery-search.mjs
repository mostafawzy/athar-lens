import {answer, descriptor, retrieve} from './retrieval.mjs';

const select = document.getElementById('variant');
const response = document.getElementById('retrieval-answer');
let region = null;
const references = fetch('./reference-pixels.json').then(res => {
  if (!res.ok) throw new Error('Reference data unavailable');
  return res.json();
}).then(data => Object.fromEntries(Object.entries(data).map(([id,pixels])=>[id,descriptor(pixels,3)]))).catch(()=>null);

function cropAt(event) {
  const bounds = photo.getBoundingClientRect();
  const scale = Math.min(bounds.width/photo.naturalWidth,bounds.height/photo.naturalHeight);
  const width=photo.naturalWidth*scale, height=photo.naturalHeight*scale;
  const x=(event.clientX-bounds.left-(bounds.width-width)/2)/scale;
  const y=(event.clientY-bounds.top-(bounds.height-height)/2)/scale;
  if (x<0 || y<0 || x>=photo.naturalWidth || y>=photo.naturalHeight) return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=24;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  const side=Math.min(photo.naturalWidth,photo.naturalHeight)*.55;
  const left=Math.max(0,Math.min(photo.naturalWidth-side,x-side/2));
  const top=Math.max(0,Math.min(photo.naturalHeight-side,y-side/2));
  context.drawImage(photo,left,top,side,side,0,0,24,24);
  region=descriptor(context.getImageData(0,0,24,24).data,4);
  get('instruction').textContent='Region selected for visual matching';
}
photo.addEventListener('click',event=>{if(mode==='custom') cropAt(event);});
photo.addEventListener('load',()=>{region=null;response.hidden=true;});
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
  region=null;
  response.hidden=true;
}));
document.querySelectorAll('[data-id]').forEach(button=>button.addEventListener('click',()=>{
  response.hidden=true;
  if (!photo.complete || !photo.naturalWidth) return;
  const box=button.dataset.id==='0' ? [.11,.28,.35,.49] : [.54,.17,.35,.60];
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=24;
  const context=canvas.getContext('2d');
  const pixels=box.map((value,index)=>value*(index%2===0?photo.naturalWidth:photo.naturalHeight));
  context.drawImage(photo,...pixels,0,0,24,24);
  region=descriptor(context.getImageData(0,0,24,24).data,4);
  get('instruction').textContent='Region selected for visual matching';
}));

async function runSearch(value) {
  response.hidden=true;
  const method=select.value;
  const features=method==='multimodal'?region:null;
  if (!value.trim() && !features) {
    feedback.textContent='Enter an object clue or upload a photo and tap the object first.';
    return;
  }
  const refs=features ? await references : null;
  if (features && !refs) {
    feedback.textContent='Visual references could not load. Select a text method to continue.';
    return;
  }
  const found=answer(value,retrieve(value,method,features,refs||{}));
  if (found.item) showRecord(records.findIndex(record=>record.name===found.item.name));
  else {
    get('accession').hidden=true;
    get('result').replaceChildren();
  }
  response.textContent=found.text;
  response.dir='auto';
  response.hidden=false;
  feedback.textContent=features?'Compared the selected image region with the sample references.':'Searched the sample catalog text.';
}
get('queryForm').onsubmit=event=>{event.preventDefault();runSearch(get('query').value);};
document.querySelectorAll('[data-query]').forEach(button=>button.onclick=()=>{
  get('query').value=button.dataset.query;
  runSearch(button.dataset.query);
});
const labels={titles:'Titles only',evidence:'Catalog text',multilingual:'Text + multilingual aliases',multimodal:'Aliases + image region'};
const tbody=get('scores');
try {
  const res=await fetch('./results.json');
  if(!res.ok) throw new Error();
  for(const row of await res.json()) {
    const tr=tbody.insertRow();
    tr.insertCell().textContent=labels[row.variant];
    tr.insertCell().textContent=row.correct+' / '+row.total;
  }
} catch { tbody.insertRow().insertCell().textContent='Results could not load.'; }
