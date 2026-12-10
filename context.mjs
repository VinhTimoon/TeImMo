import fs from 'node:fs';
import path from 'node:path';
import {assert,inventory,relativeFile,digest} from './artifacts.mjs';
const instruction=name=>/^(AGENTS|CLAUDE|GEMINI)\.md$/.test(path.basename(name));
const excluded=name=>/(^|\/)(node_modules|\.git|\.harness|\.agents|\.codex|\.cache|\.aws|\.ssh)(\/|$)/i.test(name)||/(^|\/)(\.env(?:\..*)?|\.npmrc|\.netrc|id_rsa|id_ed25519|id_ecdsa|id_dsa)$/i.test(name)||/\.(pem|key|p12|pfx)$/i.test(name);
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
const queryTerms=query=>[...new Set(String(query).toLowerCase().match(/[\p{L}\p{N}_]{3,}/gu)||[])].filter(x=>!['the','and','for','with','test','tests','error','failed','current','source'].includes(x)).slice(0,24);
function excerpt(text,limit,terms=[]){
 let start=0;
 if(text.length>limit&&terms.length){const lower=text.toLowerCase();const hits=terms.map(t=>lower.indexOf(t)).filter(i=>i>=0);if(hits.length){start=Math.max(0,Math.min(...hits)-Math.floor(limit/3));start=text.lastIndexOf('\n',start)+1;}}
 const content=text.slice(start,start+limit);
 return {content,startLine:text.slice(0,start).split('\n').length,endLine:text.slice(0,start+content.length).split('\n').length};
}
function selectSources(root,focus,query){
 const names=inventory(root).filter(n=>!n.startsWith('harness-spec/')),known=new Set(names),cache=new Map(),dependencies=new Map();
 const read=name=>{if(!cache.has(name))cache.set(name,textFile(root,name));return cache.get(name);};
 let frontier=focus.filter(n=>known.has(n)&&!excluded(n));
 for(let depth=0;depth<2;depth++){
  const next=[];
  for(const name of frontier){
   let text;try{text=read(name);}catch{continue;}
   const refs=[...text.matchAll(/(?:\bfrom\s*|\bimport\s*|\brequire\s*\(|\bimport\s*\()\s*["'](\.[^"']+)["']/g)].map(m=>m[1]);
   for(const match of text.matchAll(/\bfrom\s+([.\w]+)\s+import\b/g)){
    const spec=match[1],dots=spec.match(/^\.+/)?.[0].length||0;
    const tail=spec.slice(dots).replaceAll('.','/');
    refs.push(dots?'../'.repeat(Math.max(0,dots-1))+'./'+tail:'/'+tail);
   }
   for(const ref of refs){
    const stem=ref.startsWith('/')?ref.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(name),ref));
    for(const candidate of [stem,...['.mjs','.js','.cjs','.ts','.tsx','.jsx','.py','/index.mjs','/index.js','/index.ts','/__init__.py'].map(ext=>stem+ext)]){
     if(known.has(candidate)&&!excluded(candidate)&&!focus.includes(candidate)&&!dependencies.has(candidate)){
      dependencies.set(candidate,{from:name,depth:depth+1});next.push(candidate);break;
     }
    }
    if(dependencies.size>=80)break;
   }
   if(dependencies.size>=80)break;
  }
  frontier=next;if(dependencies.size>=80)break;
 }
 const terms=queryTerms(query),scores=new Map();let scannedBytes=0;
 for(const name of names){
  if(excluded(name))continue;
  const lower=name.toLowerCase();let score=terms.reduce((n,t)=>n+(lower.includes(t)?12:0),0);
  if(terms.length&&scannedBytes<8*1024*1024){try{const text=read(name);scannedBytes+=Buffer.byteLength(text);const lowerText=text.toLowerCase();score+=terms.reduce((n,t)=>n+(lowerText.includes(t)?2:0),0);}catch{}}
  scores.set(name,score);
 }
 const scoped=name=>path.posix.dirname(name)==='.'||!focus.length||focus.some(f=>f.startsWith(path.posix.dirname(name)+'/'))||[...dependencies.keys()].some(f=>f.startsWith(path.posix.dirname(name)+'/'));
 const priority=name=>instruction(name)?(scoped(name)?200000:-1):focus.includes(name)?100000:dependencies.has(name)?90000:(scores.get(name)||0)*100+(focus.some(f=>path.posix.dirname(f)!=='.'&&name.startsWith(path.posix.dirname(f)+'/'))?10:0);
 names.sort((a,b)=>priority(b)-priority(a)||a.localeCompare(b));
 return {names,read,dependencies,scores,terms,priority,scannedBytes};
}
export function searchSources(root,query,{limit=8}={}){
 assert(typeof query==='string'&&query.trim()&&query.length<=4000,'Search needs 1..4000 characters');
 assert(Number.isInteger(limit)&&limit>0&&limit<=30,'Search limit must be 1..30');
 const selected=selectSources(root,[],query);
 const matches=[];
 for(const name of selected.names.filter(n=>(selected.scores.get(n)||0)>0).sort((a,b)=>selected.scores.get(b)-selected.scores.get(a)||a.localeCompare(b))){
  try{const text=selected.read(name);matches.push({path:name,score:selected.scores.get(name),sha256:digest(text),...excerpt(text,1600,selected.terms)});}catch{continue;}
  if(matches.length>=limit)break;
 }
 return {query,matches,scannedBytes:selected.scannedBytes,notice:'Bounded lexical search; static dependency hints are not an AST or exhaustive reference graph.'};
}
export function buildContext(root,{focus=[],query='',budget=90000,chunk=12000,focusChunk=chunk}={}){
 assert(Number.isInteger(budget)&&budget>=1000&&budget<=150000,'Context budget must be 1000..150000');
 assert(Array.isArray(focus)&&focus.every(x=>typeof x==='string'),'Context focus must contain paths');
 assert(Number.isInteger(focusChunk)&&focusChunk>0&&focusChunk<=60000,'Focused context chunk must be 1..60000');
 assert(typeof query==='string'&&query.length<=4000,'Context query must be at most 4000 characters');
 const selected=selectSources(root,focus,query),{names}=selected;
 const entries=[],pieces=[];let remaining=budget;
 for(const name of names){
   const entry={path:name,status:'omitted',reason:null};entries.push(entry);
   if(excluded(name)){entry.reason='excluded-sensitive-or-managed';continue;}
   if(selected.priority(name)<0){entry.reason='instructions-outside-focused-scope';continue;}
   if(remaining<=100){entry.reason='budget';continue;}
   let text;try{text=selected.read(name);}catch(error){entry.reason=error.message;continue;}
   const limit=Math.min(instruction(name)?40000:focus.includes(name)?focusChunk:chunk,remaining-100);
   const range=excerpt(text,limit,instruction(name)?[]:selected.terms),{content}=range;remaining-=content.length+100;
   Object.assign(entry,{status:content.length===text.length?'included':'partial',reason:content.length===text.length?null:'chunk-limit',characters:text.length,includedCharacters:content.length,totalLines:text.split(/\r?\n/).length,sha256:digest(text),startLine:range.startLine,endLine:range.endLine,selection:focus.includes(name)?'focus':selected.dependencies.has(name)?'static-dependency':instruction(name)?'instructions':selected.scores.get(name)?'query':'inventory',dependency:selected.dependencies.get(name)||null});
   pieces.push((instruction(name)?'SCOPED INSTRUCTIONS ':'SOURCE ')+name+' [lines '+range.startLine+'..'+range.endLine+']\n'+content+(entry.status==='partial'?'\n[PARTIAL: request further lines through contextRequests]':''));
 }
 const manifest={version:1,focus,query,budget,entries,retrieval:{scannedBytes:selected.scannedBytes,dependencyDepth:2,dependencyLimit:80,method:'bounded lexical search and static import hints'},notice:'Partial and omitted files have NOT been fully read; request source ranges before editing them. Dependency hints are not an exhaustive graph.'};
 const summary=entries.map(e=>e.path+' '+e.status+(e.totalLines?' [total lines: '+e.totalLines+']':'')+(e.reason?' ('+e.reason+')':'')).join('\n');
 return {manifest,text:'CONTEXT MANIFEST\n'+summary.slice(0,18000)+(summary.length>18000?'\n[Inventory abbreviated; full manifest in .harness/context-manifest.json]':'')+'\n\n'+pieces.join('\n\n')};
}
