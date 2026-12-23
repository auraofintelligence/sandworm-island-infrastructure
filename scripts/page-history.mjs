// node scripts/page-history.mjs [--check] [--message "Short public update"]
// Only public paths and content digests go in the register. File timestamps,
// build numbers and changes to the shared menu are not publication events.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,renameSync,writeFileSync} from 'node:fs';
import {join,posix,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {pages} from '../public/page-directory.js';

const register='page-history.json';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const shared=new Set([register,'navigation.css','tour-link.css','site-updates.js',
  'site.css','sandworm-mark-full.png','favicon.ico']);
const asset=/\.(?:m?js|css|json(?:\.gz)?|csv|txt|md|png|jpe?g|avif|gif|webp|svg|woff2?|pdf|glb|gltf|webm|mp4|mp3|wasm)$/i;
// A small number of loaders construct URLs from identifiers instead of
// literals. Keep these explicit so data changes only reach their readers.
const generatedURLs={
  'amity-coast.js':['frames.json','wide.jpg','region.jpg','north.jpg','south.jpg','amity.jpg','jumpinpin.jpg','spit.jpg','tweed.jpg'].map(file=>'images/amity-coast/'+file),
  'smbi-builder.js':['smbi-roads.json','smbi-points.json'],
  'smbi-subway.js':['smbi-roads.json','smbi-points.json','coochi-roads.json'],
  'tour-bay.js':['smbi-roads.json','coochi-roads.json'],
  'mallon-garden.js':['machine-garden/catalogue.json']
};

function meaningful(file,text){
  text=text.replaceAll('\r\n','\n');
  if(file.endsWith('.html')){
    text=text.replace(/<!--[\s\S]*?-->/g,'')
      .replace(/<header\b[^>]*class=["']mast["'][^>]*>[\s\S]*?<\/header>/gi,'')
      .replace(/<dialog\b[^>]*id=["']site-menu["'][^>]*>[\s\S]*?<\/dialog>/gi,'')
      .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,'')
      .replace(/\s+href\s*=\s*["'](?!https?:|\/\/)[^"']*\.html(?:[?#][^"']*)?["']/gi,'')
      .replace(/<link\b[^>]*>|<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi,tag=>{
        const url=tag.match(/(?:href|src)=["'](?:\.?\/)?([^"?#']+)/i)?.[1];
        return shared.has(url)?'':tag
      }).trim()
  }
  // site.js also contains the calculators. Only fingerprint that portion
  // on pages with a calculator, ignoring the shared menu code after it.
  if(file==='site.js')text=text.split('// A single directory for articles')[0].trim();
  return text.replace(/(\.(?:js|mjs|css|webp|png|jpe?g|json))\?v=[\w.-]+(?=["'\x60)])/gi,'$1')
}

function graph(root){
  // Inventory regular public files first. A reference cannot escape through
  // '..', point to a symbolic link, fetch a URL, or read a private pathname.
  const available=new Set();
  function inventory(folder=''){
    for(const entry of readdirSync(join(root,folder),{withFileTypes:true})){
      const file=posix.join(folder,entry.name);
      if(entry.name.startsWith('.')||shared.has(file))continue;
      if(entry.isDirectory())inventory(file);
      else if(entry.isFile()&&(asset.test(file)||file.endsWith('.html')))available.add(file)
    }
  }
  inventory();
  const cache=new Map();
  function read(file){
    if(cache.has(file))return cache.get(file);
    const bytes=readFileSync(join(root,file)),refs=new Set();
    let digest;
    if(/\.(?:html|css|m?js|svg|json)$/.test(file)){
      const text=meaningful(file,bytes.toString('utf8'));
      digest=hash(text);
      const calculators=/\bid=["'](?:cost|material|gravity)-form["']/.test(text);
      function add(value,frame=false){
        const name=value.split(/[?#]/,1)[0];
        if(!asset.test(name)&&!(frame&&name.endsWith('.html')))return;
        const path=name.startsWith('/')?name.slice(1):posix.join(posix.dirname(file),name);
        if(path==='site.js'&&!calculators)return;
        if(available.has(path))refs.add(path);
        else if(!name.includes('/')&&available.has('images/'+name))refs.add('images/'+name)
      }
      // Imports, side-effect imports, re-exports, fetch, inline HTML, image
      // references and CSS @import all use quoted local paths in this site.
      for(const [,value] of text.matchAll(/["'\x60]([./\w-]+(?:[?#][^"'\x60\s]*)?)["'\x60]/g)){
        add(value);
        if(['tour-scenes.js','island-tour.js','journey.js','station-3d.js'].includes(file)&&/^[\w-]+$/.test(value)){
          add('images/'+value+(value==='smbi-qsat'?'.jpg':'.webp'))
        }
      }
      for(const [,value] of text.matchAll(/\burl\(\s*["']?([^\s"')]+)/gi))add(value);
      for(const [,value] of text.matchAll(/\b(?:src|poster|href)\s*=\s*([^\s"'<>]+)/gi))add(value);
      for(const [,set] of text.matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/gi)){
        for(const item of set.split(','))add(item.trim().split(/\s/)[0])
      }
      for(const [,value] of text.matchAll(/<iframe\b[^>]*?\bsrc\s*=\s*["']([^"']+)/gi))add(value,true);
      // The shared stylesheet supplies two sheets. Track each only on pages that use it.
      if(file.endsWith('.html')){
        if(/class=["']isle i\d/.test(text))add('/images/island-projects.webp');
        if(/class=["']isle craft i\d/.test(text))add('/images/design-workshop.webp');
      }
      for(const path of generatedURLs[file]??[])add(path);
      if(file==='tunnel-ground.js'||file==='station-viewer.js'){
        const pattern=file==='tunnel-ground.js'?/^images\/qsat\/(?:overview-)?\d+-\d+\.(?:png|webp)$/:/^images\/gumpi-[\w-]+-site\.webp$/;
        for(const path of available)if(pattern.test(path))refs.add(path)
      }
    }else if(/\.(?:txt|md|csv)$/i.test(file)){
      // Git may check these downloads out as CRLF on Windows and LF on Linux.
      digest=hash(bytes.toString('utf8').replaceAll('\r\n','\n'));
    }else digest=hash(bytes);
    const node={digest,refs};
    cache.set(file,node);
    return node
  }
  return function dependencies(entry){
    if(!available.has(entry))throw Error('Registered page missing: '+entry);
    const seen=new Set([entry]);
    // Set iteration visits newly added dependencies and stops on cycles.
    for(const file of seen)for(const ref of read(file).refs)seen.add(ref);
    seen.delete(entry);
    const files=[entry,...[...seen].sort()];
    return files.map(file=>[file,read(file).digest])
  }
}

export function snapshot(root,entries,previous,{at=new Date().toISOString(),message=''}={}){
  if(previous&&previous.version!==1)throw Error('Unknown page history version');
  const dependencies=graph(root),records={},digests={},changed=[];
  for(const {href} of entries){
    const id=href.replace(/\.html$/,''),content=dependencies(href);
    if(!/^[\w-]+$/.test(id)||Object.hasOwn(records,id))throw Error('Invalid or duplicate page: '+href);
    const digest=hash(JSON.stringify(content)),prior=previous?.pages[id];
    for(const [file,value] of content)digests[file]=value;
    if(prior?.digest!==digest)changed.push(id);
    records[id]={updated:prior?.digest===digest?prior.updated:at,digest,files:content.map(([file])=>file)}
  }
  for(const id of Object.keys(previous?.pages??{}))if(!Object.hasOwn(records,id))changed.push(id);
  if(previous&&!changed.length)return previous;
  const history=[];
  if(previous){
    const before=previous.digests??{};
    const all=new Set([...Object.keys(digests),...Object.keys(before)]);
    const files=[...all].filter(file=>digests[file]!==before[file]).sort();
    history.push({at,pages:changed.sort(),files,...(message.trim()?{message:message.trim()}:{})},
      ...previous.history.slice(0,39))
  }
  return {version:1,generatedAt:at,pages:records,digests,history}
}

if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)){
  const {values}=parseArgs({options:{check:{type:'boolean'},message:{type:'string'}}});
  const root=resolve(import.meta.dirname,'../public'),path=join(root,register);
  const previous=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null;
  const next=snapshot(root,pages,previous,values);
  if(next===previous)console.log('Page history is current.');
  else if(values.check){
    console.error('Page history is stale. Run node scripts/page-history.mjs');
    process.exitCode=1
  }else{
    const temp=path+'.'+process.pid+'.tmp';
    writeFileSync(temp,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
    renameSync(temp,path);
    console.log(previous?'Updated pages: '+next.history[0].pages.join(', '):'Initial page register created without alerts.')
  }
}
