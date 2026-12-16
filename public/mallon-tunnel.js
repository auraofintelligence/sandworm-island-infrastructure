import {hangerOffsets,runSeparation as separation} from './mallon-idlers.js';
import {linerKit} from './mallon-liners.js';

// Local frame looking down the drive. +Z is the direction of spoil travel.
// Equipment proportions are illustrative. The liner shape comes from the yard.
export function createTunnel(T,d,p){
 const scene=new T.Scene(),root=new T.Group(),kit=linerKit(T,d,p);
 scene.background=new T.Color(0x131f27);
 scene.fog=new T.FogExp2(0x233038,.067);
 const radius=1.8288,scale=(d.inner/2)/radius,step=p.width/scale;
 scene.add(root);
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
 const mat=(color,metalness=.12,roughness=.66)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const black=mat(0x1a2026),belt=mat(0x282932,.05,.83),steel=mat(0xb1babd,.55,.36),
 white=mat(0xdce0dd,.34,.45),zinc=mat(0x717d86,.48),orange=mat(0xdf5b23,.26,.39),
 gold=mat(0xe8b846,.04),rib=mat(0xb68636),copper=mat(0xa9442d,.25),
 dark=mat(0x37434c,.47),teal=mat(0x076c71,.3),
 lamp=new T.MeshBasicMaterial({color:0xfffaf3});
 // Batch repeated hardware by material and shape.
 const cube=new T.BoxGeometry(),pipe=new T.CylinderGeometry(1,1,1,24),
 hex=new T.CylinderGeometry(1,1,1,6),batch=new Map(),o=new T.Object3D();
 function add(g,m,x,y,z,a=1,b=1,c=1,rot=0){
   o.position.set(x,y,z);o.scale.set(a,b,c);
   if(typeof rot==='number')o.rotation.set(0,0,rot);else o.quaternion.copy(rot);
   o.updateMatrix();
   const key=g.uuid+m.uuid;
   if(!batch.has(key))batch.set(key,{g,m,matrices:[]});
   batch.get(key).matrices.push(o.matrix.clone())
 }
 const box=(m,...a)=>add(cube,m,...a);
 function rod(m,a,b,r,g=pipe){
   const A=V(...a),B=V(...b),dir=B.clone().sub(A),mid=A.lerp(B,.5);
   add(g,m,...mid.toArray(),r,dir.length(),r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 const line=(m,x,y,z,r,length)=>rod(m,[x,y,z-length/2],[x,y,z+length/2],r);
 // Small contrast variations in cast surfaces and shadow around the ceiling.
 const concrete=kit.material();
 concrete.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nlocalPos=(instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pos=localPos;
      float aggregate=fract(sin(dot(floor(pos*460.),vec3(12.9898,78.233,39.54)))*43758.5453);
      float edge=mix(.72,1.,smoothstep(0.,.18,abs(fract(pos.z/${step.toFixed(7)})-.5)));
      float occlusion=smoothstep(1.3,1.82,pos.y)*exp(-pos.x*pos.x*1.7);
      diffuseColor.rgb*=edge*(.89+.13*aggregate-.46*occlusion);
    `)
 };
 const length=14,count=Math.ceil(length/step);
 for(let i=-count;i<=count;i++){
   for(const part of p.parts)add(kit.make(part,true,false),concrete,0,0,i*step,1/scale,1/scale,1/scale,part.angle+(i%2?Math.PI/d.pieces:0))
 }
 // Dark joins behind the segment edges.
 const shell=new T.Mesh(new T.CylinderGeometry(radius+.045,radius+.045,32,80,1,true),new T.MeshBasicMaterial({color:0x373a39,side:T.BackSide}));
 shell.rotation.x=Math.PI/2;root.add(shell);
 line(dark,0,0,-14.2,radius,.25);line(black,0,0,-14,1.56,.2);
 for(let i=0;i<24;i++){
   const t=i*Math.PI/12;
   line(steel,1.65*Math.cos(t),1.65*Math.sin(t),-14,.035,.25)
 }
 box(zinc,0,-.08,-13.85,2.15,1.78,.92);box(black,0,-.32,-13.34,1.84,1.21,.14);
 box(orange,0,.45,-13.34,1.94,.07,.08);
 for(const s of [-1,1]){
   box(white,s*1.09,-.06,-13.12,.18,1.84,1.5);
   box(lamp,s*.89,.64,-13.23,.25,.043,.05);
   rod(steel,[s*1.1,-1.2,-13.4],[s*1.1,.85,-13.4],.08);
   box(zinc,s*.49,1.05,-13,.09,.48,2)
 }
 // Crown frame. Two anchor shoes meet the curved precast lining.
 const x=.59,theta=Math.asin(x/radius),crown=Math.sqrt(radius*radius-x*x);
 // Three linked idlers hang between the uprights. Keep the space below
 // them open. The second row is an illustrative return layout.
 const spinners=[],drum=new T.CylinderGeometry(1,1,1,36);
 const finish=mat(0xed6c34,.15,.51),joint=mat(0xceb28a,.36,.51);
 finish.vertexColors=true;
 const colours=[],points=drum.attributes.position;
 for(let i=0;i<points.count;i++){
   const shade=points.getZ(i)>.974?.77:1;
   colours.push(shade,shade,shade)
 }
 drum.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 function idler(x1,y1,x2,y2,z,sign){
   const span=Math.hypot(x2-x1,y2-y1);
   const pose=new T.Matrix4().makeRotationZ(Math.atan2(y2-y1,x2-x1)-Math.PI/2);
   pose.setPosition((x1+x2)/2,(y1+y2)/2,z);
   spinners.push({pose,span,sign})
 }
 function hanger(z,offsets){
   const drop=-offsets.at(-1);
   for(const s of [-1,1]){
     const angle=-s*theta;
     box(dark,s*x,crown-.009,z,.221,.022,.26,angle);
     box(white,s*x,crown-.036,z,.217,.042,.255,angle);
     box(white,s*.685,1.545,z,.044,.234,.097);
     box(white,s*.628,1.431,z,.153,.039,.098);
     box(dark,s*.556,1.451,z,.046,.488,.074,s*.228);
     box(dark,s*.598,1.248-drop/2,z,.048,.132+drop,.068);
     for(let k=0;k<4;k++)line(zinc,s*(.507+k*.025),1.659-.106*k,z,.013,.079);
     for(const a of [-1,1])for(const b of [-1,1]){
       const u=s*x+a*.077*Math.cos(angle),v=crown-.059+a*.077*Math.sin(angle);
       rod(zinc,[u,v,z+b*.086],[u,v-.008,z+b*.086],.023);
       rod(dark,[u,v-.006,z+b*.086],[u,v-.027,z+b*.086],.015,hex)
     }
   }
   for(const offset of offsets){
     const direction=offset===0?1:-1;
     for(const s of [-1,1]){
       line(steel,s*x,1.223+offset,z,.024,.084);line(dark,s*x,1.223+offset,z,.014,.094);
       rod(zinc,[s*.182,1.017+offset,z],[s*x,1.223+offset,z],.015);
       line(joint,s*.18,1.022+offset,z,.029,.048);
       line(steel,s*.18,1.022+offset,z,.013,.052)
     }
     rod(zinc,[-.185,1.025+offset,z],[.185,1.025+offset,z],.015);
     idler(-.54,1.198+offset,-.211,1.031+offset,z,direction);
     idler(-.155,1.025+offset,.155,1.025+offset,z,direction);
     idler(.211,1.031+offset,.54,1.198+offset,z,direction)
   }
 }
 const spacing=step*Math.max(1,Math.round(1.53/step));
 for(let i=-Math.floor(13/spacing);i<=Math.floor(13/spacing);i++)hanger(i*spacing,hangerOffsets(i));
 const rollers=new T.InstancedMesh(drum,finish,spinners.length);
 rollers.name='Suspended idlers';rollers.frustumCulled=false;root.add(rollers);
 const transform=new T.Matrix4(),spin=new T.Matrix4(),size=new T.Vector3();
 // Both runs use the same cupped section. No tray or crossrail.
 const profile=new T.Shape(),underside=[];
 for(let i=-48;i<=48;i++){
   const x=.54*i/48,u=Math.abs(x)-.185;
   const y=1.083+.508*(u<-.035?0:u>.035?u:(u+.035)**2/.14);
   underside.push([x,y])
 }
 profile.moveTo(...underside[0]);
 for(const [x,y] of underside.slice(1))profile.lineTo(x,y);
 for(const [x,y] of [...underside].reverse())profile.lineTo(x,y+.028);
 profile.closePath();
 const web=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:28,bevelEnabled:false}),belt);
 web.position.z=-14;web.name='Loaded belt';root.add(web);
 const empty=web.clone();empty.name='Proposed return belt';empty.position.y=-separation;root.add(empty);
 const marks=[new T.Group(),new T.Group()];
 const inks=[0xffbf4e,0x46efe2].map(color=>new T.MeshBasicMaterial({color}));
 for(const [i,group] of marks.entries()){
   group.name=i?'Return edge':'Loaded edge';root.add(group);
   const edge=new T.InstancedMesh(cube,inks[i],50);
   let index=0;
   for(let n=-12;n<=12;n++)for(const s of [-1,1]){
     edge.setMatrixAt(index++,new T.Matrix4().makeScale(.004,.020,.119).setPosition(s*.541,1.277-separation*i,n*1.2))
   }
   group.add(edge)
 }
 // The yellow flexible run and temporary lines are a visual interpretation.
 line(gold,-1.287,.795,0,.255,28);
 for(let z=-13.8;z<14;z+=.13)line(rib,-1.287,.795,z,.257,.008);
 const supplies=[[1.558,.446,.05,white],[1.602,.246,.047,steel],[1.62,.05,.033,white]];
 for(const [x,y,r,m] of supplies)line(m,x,y,0,r,28);
 for(let n=0;n<5;n++)line([black,orange,dark,dark,copper][n],1.321+n*.05,.748,0,.022,28);
 box(steel,1.425,.715,0,.273,.022,28);box(white,1.29,.764,0,.021,.114,28);
 for(let i=-8;i<=8;i++){
   const z=i*1.67;
   line(zinc,-1.287,.795,z,.264,.066);
   rod(steel,[-1.287,1.017,z],[-1.431,1.166,z],.025);
   box(zinc,1.671,.253,z,.054,1.04,.062);
   box(zinc,1.481,.68,z,.41,.045,.067);
   for(const [x,y,r] of supplies){
     box(steel,(x+1.7)/2,y,z,1.77-x,.036,.051);
     line(dark,x,y,z,r+.013,.057);line(orange,x,y,z,r+.017,.034)
   }
   if(i%2===0)for(const s of [-1,1]){
     const lx=s*.959;
     box(dark,lx,1.462,z,.108,.09,1.05,-s*.516);
     box(lamp,lx-s*.023,1.413,z,.094,.023,1,-s*.516);
   }
 }
 // A low carrier brings curved lining pieces towards the erector.
 box(dark,0,-1.408,0,1.96,.184,28);
 box(zinc,0,-1.309,0,2.13,.045,28);
 for(const s of [-1,1]){
   box(dark,s*.756,-1.255,0,.12,.085,28);box(steel,s*.756,-1.205,0,.082,.027,28);
   box(gold,s*.99,-1.281,0,.05,.011,28)
 }
 for(let z=-14;z<14;z+=.72)box(dark,0,-1.284,z,2,.012,.015);
 for(const {g,m,matrices} of batch.values()){
   const mesh=new T.InstancedMesh(g,m,matrices.length);
   matrices.forEach((M,i)=>mesh.setMatrixAt(i,M));root.add(mesh)
 }
 const carrier=new T.Group();
 root.add(carrier);
 function part(g,m,x,y,z,a,b,c){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);carrier.add(o);return o
 }
 const load=kit.material(0xeae6db),rows=Math.ceil(p.pieces/3),pitch=step+.14,deck=rows*pitch+.11;
 part(cube,black,0,-1.19,0,1.55,.021,deck);
 part(cube,dark,0,-1.088,0,1.86,.135,deck);
 part(cube,teal,0,-.98,0,2.024,.115,deck);
 for(let i=0;i<p.pieces;i++){
   const z=(Math.floor(i/3)-(rows-1)/2)*pitch,y=-.89+(i%3)*(p.thickness/scale+.044);
   part(kit.make(p.parts[i],true,true),load,0,y+d.outer/(2*scale),z,1/scale,1/scale,1/scale);
   for(const s of [-1,1])part(cube,black,s*.35,y+.002,z,.109,.057,step*.89)
 }
 for(const s of [-1,1]){
   for(let i=0;i<=rows;i++){
     const wheel=part(pipe,black,s*.754,-1.113,(deck-.42)*(i/rows-.5),.099,.16,.099);wheel.rotation.z=Math.PI/2
   }
   for(const j of [-1,1]){
     part(cube,zinc,s*.704,-1.003,j*deck/2,.426,.175,.058);
     part(cube,j>0?orange:lamp,s*.704,-1.003,j*(deck/2+.036),.289,.049,.023)
   }
 }
 // A periodic, uneven surface moves as a continuous ribbon of wet spoil. The
 // animation leaves the yard inventory untouched.
 const bed=new T.PlaneGeometry(.832,32,44,720),pos=bed.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getY(i),u=x/.416,phase=z*Math.PI/2;
   const ripple=Math.sin(5*phase+7*u)*.012+Math.sin(13*phase-6*u)*.009+Math.cos(phase*3+u*9)*.008;
   const clumps=Math.pow(Math.max(0,Math.cos(phase*4+u*4)*Math.sin(phase*2-u*5)),2);
   const base=1.114+Math.max(0,Math.abs(x)-.18)*.51;
   const ridge=.047*Math.exp(-((u+.18*Math.sin(phase*3))**2)*8);
   const h=(1-u*u)*(.141+ridge+ripple+.018*Math.sin(phase)+.04*clumps+.009*Math.sin(189*x+Math.cos(53*phase)));
   pos.setXYZ(i,x,base+h,z)
 }
 bed.computeVertexNormals();
 const wet=mat(0x886035,.06,.31);wet.side=T.DoubleSide;
 const sand=new T.Mesh(bed,wet);root.add(sand);
 const parallel=new T.DirectionalLight(0xe3edff,.93);parallel.position.set(.45,1,4);scene.add(parallel);
 scene.add(new T.HemisphereLight(0xfffcf2,0x8b94a0,1.16));
 for(const [x,y,z,power,range] of [[.75,1.28,1.09,2.1,4.6],[-.89,1.4,-2.94,3.95,5.45],[.81,.77,-6.75,3.9,6],[-.61,.26,-11.42,4.12,5.2],[-.73,1.15,5.8,3.3,6],[.09,1.574,.58,.32,1.6]]){
   const light=new T.PointLight(x>0?0xfff3dd:0xe4f3ff,power,range,1.53);
   light.position.set(x,y,z);scene.add(light)
 }
 const cameras=[
   {name:'Behind the machine',description:'Curved wall segments travel towards the tunnel boring machine. The belt overhead carries wet sand back to Mallon Street North.',eye:[.04,-.17,4.9],target:[0,.12,-4],fov:64},
   {name:'Inside the conveyor',description:'Look along the top of the moving sand. The paired steel hangers on either side hold the belt up against the tunnel roof.',eye:[-.011,1.419,.905],target:[0,1.407,-2.37],fov:58},
   {name:'Ceiling fixings',description:'The plate meets the curved lining above the belt. The bolts and brace show one possible fixing arrangement.',eye:[.04,1.403,.504],target:[.585,1.599,0],fov:48},
   {name:'Belt rollers',description:'Looking up, the empty return hides the loaded run. Switch to Side view to see the two sets of hanging rollers.',eye:[.13,-.19,1.20],target:[-.18,.865,-1.11],fov:54},
   {name:'Temporary air duct',description:'The yellow tube is shown as a possible air duct for construction. Its purpose in the footage is unconfirmed.',eye:[-.184,.353,2.27],target:[-1.288,.749,-.15],fov:55},
   {name:'Temporary lines',description:'A cable tray and pipes run along the right wall in this example. The footage does not identify the contents or pressure.',eye:[.31,.34,1.795],target:[1.52,.417,-.36],fov:51},
   {name:'Segment delivery',description:'A low carrier brings stacks of curved pieces under the belt. The next camera shows the unloading rail.',eye:[1.244,.244,3.08],target:[0,-.561,.1],fov:57}
 ];
 function update(seconds,moving=true){
   if(!moving)return;
   const out=d.wetRate!==0?d.outSpeed??1.5:0,inward=d.inSpeed??1;
   const travelOut=seconds*out/scale;
   sand.position.z=travelOut%4-2;

   marks[0].position.z=travelOut%1.2;
   marks[1].position.z=-(travelOut%1.2);
   spinners.forEach(({pose,span,sign},i)=>{
     spin.makeRotationY(sign*travelOut/.058);
     transform.multiplyMatrices(pose,spin).scale(size.set(.058,span,.058));
     rollers.setMatrixAt(i,transform)
   });
   rollers.instanceMatrix.needsUpdate=true;
   // Repeat the delivery once it is behind the machine, out of sight.
   const travel=13+deck/2;
   carrier.position.z=travel-((seconds*inward/scale+travel-1.65)%(2*travel))
 }
 update(0);
 const side={name:'Two suspended runs',eye:[1.268,1.041,.797],target:[.39,1.125,-.244],fov:47,
   description:'Gold heads to the yard. Teal returns to the TBM. This trial puts return rollers on every second hanger. The gap and spacing need testing under load.'};
 return {scene,cameras,update,side}
}
