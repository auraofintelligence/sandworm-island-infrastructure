// Surface team. The root stays on the floor, looking along +Z. All dimensions in metres.
// Batch colour and detail into one geometry per joint so the crew can animate independently.
export function createWorker(T, colour=0xff8127, index=0) {
  const root=new T.Group(), material=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
  root.name='Surface crew '+(index+1);
  const variants=[
    [0xb87650,0x36271e], [0xe1ac82,0x683f24], [0x855033,0x241d1c],
    [0xd29267,0x302729], [0xefbb90,0x88715b], [0x9f633e,0x42312b]
  ];
  const [skin,hair]=variants[index%variants.length];
  const vest=colour, shirt=0x173448, cloth=0x294458, panel=0x203949, tape=0xcddcd7;
  const boot=0x523f33, sole=0x182128, rim=0x53646c;
  const shade=new T.Color(), cube=new T.BoxGeometry(), v=new T.Vector3(), turn=new T.Euler();

  // Elliptical cross-sections follow a tapered outline. The last two values shift
  // the centre in depth and width, e.g. the forward part of the toe or the chin.
  function part(parent,name,x,y,z,build) {
    const positions=[],colours=[],triangles=[];
    const vertex=(a,b,c)=>{
      positions.push(a,b,c);
      colours.push(shade.r,shade.g,shade.b);
    };
    function shape(col,rows,n=12) {
      shade.set(col);
      let start=positions.length/3;
      for(const [height,width,depth,dz=0,dx=0] of rows){
        for(let i=0;i<n;i++){
          const a=2*Math.PI*i/n;
          vertex(dx+width*Math.sin(a),height,dz+depth*Math.cos(a));
        }
      }
      for(let j=0;j<rows.length-1;j++){
        for(let i=0;i<n;i++){
          const a=start+i,b=start+(i+1)%n;
          triangles.push(a,b,a+n,b,b+n,a+n);
        }
        start+=n;
      }
      const first=start-(rows.length-1)*n;
      for(let i=1;i<n-1;i++)triangles.push(first,first+i+1,first+i,start,start+i,start+i+1);
    }
    function oval(col,x,y,z,w,h,d,n=8){
      shape(col,[-1,-.8,-.45,0,.45,.8,1].map(t=>{
        const r=Math.sqrt(1-t*t);
        return [y+t*h,w*r,d*r,z,x];
      }),n);
    }
    function box(col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      shade.set(col);turn.set(rx,ry,rz);
      const start=positions.length/3, p=cube.attributes.position;
      for(let i=0;i<p.count;i++){
        v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyEuler(turn);
        vertex(v.x+x,v.y+y,v.z+z);
      }
      for(const i of cube.index.array)triangles.push(start+i);
    }
    build(shape,oval,box);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    g.setIndex(triangles);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.position.set(x,y,z);mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const hips=part(root,'Pelvis',0,.934,0,(shape,oval,box)=>{
    shape(cloth,[[-.096,.09,.069,-.022],[-.07,.144,.103,-.015],[.01,.171,.115,-.008],[.085,.157,.096]]);
    shape(sole,[[.046,.169,.111,-.003],[.08,.162,.103]]);
    box(rim,0,.063,.106,.052,.032,.009);
  });
  const chest=part(hips,'Hi-vis vest',0,0,0,(shape,oval,box)=>{
    shape(skin,[[.455,.069,.065],[.548,.055,.058,.009],[.593,.054,.054,.018]]);
    shape(shirt,[[.389,.168,.101],[.449,.198,.103],[.482,.152,.085],[.516,.074,.072]]);
    const cut=[[.073,.164,.111],[.11,.17,.114],[.19,.16,.112],[.315,.18,.123,.006],[.399,.195,.114,.004],[.46,.178,.094],[.488,.116,.079]];
    shape(vest,cut,16);
    shape(shirt,[[.068,.165,.113],[.09,.169,.116]],16);
    shape(tape,[[.166,.167,.115],[.203,.165,.117],[.211,.166,.118]],16);
    shape(tape,[[.263,.176,.123,.004],[.308,.183,.126,.006]],16);
    shape(shirt,[[.486,.086,.077],[.512,.083,.073],[.524,.073,.069]]);
    // Reflective shoulder strips follow the curvature on both sides of the vest.
    for(const side of [-1,1]) {
      for(const face of [-1,1]) {
        const z=(r)=>face*r[2]*.84+(r[3]||0);
        for(let i=3;i<cut.length-1;i++){
          const a=cut[i],b=cut[i+1],dy=b[0]-a[0],dz=z(b)-z(a);
          box(tape,side*.101,(a[0]+b[0])/2,(z(a)+z(b))/2,.038,Math.hypot(dy,dz)+.003,.012,Math.atan2(dz,dy));
        }
      }
      box(shirt,side*.039,.472,.089,.032,.082,.014,.27,0,-side*.65);
    }
    for(let i=0;i<cut.length-1;i++){
      const a=cut[i],b=cut[i+1],za=a[2]+(a[3]||0),zb=b[2]+(b[3]||0);
      box(shirt,0,(a[0]+b[0])/2,(za+zb)/2+.003,.011,Math.hypot(b[0]-a[0],zb-za)+.002,.007,Math.atan2(zb-za,b[0]-a[0]));
    }
    box(shirt,.075,.358,.119,.063,.046,.008,0,.22);
    box(0xf5efe4,.076,.358,.123,.055,.037,.005,0,.22);
    box(0x147c7d,.065,.36,.129,.019,.022,.003,0,.22);
    box(shirt,.09,.362,.124,.022,.005,.003,0,.22);
  });
  const head=part(chest,'Head',0,.542,.012,(shape,oval,box)=>{
    shape(skin,[[.012,.038,.049,.044],[.033,.063,.073,.03],[.076,.079,.087,.018],
      [.13,.084,.095,.011],[.181,.077,.087,.005],[.214,.052,.058],[.224,.018,.025]],16);
    for(const side of [-1,1]){
      oval(skin,side*.082,.097,.006,.013,.027,.016);
      oval(0x292628,side*.032,.112,.101,.009,.005,.006);
      box(hair,side*.032,.126,.101,.029,.005,.005,0,side*.36,side*.05);
    }
    shape(skin,[[.066,.013,.012,.101],[.077,.014,.015,.105],[.114,.007,.007,.101]],8);
    oval(0x7e4a3b,0,.048,.104,.017,.0025,.003);
    oval(hair,0,.143,-.038,.087,.097,.072,12);
    shape(hair,[[.153,.086,.095,.004],[.184,.085,.098,.004],[.217,.071,.082],
      [.237,.049,.051,-.011],[.244,.016,.021,-.013]],16);
    if(index%2)oval(hair,0,.144,-.108,.051,.05,.044,12);
  });

  const thighLength=.43, shinLength=.42, upperLength=.28, lowerLength=.235;
  function limbs(s){
    const side=s>0?'Right ':'Left ';
    const thigh=part(hips,side+'thigh',s*.09,0,0,(shape,oval,box)=>{
      shape(cloth,[[-thighLength,.061,.063],[-.38,.065,.07],[-.24,.072,.078,.017],[-.085,.086,.091,.012],[.015,.082,.087]]);
      box(panel,s*.074,-.202,0,.026,.14,.111);
      box(cloth,s*.089,-.153,0,.007,.038,.112);
      oval(panel,0,-.425,.004,.063,.065,.066);
    });
    const shin=part(thigh,side+'shin',0,-thighLength,0,(shape)=>{
      shape(cloth,[[-.383,.053,.055],[-.3,.051,.055],[-.176,.063,.069,-.01],[-.102,.064,.068,-.009],[0,.059,.062]]);
      shape(panel,[[-.055,.064,.068],[.025,.063,.069]]);
      shape(tape,[[-.297,.054,.059],[-.26,.058,.062,-.003]]);
    });
    const foot=part(shin,side+'boot',0,-shinLength,0,(shape)=>{
      shape(sole,[[-.088,.055,.128,.055],[-.082,.058,.134,.055],[-.063,.059,.135,.055]],12);
      shape(boot,[[-.063,.058,.131,.055],[-.036,.056,.13,.053],[-.017,.055,.104,.031],[.02,.054,.063],[.083,.056,.056]],12);
    });
    const upper=part(chest,side+'sleeve',s*.196,.468,0,(shape,oval)=>{
      shape(shirt,[[-.215,.055,.056],[-.084,.061,.066],[-.006,.058,.06],[.018,.039,.043],[.026,.019,.021]]);
      shape(tape,[[-.198,.058,.06],[-.171,.059,.062]]);
      shape(skin,[[-upperLength,.041,.042],[-.183,.048,.048]]);
      oval(skin,0,-upperLength,0,.04,.04,.042);
    });
    const fore=part(chest,side+'forearm',0,0,0,(shape)=>{
      shape(skin,[[-lowerLength,.031,.023],[-.162,.034,.031],[-.08,.043,.042],[-.039,.043,.043],[0,.039,.04]]);
      if(s<0)shape(sole,[[-.222,.035,.029],[-.195,.036,.031]]);
    });
    const hand=part(chest,side+'hand',0,0,0,(shape,oval)=>{
      shape(skin,[[-.136,.022,.011,.01],[-.123,.034,.015,.005],[-.067,.042,.021],[-.033,.039,.026],[.009,.03,.021]]);
      oval(skin,-s*.035,-.057,.012,.018,.034,.016);
    });
    return {s,thigh,shin,foot,upper,fore,hand};
  }
  const pair=[limbs(-1),limbs(1)];
  cube.dispose();

  function pose({walk=0,phase=0,seated=false,sit=Number(seated),brief=0,typing=0,look=0}={}){
    const stride=sit?0:walk, swing=Math.sin(phase), lift=Math.cos(phase);
    hips.position.y=.934-.378*sit-.034*(stride*swing)**2;
    const lean=.052*stride+.083*typing+.035*brief+.34*Math.sin(Math.PI*sit);
    chest.rotation.set(lean,-.09*stride*swing+.12*brief,.025*stride*lift,'YXZ');
    head.rotation.set(.12*typing*(1-Math.min(1,Math.abs(look)))+.05*brief,look-.16*brief+.05*stride*swing,0);
    for(const {s,thigh,shin,foot,upper,fore,hand} of pair){
      // Plant each stance boot. Solve the two rigid leg lengths for the ankle
      // position instead of stretching the shin or cutting the toe through the floor.
      const air=stride*Math.max(0,s*lift);
      const dz=.5*sit+.23*stride*s*swing;
      const drop=hips.position.y-.088-.09*air;
      const cosKnee=(drop*drop+dz*dz-thighLength**2-shinLength**2)/(2*thighLength*shinLength);
      const knee=Math.acos(Math.min(1,Math.max(-1,cosKnee)));
      const hip=-Math.atan2(dz,drop)-Math.atan2(shinLength*Math.sin(knee),thighLength+shinLength*Math.cos(knee));
      thigh.rotation.x=hip;
      shin.rotation.x=knee;
      foot.rotation.x=-hip-knee-.22*air*s*swing;

      const gesture=brief*(s===1?1:.23)*(1-typing);
      const lap=sit*(1-typing-gesture);
      // Lift the hands above the front desk edge before reaching forward.
      const reach=typing ? Math.sin(Math.PI*lap) : 0;
      const swingArm=.34*s*stride*swing;
      const shoulder=.115+swingArm-.39*gesture-.28*typing+.225*lap+.23*reach;
      upper.rotation.set(shoulder-lean,0,s*(.08+.21*gesture),'ZXY');
      fore.position.set(0,-upperLength,0).applyQuaternion(upper.quaternion).add(upper.position);
      const elbow=shoulder-.37-.13*stride-1.25*gesture-1.28*typing-1.21*lap-.71*reach;
      const inward=-s*(.14*gesture+.32*typing+.38*lap);
      fore.rotation.set(elbow-lean,inward,0,'YXZ');
      hand.position.set(0,-lowerLength,0).applyQuaternion(fore.quaternion).add(fore.position);
      hand.rotation.set(elbow-lean+typing*(.43+.04*Math.sin(phase*3+s))-.135*lap,
        inward+s*1.25*(1-typing-gesture-lap),0,'YXZ');
    }
  }
  pose();
  return {root,pose};
}
