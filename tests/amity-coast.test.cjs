const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const frames=require('../public/images/amity-coast/frames.json')
const read=(file,encoding)=>readFileSync(join(__dirname,'../public',file),encoding)

// Read the baseline or progressive start-of-frame marker, skipping metadata.
function jpegSize(data,name){
 assert.equal(data.readUInt16BE(0),0xffd8,name)
 for(let p=2;p+9<data.length;){
  assert.equal(data[p++],0xff,name)
  while(data[p]===0xff)p++
  const marker=data[p++],length=data.readUInt16BE(p)
  assert.ok(length>=2&&p+length<=data.length,name+' invalid segment')
  if(marker===0xda)break
  if(marker===0xc0||marker===0xc2){
   assert.ok(length>=8,name)
   return [data.readUInt16BE(p+5),data.readUInt16BE(p+3)]
  }
  p+=length
 }
 assert.fail(name+' missing JPEG dimensions')
}

test('Every Sand drift image matches its registered pixel dimensions',()=>{
 for(const [name,frame] of Object.entries(frames)){
  assert.equal(frame.length,6,name)
  assert.ok(frame.every(Number.isFinite),name)
  const [west,south,east,north,width,height]=frame
  assert.ok(west<east&&south<north&&width>0&&height>0,name)
  const data=read('images/amity-coast/'+name+'.jpg')
  assert.deepEqual(jpegSize(data,name),[width,height],name)
 }
})

test('The overview spans both bypasses and South Passage, with detail around each inlet',()=>{
 // Approximate landmarks independent of the map labels, in longitude and latitude.
 const sites={
  amity:[[153.438,-27.401],[153.410,-27.367]],
  jumpinpin:[[153.443,-27.742]],
  spit:[[153.429,-27.941],[153.431,-27.932]],
  tweed:[[153.552,-28.176],[153.551,-28.163],[153.529,-28.166]]
 }
 function covers(name,points){
  assert.ok(frames[name],name)
  const [west,south,east,north]=frames[name]
  for(const [lon,lat] of points)assert.ok(west<lon&&lon<east&&south<lat&&lat<north,name+' misses '+[lon,lat])
 }
 for(const [name,points] of Object.entries(sites))covers(name,points)
 const north=[...sites.amity,...sites.jumpinpin,[153.544,-27.43],[153.414,-27.35]]
 const south=[...sites.spit,...sites.tweed]
 covers('north',north)
 covers('south',south)
 covers('region',[...north,...south])
 covers('wide',[...north,...south])
})

test('Sand drift credits identify Queensland aerial imagery and the 2025 Sentinel mosaic',()=>{
 const credits=read('qsat-credits.txt','utf8')
 assert.ok(credits.includes('images/amity-coast/frames.json'))
 assert.match(credits,/Spit and Tweed.*Latest State Program/i)
 assert.match(credits,/State of Queensland/)
 assert.match(credits,/LatestStateProgram_AllUsers/)
 assert.match(credits,/EOxCloudless/i)
 assert.match(credits,/cloudless\.eox\.at/)
 assert.match(credits,/EOX IT Services GmbH/)
 assert.match(credits,/modified Copernicus Sentinel data 2025/i)
 assert.match(credits,/CC BY-NC-SA 4\.0/i)
})
