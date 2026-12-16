// Run with Node 22+ to rebuild the local NOAA elevation sample without client requests.
// The grid is cell-centred and signed. Source heights use EGM2008 metres.
const fs=require('node:fs'),path=require('node:path');
const source='https://coastwatch.pfeg.noaa.gov/erddap/griddap/ETOPO_2022_v1_15s.csv?z%5B(-28.10):1:(-26.45)%5D%5B(152.75):1:(154.65)%5D';
async function main(){
 const csv=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):await fetch(source).then(r=>r.text());
 const rows=csv.trim().split(/\r?\n/).slice(2).map(row=>row.split(',').map(Number));
 const [south,west]=rows[0],cols=rows.findIndex(([lat])=>lat!==south),height=rows.length/cols;
 if(cols!==457||height!==398||!rows.every(([y,x,z],i)=>Number.isFinite(z)&&Math.abs(y-south-Math.floor(i/cols)/240)<1e-6&&Math.abs(x-west-(i%cols)/240)<1e-6))throw Error('Unexpected grid coordinates');
 const lines=[];
 for(let i=0;i<rows.length;i+=cols)lines.push(rows.slice(i,i+cols).map(r=>Math.round(r[2])).join(','));
 fs.writeFileSync(path.join(__dirname,'../public/point-lookout-grid.js'),
   '// NOAA NCEI ETOPO 2022, 15 arc-second relief, rounded to metres. doi:10.25921/fd45-gt74\n// '+source+
   '\nexport const south='+south+',west='+west+',cols='+cols+',height='+height+',cells=new Int16Array([\n'+lines.join(',\n')+'\n]);\n')
}
main().catch(err=>{console.error(err);process.exitCode=1});
