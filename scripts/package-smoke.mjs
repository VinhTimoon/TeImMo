import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
const npm=process.env.npm_execpath;
if(!npm)throw new Error('Run through npm run test:package');
fs.mkdirSync(path.join(root,'.cache'),{recursive:true});
const prefix=fs.mkdtempSync(path.join(root,'.cache','release-check-'));
function run(args){
 const result=spawnSync(process.execPath,[npm,...args],{cwd:root,encoding:'utf8',timeout:120000});
 if(result.error||result.status!==0)throw new Error(result.error?.message||result.stderr||result.stdout);
 return result.stdout;
}
try {
const packed=JSON.parse(run(['pack','--ignore-scripts','--json','--pack-destination',prefix]));
const names=new Set(packed[0].files.map(file=>file.path));
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
const allowed=new Set([...JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).files,'package.json']);
for(const required of allowed)if(!names.has(required))throw new Error('Package missing '+required);
for(const file of names)if(!allowed.has(file))throw new Error('Non-core file in package: '+file);
for(const file of names)if(/^(?:\.harness|\.cache|reports|examples)\/|(?:^|\/)\.env(?:\.|$)/.test(file))throw new Error('Private file in package: '+file);
run(['install','--prefix',prefix,'--ignore-scripts','--no-audit','--no-fund','--offline',path.join(prefix,packed[0].filename)]);
const test=spawnSync(process.execPath,[path.join(root,'tests/package-smoke.mjs'),path.join(prefix,'node_modules/teimmo/cli.mjs')],{cwd:root,stdio:'inherit',timeout:120000});
if(test.error)throw test.error;
process.exitCode=test.status??1;
} finally {
 if(path.dirname(prefix)!==path.join(root,'.cache')||!path.basename(prefix).startsWith('release-check-'))throw new Error('Unexpected cleanup path');
 fs.rmSync(prefix,{recursive:true,force:true});
}
