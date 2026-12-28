// Source audit for untranslated UI text. Identifiers, styles and proper names
// are not language errors; runtime screenshots remain part of the review.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createTranslator} from '../../generated/web/i18n.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {parse}=createRequire(new URL('../../package.json',import.meta.url))('@babel/parser');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const translate=createTranslator(read('web/i18n-dictionary.json'),read('web/i18n-aliases.json'));
const french=/[àâçèéêîôùûœ]|(?<!\p{L})(?:avec|pour|dans|une|les|des|votre|ton|tes|cette|aucun|aucune|touche|choisis|créature|bâtiment|joueur|héros|armée|recrutement|fermer|sélection|retour|niveau|sans|déjà|évolution|sauvegarde)(?!\p{L})/iu;
const english=/(?<!\p{L})(?:your|you|this|these|without|cannot|must|choose|select|click|tap|press|loading|failed|settings|save|back|close|start|building|creature|player|hero|attack|defense|damage|health|spell|recruit|available|upgrade|turn|day|week|month|confirm|cancel)(?!\p{L})/iu;
const walk=directory=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(directory,entry.name)):[path.join(directory,entry.name)]);
export function auditUILanguages(){
 const findings=[],checked=new Set();
 const sourceFiles=[...walk(path.join(root,'web')),...walk(path.join(root,'generated/web')),...walk(path.join(root,'src/components/game')),...walk(path.join(root,'src/components/material')),...walk(path.join(root,'src/providers/material')),...walk(path.join(root,'src/styles'))];
 const files=sourceFiles.filter(file=>!/\.test\.[cm]?[jt]sx?$/.test(file)).filter(file=>/\.(?:mjs|jsx|mts|tsx)$/.test(file)&&!/(?:runtime|-data|building-(?:art|names|crops))\.mjs$/.test(file));
 const inspect=(value,file,line)=>{
  for(let text of value.split(/<[^>]*>|\$\{[^}]*\}/)){
   text=text.trim();
   if(text.length<3||text.length>900||/[{}=]|^(?:https?:|\.\.?\/)|\b(?:const|function|querySelector)\b|\w+,\w+,/.test(text))continue;
   if(/^(?:[.#\[]|data-)|^\S*(?:--|\/|_)/.test(text))continue;
   if(/^[a-z0-9]+(?:-[a-z0-9]+)+(?: [a-z0-9]+(?:-[a-z0-9]+)+)*$/.test(text))continue;
   const key=file+':'+text;if(checked.has(key))continue;checked.add(key);
   // A French sentence must be wholly translatable into English. Common words
   // such as "Impossible" are valid in both languages and need no rewrite.
   if(french.test(text)&&french.test(translate(text,'en')))findings.push({file,line,language:'en',source:text,rendered:translate(text,'en')});
   if(!french.test(text)&&/\p{L} \p{L}/u.test(text)&&english.test(text)&&english.test(translate(text,'fr'))&&!/[.#\[\]<>_]|(?:data-|--)/.test(text)&&!/(?:error|failed|not connected)/i.test(text))findings.push({file,line,language:'fr',source:text,rendered:translate(text,'fr')});
  }
 };
 for(const absolute of files){
  const file=path.relative(root,absolute),ast=parse(fs.readFileSync(absolute,'utf8'),{sourceType:'module',plugins:['jsx','typescript']});
  const visit=node=>{
   if(!node||typeof node!=='object')return;
   if(node.type==='StringLiteral'||node.type==='JSXText')inspect(node.value,file,node.loc?.start.line);
   if(node.type==='TemplateElement')inspect(node.value.cooked||'',file,node.loc?.start.line);
   for(const [key,value]of Object.entries(node))if(!['loc','comments','tokens'].includes(key)){if(Array.isArray(value))value.forEach(visit);else visit(value);}
  };visit(ast);
 }
 return{files:files.length,texts:checked.size,findings};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=auditUILanguages();console.log(JSON.stringify(result,null,2));if(result.findings.length)process.exitCode=1;
}
