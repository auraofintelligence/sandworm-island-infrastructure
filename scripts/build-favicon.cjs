// Browser icon packaging only. Run with Node and sharp available at build time.
// Keep the original 100px artwork intact. Its visible pixels occupy x 11–87,
// y 12–89. Outside that area the alpha is at most 19/255 (quantisation noise).
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../public');
const art = fs.readFileSync(path.join(root, 'sandworm-mark.png')).toString('base64');

function render(size) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
    'width="'+size+'" height="'+size+'" viewBox="10 12 78 78">' +
    '<image width="100" height="100" xlink:href="data:image/png;base64,'+art+'"/></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function build() {
  const sizes = [16,32,48];
  const frames = await Promise.all(sizes.map(render));
  const header = Buffer.alloc(6+16*sizes.length);
  header.writeUInt16LE(1,2); // ICONDIR
  header.writeUInt16LE(sizes.length,4);
  let offset = header.length;
  sizes.forEach((size,i)=>{
    const index = 6+16*i;
    header[index] = header[index+1] = size;
    header.writeUInt16LE(1,index+4);
    header.writeUInt16LE(32,index+6);
    header.writeUInt32LE(frames[i].length,index+8);
    header.writeUInt32LE(offset,index+12);
    offset += frames[i].length;
  });
  fs.writeFileSync(path.join(root,'sandworm-mark-full.png'),await render(78));
  fs.writeFileSync(path.join(root,'favicon.ico'),Buffer.concat([header,...frames]));
}
build().catch(error => {console.error(error);process.exitCode=1});
