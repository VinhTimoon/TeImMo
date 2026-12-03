import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
const git=spawnSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'});
if(git.status!==0)throw new Error(git.stderr);
const files=[...new Set(git.stdout.split('\0').filter(Boolean))], candidates=new Set(files),errors=[];
for(const required of ['LICENSE','NOTICE','README.md','CONTRIBUTING.md','SECURITY.md','CHANGELOG.md'])if(!candidates.has(required))errors.push('Missing publication file: '+required);
const banned=/^(?:\.harness|\.cache|node_modules|reports|examples)\/|(?:^|\/)\.env(?:\.|$)|(?:^|\/)\.npmrc$|\.(?:pem|key|tgz|zip|log)$/i;
const secret=/(?:gh[pousr]_[A-Za-z0-9]{30,}|npm_[A-Za-z0-9]{30,}|sk-(?:proj-)?[A-Za-z0-9_-]{40,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
for(const file of files){
 if(banned.test(file))errors.push('Private/generated publication candidate: '+file);
 const absolute=path.join(root,file);
 if(!fs.existsSync(absolute)){errors.push('Missing candidate: '+file);continue;}
 if(fs.lstatSync(absolute).isSymbolicLink()){errors.push('Symlink candidate: '+file);continue;}
 const text=fs.readFileSync(absolute,'utf8');
 if(secret.test(text))errors.push('Possible credential in '+file);
 if(file.endsWith('.md'))for(const match of text.matchAll(/\]\(([^)]+)\)/g)){
  const target=match[1].split('#')[0];
  if(!target||/^[a-z]+:/i.test(target))continue;
  const resolved=path.relative(root,path.resolve(path.dirname(absolute),target)).replaceAll('\\','/');
  if(!candidates.has(resolved))errors.push('Link outside publication files: '+file+' -> '+target);
 }
}
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'))),lock=JSON.parse(fs.readFileSync(path.join(root,'package-lock.json')));
if(pkg.version!==lock.version||pkg.version!==lock.packages[''].version)errors.push('Version mismatch');
if(pkg.license!=='Apache-2.0')errors.push('License metadata mismatch');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Release source checks passed: ${files.length} candidate files; licensing, links and credential patterns checked. Remote CI and live providers are separate gates.`);
