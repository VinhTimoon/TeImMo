import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {assert,digest,inventory,relativeFile} from './artifacts.mjs';

const omitted = name => name.split('/').some(p=>['.git','.harness','node_modules','.cache','.codex','.aws','.ssh'].includes(p.toLowerCase())) || /(^|\/)\.env(?:\.|$)|(^|\/)(\.npmrc|\.netrc)$|\.(pem|key|p12|pfx)$|(^|\/)id_(rsa|ed25519|ecdsa|dsa)$/i.test(name);
const fingerprint = file => {const s=fs.lstatSync(file);assert(s.isFile(),'Native workspace requires ordinary files');return digest(fs.readFileSync(file))+':'+(s.mode&0o111);};

// An independent snapshot, never a checkout/reset/commit in the user's repository.
export function prepareWorkspace(root,destination,required=[]) {
  relativeFile(root,path.relative(root,destination).replaceAll('\\','/'));
  assert(!fs.existsSync(destination),'Native workspace already exists');
  fs.mkdirSync(destination,{recursive:true});
  const names=new Set([...inventory(root),...required]);
  const spec=path.join(root,'harness-spec');
  if(fs.existsSync(spec))for(const name of fs.readdirSync(spec))names.add('harness-spec/'+name);
  const baseline={},excluded=[];
  for(const name of [...names].sort()){
    if(omitted(name)){assert(!required.includes(name),'Required native input excluded: '+name);excluded.push(name);continue;}
    const source=relativeFile(root,name);
    if(!fs.existsSync(source))continue;
    const target=relativeFile(destination,name),stat=fs.lstatSync(source);
    assert(stat.isFile(),'Native snapshot requires ordinary files: '+name);
    fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);fs.chmodSync(target,stat.mode);
    baseline[name]=fingerprint(target);
  }
  assert(spawnSync('git',['init','-q'],{cwd:destination,windowsHide:true}).status===0,'Native git init failed');
  return {directory:destination,baseline,excluded};
}

export function collectWorkspace(workspace,{allowed,frozen=[]}){
  assert(Array.isArray(allowed)&&allowed.length,'Native execution requires approved task files');
  const root=workspace.directory,files=[];
  // Existing files and approved paths are inspected even if the worker changes ignore rules.
  const names=new Set([...Object.keys(workspace.baseline),...inventory(root),...allowed]);
  for(const name of [...names].sort()){
    const file=relativeFile(root,name),before=workspace.baseline[name];
    assert(!before||fs.existsSync(file),'Native deletions are not supported: '+name);
    if(!fs.existsSync(file))continue;
    const after=fingerprint(file);if(before===after)continue;
    assert(!name.startsWith('harness-spec/')&&!frozen.some(x=>x.toLowerCase()===name.toLowerCase()),'Frozen acceptance contract changed in native workspace: '+name);
    assert(allowed.includes(name),'File outside approved task boundary: '+name);
    const data=fs.readFileSync(file);assert(data.length<=4*1024*1024&&!data.includes(0),'Native output must be text under 4 MiB');
    const content=new TextDecoder('utf-8',{fatal:true}).decode(data);
    if(before)assert(before.split(':').at(-1)===after.split(':').at(-1),'Native mode changes are not supported: '+name);
    files.push({path:name,content});
  }
  return files;
}
