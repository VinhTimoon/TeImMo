import fs from 'node:fs';
import path from 'node:path';
import {assert,inventory,relativeFile,digest} from './artifacts.mjs';
const instruction=name=>/^(AGENTS|CLAUDE|GEMINI)\.md$/.test(path.basename(name));
const excluded=name=>/(^|\/)(node_modules|\.git|\.harness|\.agents|\.codex|\.cache)(\/|$)/.test(name)||/(^|\/)(\.env(?:\..*)?|id_rsa|id_ed25519)$/.test(name)||/\.(pem|key|p12|pfx)$/i.test(name);
function textFile(root,name,maxBytes=4*1024*1024){
 assert(!excluded(name),'Context path excluded: '+name);
 const file=relativeFile(root,name),stat=fs.statSync(file);assert(stat.isFile(),'Context must be a file');
 assert(stat.size<=maxBytes,'File exceeds context read limit; split or provide a smaller reference: '+name);
 const buffer=fs.readFileSync(file);assert(!buffer.includes(0),'Binary file omitted: '+name);
 return new TextDecoder('utf-8',{fatal:true}).decode(buffer);
}
export function readSource(root,name,start=1,count=120,{allowAbsent=false}={}){
 assert(Number.isInteger(start)&&start>0&&Number.isInteger(count)&&count>0&&count<=400,'Source range must be positive; maximum 400 lines');
  assert(!excluded(name),'Context path excluded: '+name);
  const requested=relativeFile(root,name);
  if(allowAbsent&&!fs.existsSync(requested))return {path:name,status:'not-created',instruction:'No existing file at this path. During new-project planning choose and document its future interface; write tests now, implementation comes after approval. Do not invent missing user/business decisions.'};
 assert(inventory(root).includes(name),'Source must be a Git-visible project file');
 const text=textFile(root,name),lines=text.split(/\r?\n/),end=Math.min(lines.length,start+count-1);
 assert(start<=lines.length,'Start exceeds file length');
 const content=lines.slice(start-1,end).join('\n');assert(content.length<=40000,'Requested range too large; request fewer lines');
 return {path:name,startLine:start,endLine:end,totalLines:lines.length,sha256:digest(text),content};
}
export function buildContext(root,{focus=[],budget=90000,chunk=12000,focusChunk=chunk}={}){
 assert(Number.isInteger(budget)&&budget>=1000&&budget<=150000,'Context budget must be 1000..150000');
 assert(Array.isArray(focus)&&focus.every(x=>typeof x==='string'),'Context focus must contain paths');
 assert(Number.isInteger(focusChunk)&&focusChunk>0&&focusChunk<=60000,'Focused context chunk must be 1..60000');
 const names=inventory(root).filter(n=>!n.startsWith('harness-spec/'));
 const priority=n=>instruction(n)?0:focus.includes(n)?1:focus.some(f=>n.startsWith(path.posix.dirname(f)+'/'))?2:3;
 names.sort((a,b)=>priority(a)-priority(b)||a.localeCompare(b));
 const entries=[],pieces=[];let remaining=budget;
 for(const name of names){
   const entry={path:name,status:'omitted',reason:null};entries.push(entry);
   if(excluded(name)){entry.reason='excluded-sensitive-or-managed';continue;}
   if(remaining<=100){entry.reason='budget';continue;}
   let text;try{text=textFile(root,name);}catch(error){entry.reason=error.message;continue;}
   const limit=Math.min(instruction(name)?40000:focus.includes(name)?focusChunk:chunk,remaining-100);
   const content=text.slice(0,limit);remaining-=content.length+100;
   Object.assign(entry,{status:content.length===text.length?'included':'partial',reason:content.length===text.length?null:'chunk-limit',characters:text.length,includedCharacters:content.length,totalLines:text.split(/\r?\n/).length,sha256:digest(text)});
   pieces.push((instruction(name)?'SCOPED INSTRUCTIONS ':'SOURCE ')+name+'\n'+content+(entry.status==='partial'?'\n[PARTIAL: request further lines through contextRequests]':''));
 }
 const manifest={version:1,focus,budget,entries,notice:'Partial and omitted files have NOT been fully read; request source ranges before editing them.'};
 const summary=entries.map(e=>e.path+' '+e.status+(e.totalLines?' [total lines: '+e.totalLines+']':'')+(e.reason?' ('+e.reason+')':'')).join('\n');
 return {manifest,text:'CONTEXT MANIFEST\n'+summary.slice(0,18000)+(summary.length>18000?'\n[Inventory abbreviated; full manifest in .harness/context-manifest.json]':'')+'\n\n'+pieces.join('\n\n')};
}
