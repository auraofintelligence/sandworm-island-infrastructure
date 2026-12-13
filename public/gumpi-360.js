/* Local 2:1 field photographs. Project camera rays onto the sphere, never onto a flat image element. */
(() => {
  'use strict';
  const host = document.querySelector('.field360');
  if (!host) return;
  // File, title, Lab capture number, local time, opening yaw and pitch, and visual horizon adjustment in degrees.
  const scenes = {
    cliff: ['gumpi-bayly-cliff.webp','Cliff below Bayly Street',3,'1:50 pm',143,4,0],
    berth: ['gumpi-berth-360.webp','Ferry berth',13,'1:55 pm',-75,-5,-5.1],
    approach: ['gumpi-parking-approach.webp','Ferry approach',33,'2:07 pm',-32,-5,0],
    shore: ['gumpi-foreshore-360.webp','Junner Street foreshore',1,'1:49 pm',-122,-5,-2.2],
    rocks: ['gumpi-rocky-foreshore.webp','Rocky shoreline',15,'1:57 pm',79,-11,4.3]
  };
  const find = selector => host.querySelector(selector);
  const frame = find('.sphere-window'), picture = find('.sphere-picture');
  const caption = find('.sphere-caption'), status = find('.sphere-message');
  const expand = find('[data-view="expand"]'), picker = find('select');
  const pi = Math.PI, rad = pi / 180, limit = (v,a,b) => Math.max(a,Math.min(b,v));
  let scene, renderer, image, yaw, pitch, fov, width, height, raf, request = 0;
  let points = new Map(), pinch = 0, forceCPU = false;
  const canvas = () => {
    const c = document.createElement('canvas');
    picture.replaceChildren(c);
    return c;
  };
  // The texture's first row is the north pole. Longitude wraps horizontally.
  function gpu(c) {
    const gl = c.getContext('webgl',{alpha:false,antialias:false,depth:false});
    if (!gl) throw Error('No GPU');
    const program = gl.createProgram();
    function attach(kind,src) {
      const sh=gl.createShader(kind);
      gl.shaderSource(sh,src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error('Shader unavailable');
      gl.attachShader(program,sh); gl.deleteShader(sh);
    }
    attach(gl.VERTEX_SHADER, `attribute vec2 p; varying vec2 xy;
      void main(){ xy=p; gl_Position=vec4(p,0.,1.); }`);
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      uniform vec4 lens;
      uniform vec3 pose;
      uniform sampler2D sphere;
      varying vec2 xy;
      void main(){
        vec2 q=xy*lens.xy;
        float cp=cos(lens.w),sp=sin(lens.w);
        vec3 r=normalize(vec3(q.x,sp+q.y*cp,cp-q.y*sp));
        r.xz=mat2(cos(lens.z),-sin(lens.z),sin(lens.z),cos(lens.z))*r.xz;
        r.xy=mat2(pose.x,pose.y,-pose.y,pose.x)*r.xy;
        float u=fract(0.5+(atan(r.x,r.z)+pose.z)/6.28318530718);
        float v=0.5-asin(clamp(r.y,-1.0,1.0))/3.14159265359;
        gl_FragColor=texture2D(sphere,vec2(u,v));
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Shader link');
    gl.useProgram(program);
    const attr=gl.getAttribLocation(program,'p'), lens=gl.getUniformLocation(program,'lens'), pose=gl.getUniformLocation(program,'pose');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    c.addEventListener('webglcontextlost',e=>{
      e.preventDefault();forceCPU=true;
      if (image && c.isConnected) display(image);
    });
    return {c, load(img){
      if(img.width>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('Texture size');
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      if(gl.getError()!==gl.NO_ERROR)throw Error('Texture');
    },draw(x,y){
      gl.viewport(0,0,c.width,c.height);
      gl.uniform3f(pose,Math.cos(scene[6]*rad),Math.sin(scene[6]*rad),scene[4]*rad);
      gl.uniform4f(lens,x,y,(yaw-scene[4])*rad,pitch*rad);gl.drawArrays(gl.TRIANGLES,0,3);
    }};
  }
  // Software projection for browsers with WebGL unavailable. Reduce resolution while dragging.
  function cpu(c) {
    const out=c.getContext('2d',{alpha:false});
    let w,h,pixels,buffer;
    return {c,software:true,load(img){
      w=img.naturalWidth;h=img.naturalHeight;
      const source=document.createElement('canvas');source.width=w;source.height=h;
      const ctx=source.getContext('2d');ctx.drawImage(img,0,0);
      pixels=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
    },draw(x,y){
      const W=c.width,H=c.height;
      if (!buffer || buffer.width!==W || buffer.height!==H) buffer=out.createImageData(W,H);
      const dest=new Uint32Array(buffer.data.buffer);
      const a=scene[4]*rad,b=pitch*rad,cp=Math.cos(b),sp=Math.sin(b);
      const cy=Math.cos(yaw*rad-a),sy=Math.sin(yaw*rad-a),cr=Math.cos(scene[6]*rad),sr=Math.sin(scene[6]*rad);
      for(let j=0,k=0;j<H;j++){
        const dy=(1-(2*j+1)/H)*y, yy=sp+dy*cp, zz=cp-dy*sp;
        for(let i=0;i<W;i++){
          const dx=((2*i+1)/W-1)*x;
          const rx=cy*dx+sy*zz,rz=cy*zz-sy*dx,tx=cr*rx-sr*yy,ty=sr*rx+cr*yy;
          const u=0.5+(Math.atan2(tx,rz)+a)/(2*pi);
          const v=0.5-Math.atan2(ty,Math.sqrt(tx*tx+rz*rz))/pi;
          dest[k++]=pixels[limit(Math.floor(v*h),0,h-1)*w+Math.floor((u-Math.floor(u))*w)];
        }
      }
      out.putImageData(buffer,0,0);
    }};
  }
  function paint(){
    raf=0;if(!renderer || !image)return;
    width=frame.clientWidth;height=frame.clientHeight;
    if(!width||!height)return;
    const {c,software}=renderer;
    const scale=Math.min(devicePixelRatio||1,(software?(points.size?480:1152):2400)/Math.max(width,height));
    const W=Math.round(width*scale),H=Math.round(height*scale);
    if(c.width!==W||c.height!==H){c.width=W;c.height=H}
    const t=Math.tan(fov*rad/2)/Math.max(width,height);
    renderer.draw(width*t,height*t);
  }
  function refresh(){if(!raf)raf=requestAnimationFrame(paint)}
  function reset(){yaw=scene[4];pitch=scene[5];fov=88;refresh()}
  function notice(s){status.textContent=s;status.hidden=!s}
  function failed(){
    renderer=null;image=null;picture.replaceChildren();
    notice('The 360° view could not load. Choose another location or reload this page.');
  }
  function display(img){
    image=img;
    try{
      if(!renderer&&!forceCPU)renderer=gpu(canvas());
      if(!renderer)throw Error();
      renderer.load(img);
    }catch{
      try{forceCPU=true;renderer=cpu(canvas());renderer.load(img)}catch{failed();return}
    }
    notice('');picture.style.visibility='';refresh();
  }
  function load(key){
    const id=++request;scene=scenes[key];picker.value=key;
    picture.style.visibility='hidden';image=null;reset();
    notice('Loading the 360° view…');
    caption.textContent='Luke Hayes · Open Data Lab · Photo '+scene[2]+' · 7 June 2026, '+scene[3];
    frame.setAttribute('aria-label',scene[1]+' in 360 degrees. Arrow keys look around, plus and minus zoom, Home resets.');
    const img=new Image();
    img.onload=()=>{if(id!==request)return;if(img.naturalWidth!==img.naturalHeight*2){failed();return}display(img)};
    img.onerror=()=>{if(id===request)failed()};
    img.src='images/'+scene[0];
  }
  function zoom(n){fov=limit(n,36,106);refresh()}
  function look(dx,dy){yaw=(yaw+dx)%360;pitch=limit(pitch+dy,-85,85);refresh()}
  const distance=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  // Keep a quick swipe from swallowing the next tap on the controls.
  frame.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  frame.addEventListener('pointerdown',e=>{
    if(e.button!==0||!image)return;
    frame.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(points.size===2)pinch=distance();
    frame.classList.add('moving');
  });
  frame.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId);if(!p)return;
    const dx=p.x-e.clientX,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(points.size===2){const next=distance();if(next&&pinch)zoom(fov*pinch/next);pinch=next}
    else if(points.size===1){const speed=fov/Math.max(frame.clientWidth,frame.clientHeight);look(dx*speed,dy*speed)}
  });
  function release(e){
    points.delete(e.pointerId);
    if(!points.size){frame.classList.remove('moving');refresh()}
  }
  for(const type of ['pointercancel','pointerup','lostpointercapture'])frame.addEventListener(type,release);
  frame.addEventListener('wheel',e=>{if(!host.classList.contains('expanded')&&document.activeElement!==frame)return;e.preventDefault();zoom(fov+Math.sign(e.deltaY)*6)},{passive:false});
  frame.addEventListener('keydown',e=>{
    const keys={ArrowLeft:()=>look(-10,0),ArrowRight:()=>look(10,0),ArrowUp:()=>look(0,8),ArrowDown:()=>look(0,-8),'+':()=>zoom(fov-8),'=':()=>zoom(fov-8),'-':()=>zoom(fov+8),Home:reset};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
  });
  function wide(on){
    host.classList.toggle('expanded',on);
    document.documentElement.classList.toggle('is-viewing',on);
    if(on){host.setAttribute('role','dialog');host.setAttribute('aria-modal','true')}
    else{host.setAttribute('role','group');host.removeAttribute('aria-modal')}
    expand.textContent=on?'Close ×':'Expand';
    (on?frame:expand).focus({preventScroll:true});refresh();
  }
  host.addEventListener('keydown',e=>{
    if(!host.classList.contains('expanded'))return;
    if(e.key==='Escape'){e.preventDefault();wide(false)}
    if(e.key==='Tab'){
      const choices=host.querySelectorAll('button,select,a,[tabindex="0"]');
      const start=choices[0],end=choices[choices.length-1];
      if(!e.shiftKey&&e.target===end){e.preventDefault();start.focus()}
      if(e.shiftKey&&e.target===start){e.preventDefault();end.focus()}
    }
  });
  const actions={left:()=>look(-24,0),right:()=>look(24,0),plus:()=>zoom(fov-10),minus:()=>zoom(fov+10),reset,expand:()=>wide(!host.classList.contains('expanded'))};
  for(const btn of host.querySelectorAll('[data-view]'))btn.onclick=actions[btn.dataset.view];
  for (const link of document.querySelectorAll('[data-scene]')) {
    link.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      load(link.dataset.scene);
      frame.focus({preventScroll:true});
    });
  }
  picker.onchange=()=>load(picker.value);
  window.addEventListener('resize',refresh);
  if(window.ResizeObserver)new ResizeObserver(refresh).observe(frame);
  const requested=new URLSearchParams(location.search).get('scene');
  load(Object.hasOwn(scenes,requested)?requested:host.dataset.initial);
})();