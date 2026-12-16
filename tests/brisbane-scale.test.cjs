const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {scaleScene,scaleFrame,showScale}=require('../public/brisbane-scale.js');

test('The five actual cutterhead meshes share one plane and the reference figure stands exactly 1.75 m high',()=>{
  const {heads,worker}=scaleScene(T);
  const person=new T.Box3().setFromObject(worker,true);
  assert.ok(Math.abs(person.min.y)<1e-6&&Math.abs(person.max.y-1.75)<1e-6);
  const sizes=[4.5,4,3,1.5,1];
  assert.equal(heads.length,sizes.length);
  const matrix=new T.Matrix4(),v=new T.Vector3();
  let edge=-Infinity;
  for(const [i,head] of heads.entries()){
    assert.ok(head.name.startsWith('Cutterhead'));
    assert.equal(head.position.z,0);
    let max=0;
    for(const part of head.children){
      const vertices=part.geometry.attributes.position;
      for(let j=0;j<part.count;j++){
        part.getMatrixAt(j,matrix);
        for(let k=0;k<vertices.count;k++){
          v.fromBufferAttribute(vertices,k).applyMatrix4(matrix).multiply(head.scale);
          max=Math.max(max,v.x*v.x+v.y*v.y)
        }
      }
    }
    const radius=Math.sqrt(max);
    assert.ok(Math.abs(2*radius-sizes[i])<1e-5);
    assert.ok(Math.abs(head.position.y-radius-.10)<1e-5);
    assert.ok(head.position.x-radius>edge);
    assert.ok(head.position.x-radius>person.max.x||head.position.x+radius<person.min.x);
    edge=head.position.x+radius
  }
});

test('One camera scale keeps all five badges separate, below the tour tag and above their own cutter',()=>{
  for(const width of [300,336,370,400,496,500,520,760,800,960,1212]){
    for(const ratio of [1,1.25,1.6,2]){
      const h=Math.max(250,width/ratio);
      const {labels,badge,foot,pixels,deck}=scaleFrame(width,h);
      assert.ok(pixels>0&&deck+badge<h-foot);
      for(const [i,a] of labels.entries()){
        assert.ok(a.x-a.w/2>0&&a.x+a.w/2<width&&a.y>50);
        assert.ok(a.y+badge<a.end&&a.end<deck);
        for(const b of labels.slice(i+1)){
          assert.ok(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.y-b.y)>badge)
        }
      }
    }
  }
});

test('Selecting a size changes only the reference and output, and leaving the page frees the scene',t=>{
  const before={document:global.document,window:global.window,ResizeObserver:global.ResizeObserver};
  t.after(()=>{for(const [key,v] of Object.entries(before))if(v===undefined)delete global[key];else global[key]=v});
  let ui=[],destroyed=0,disconnected=0,gl=0,drawn,freed=0;
  function element(name){
    const node={name,clientWidth:720,clientHeight:450,style:{},append(){},setAttribute(k,v){this[k]=v},remove(){this.removed=true},focus(){}};
    ui.push(node);return node
  }
  global.document={createElement:element};
  global.ResizeObserver=class{observe(){}disconnect(){disconnected++}};
  global.window={THREE:{...T,WebGLRenderer:class{
    shadowMap={};
    setPixelRatio(){}setSize(){}
    render(scene,camera){assert.ok(camera.isOrthographicCamera);drawn=scene}
    dispose(){destroyed++}forceContextLoss(){gl++}
  }}};
  const signal=new AbortController(),host=element('host');
  const leave=showScale(host,signal.signal);
  const label=ui.find(n=>n.name==='strong'),amount=ui.find(n=>n.textContent?.includes('m³'));
  assert.match(label.textContent,/4\.5 m cut/);
  assert.match(amount.textContent,/15\.9 m³/);
  const faces=drawn.children.filter(o=>o.name.startsWith('Cutterhead'));
  const poses=faces.map(h=>h.position.clone());
  ui.find(n=>n.textContent==='1 m').onclick();
  assert.match(amount.textContent,/0\.79 m³/);
  assert.deepEqual(faces.map(h=>h.position),poses);
  faces[0].children[0].geometry.addEventListener('dispose',()=>freed++);
  signal.abort();leave();
  assert.deepEqual([destroyed,disconnected,gl,freed],[1,1,1,1]);
  const n=ui.length;
  showScale(host,signal.signal);assert.equal(ui.length,n)
});
