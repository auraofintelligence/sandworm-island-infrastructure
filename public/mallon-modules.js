// Nominal exterior metres for a standard 40 ft dry freight container.
// Hapag-Lloyd, Container Specification, section 1 (ISO dimensions).
export const container40=Object.freeze({length:12.192,width:2.438,height:2.591});

// The proposed office opens to three parallel container footprints. These
// are external dimensions, including the walls, not usable floor area.
const {length,width,height}=container40;
export const prefab=Object.freeze({length,width:3*width,height,core:width,wing:width});
export const officeScale=`${length} × ${prefab.width.toFixed(3)} m · ${(length*prefab.width).toFixed(2)} m² footprint`;
export const threshold=prefab.width/2-.01;
export const staffEntry={x:-.32,z:-prefab.width/2,landing:-prefab.width/2-.7};
