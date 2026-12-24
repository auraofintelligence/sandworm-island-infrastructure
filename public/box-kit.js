// Small shared helpers for every 3D scene: a number held between two limits, a
// gentle start and stop, and boxes, tubes and rods drawn in one go.
const {min,max}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}

// Repeated boxes and cylinders share two instanced meshes per group.
export function kit(T,group,material){
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,20),items=new Map([[cube,[]],[tube,[]]])
 const pose=new T.Object3D(),up=new T.Vector3(0,1,0)
 function put(geo,colour,x,y,z,w,h,d,turn){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(0,0,0)
  if(turn?.isQuaternion)pose.quaternion.copy(turn);else if(turn)pose.rotation.set(...turn)
  pose.updateMatrix();items.get(geo).push([pose.matrix.clone(),colour])
 }
 return {
  box:(c,x,y,z,w,h,d,turn)=>put(cube,c,x,y,z,w,h,d,turn),
  tube:(c,x,y,z,r,h,turn)=>put(tube,c,x,y,z,r,h,r,turn),
  rod(c,a,b,r){
   const from=new T.Vector3(...a),v=new T.Vector3(...b).sub(from),h=v.length()
   from.addScaledVector(v,.5)
   put(tube,c,from.x,from.y,from.z,r,h,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  },
  finish(){
   const colour=new T.Color(),out=[]
   for(const [geo,list] of items){
    if(!list.length)continue
    const m=new T.InstancedMesh(geo,material,list.length)
    list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,colour.set(c))})
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m);out.push(m)
   }
   return out
  }
 }
}
