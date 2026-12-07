import {readFileSync,writeFileSync} from 'node:fs';
import {answer,descriptor,retrieve,variants} from '../dist/retrieval.mjs';
const read = path => JSON.parse(readFileSync(path,'utf8'));
const references = Object.fromEntries(Object.entries(read('dist/reference-pixels.json')).map(([id,pixels])=>[id,descriptor(pixels,3)]));
const probes = read('experiments/probe-pixels.json');
const suite = [
  ['English','Hippopotamus','hippo'], ['English','from Meir','hippo'],
  ['English','burial servant','shabti'], ['English','saqqara','shabti'],
  ['MSA','فرس النهر','hippo'], ['MSA','من منطقة سقارة','shabti'],
  ['Egyptian Arabic','الحيوان الازرق','hippo'], ['Egyptian Arabic','التمثال اللي واقف','shabti'],
  ['Code-switching','فين William','hippo'], ['Code-switching','الـ standing figure','shabti'],
  ['Code-switching','الـ faience دي','hippo',0], ['Code-switching','الـ faience ده','shabti',0],
  ['Photo only','','hippo',1], ['Photo only','','shabti',1],
  ['Unknown','gold pyramid',''], ['Unknown','faience',''],
];
const results=variants.map(variant=>{
  const cases=suite.map(([style,query,expected,probe])=>{
    const image=probe===undefined?null:descriptor(probes[expected][probe],3);
    const result=answer(query,retrieve(query,variant,image,references));
    return {style,query,expected,actual:result.item?.id||'',correct:(result.item?.id||'')===expected,hasImage:!!image};
  });
  return {variant,correct:cases.filter(item=>item.correct).length,total:cases.length,cases};
});
writeFileSync('dist/results.json',JSON.stringify(results,null,2)+'\n');
console.table(results.map(({variant,correct,total})=>({variant,correct,total})));
if(results[3].correct<=results[2].correct) throw new Error('Expected visual fixtures to exercise the multimodal branch.');
