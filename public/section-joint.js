import {axialGap,shoeClearance} from './section-cycle.js';
import {thrustLimits,thrustStroke} from './section-thrust.js';

// One axial section through a joint. All positions are derived from the
// replay fractions, so a backwards seek also reverses each part of the joint.
let sequence=0;
export function createJoint(container){
 const prefix='lining-joint-'+(++sequence)+'-';
 const url=name=>'url(#'+prefix+name+')';
 const chrome=url('chrome'),concrete=url('aggregate'),gold=url('sleeve');
 const ink='#11252d',white='#f4f6f2',mint='#8be6cf',orange='#ffbf78';
 const {closed,transfer,advance,barrel}=thrustLimits,reach=closed+transfer+advance;
 const old=103,toe=26,scale=(447-old-toe)/reach,body=barrel*scale;
 const width=advance*scale,segmentScale=(width-5)/132;
 const ram=y=>`
   <g transform="translate(0 ${y})">
     <rect y="-11" width="${body}" height="22" rx="3" fill="${url('barrel')}"/>
     <path d="M13 -10v20M${body-13} -10v20" stroke="#192e46" stroke-width="3"/>
     <path d="M18 -7H${body-18}" stroke="#bee6ff" stroke-width="1.4"/>
     <rect y="-12" width="7" height="24" rx="1" fill="${chrome}"/>
   </g>`;
 const guide=x=>`<g transform="translate(${x} 0)">
   <rect y="42" width="10" height="74" rx="2" fill="${gold}" stroke="#603911"/>
   <circle cx="5" cy="57" r="3" fill="${ink}"/><circle cx="5" cy="101" r="3" fill="${ink}"/>
 </g>`;
 // Moving parts are separate groups. The clip is confined to the schematic,
 // leaving the lower label strip clear while the segment rises into position.
 container.innerHTML=`
 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 169" width="100%"
   style="display:block;width:100%;height:auto;background:${ink};font-family:inherit"
   font-size="17" font-weight="600" text-anchor="middle" fill="${white}" role="img">
   <title>Ring joint in axial section</title>
   <desc>A locator pin guides the new segment into the old ring. The shoe presses both faces together before the bolt engages.</desc>
   <defs>
     <linearGradient id="${prefix}chrome" x2="0" y2="1">
       <stop stop-color="#607580"/><stop offset=".27" stop-color="#f6fcff"/>
       <stop offset=".56" stop-color="#b0c0c7"/><stop offset="1" stop-color="#50626e"/>
     </linearGradient>
     <linearGradient id="${prefix}barrel" x2="0" y2="1">
       <stop stop-color="#22425e"/><stop offset=".27" stop-color="#6296bf"/>
       <stop offset=".55" stop-color="#33648a"/><stop offset="1" stop-color="#18344d"/>
     </linearGradient>
     <linearGradient id="${prefix}sleeve" x2="0" y2="1">
       <stop stop-color="#ae671c"/><stop offset=".27" stop-color="#ffdf93"/>
       <stop offset=".55" stop-color="#f2b457"/><stop offset="1" stop-color="#9c5319"/>
     </linearGradient>
     <pattern id="${prefix}aggregate" width="23" height="17" patternUnits="userSpaceOnUse">
       <path d="M0 0h23v17H0z" fill="#c2cdcc"/>
       <path d="M3 4l4 -1 -1 3zM16 12l2 -2 2 4z" fill="#879d9d" opacity=".46"/>
       <path d="M12 1l3 2 -5 2zM3 12l4 -2 2 3z" fill="#e9eddf" opacity=".57"/>
     </pattern>
     <clipPath id="${prefix}window"><path d="M0 31h460v96H0z"/></clipPath>
   </defs>
   <path d="M10 38H449M10 123H449" stroke="#38525a" stroke-dasharray="5 5"/>
   <g clip-path="${url('window')}">
     <g transform="translate(${old-126*.8} 0) scale(.8 1)">
     <path fill="${concrete}" stroke="#e2e8e2" d="M11 38h110l5 5v75l-5 5H11l5-12-5-11 5-11-5-11 5-11-5-12 5-8z"/>
     <path d="M120 40v81" stroke="#7b8989" stroke-width="2"/>
     <path d="M81 91h45v16H81l-5-8z" fill="#576974"/>
     <path d="M81 94h45v10H81z" fill="#19333c"/>
     <path d="M84 92l4 3m4-3 4 3m4-3 4 3m4-3 4 3m4-3 4 3M84 106l4-3m4 3 4-3m4 3 4-3m4 3 4-3m4 3 4-3" stroke="#c3ccca" stroke-width="1.4"/>
     </g>
     <g data-part="seals" fill="${mint}" stroke="#105449" stroke-width="1.4">
       <rect x="0" y="40" width="9" height="8" rx="3"/>
       <rect x="0" y="113" width="9" height="8" rx="3"/>
     </g>
     <g data-part="sector">
       <path fill="${concrete}" stroke="#e2e8e2" d="M5 38h122l5 5v75l-5 5H5l-5-5V43z"/>
       <path d="M5 39h122M5 122h122" stroke="${mint}" stroke-width="3"/>
       <path d="M0 68h32l7 7-7 7H0" fill="#385059" stroke="#798e92" stroke-width="2"/>
       <path d="M0 93h49v12H0z" fill="#354d56"/>
       <path d="M48 84h53l9 9v30H48z" fill="#30454e"/>
       <path d="M49 86h50l9 8v29" stroke="#7e9192" stroke-width="3" fill="none"/>
       <g data-part="bolt">
         <path d="M-30 99l4-4h74v8h-74z" stroke="#75491e" fill="${orange}"/>
         <path d="M-24 95l-3 8m9-8-3 8m9-8-3 8m9-8-3 8m9-8-3 8" stroke="#87502a" stroke-width="1.5"/>
         <rect x="48" y="88" width="4" height="22" fill="#d0d8d9"/>
         <path d="M52 90h9l4 4v10l-4 4h-9z" fill="#ee9e4b" stroke="#70441e"/>
         <path d="M53 92h8v5h-8z" fill="#ffda94"/>
       </g>
     </g>
     <g data-part="shoe">
       <rect data-part="rod-top" x="26" y="51" height="12" fill="${chrome}"/>
       <rect data-part="rod-bottom" x="26" y="95" height="12" fill="${chrome}"/>
       <rect data-part="back" x="18" y="45" width="8" height="68" rx="2"/>
       <path data-part="toe" d="M0 49h18v16H0zM0 89h18v22H0z" stroke="#a8bbc3"/>
       <circle cx="22" cy="57" r="3" fill="#576b79"/><circle cx="22" cy="101" r="3" fill="#576b79"/>
     </g>
     <g data-part="stage">
       <rect data-part="stage-top" y="49" height="16"/>
       <rect data-part="stage-bottom" y="93" height="16"/>
       <path d="M0 47h6v20H0zM0 91h6v20H0z" fill="#394b5a"/>
     </g>
     <g data-part="barrels">
       ${ram(57)}${ram(101)}
       <g data-part="rings">${guide(0)}${guide(body-10)}</g>
       <text data-part="action" x="${body/2}" y="84.5" font-size="16" fill="${mint}"></text>
     </g>
     <g data-part="mount" fill="#394a54" stroke="#d2dbdc" stroke-width="2">
       <circle cy="57" r="6"/><circle cy="101" r="6"/>
     </g>
     <path d="M81 69h30l6 6-6 6H81z" fill="${mint}" stroke="#184d48" stroke-width="1.5"/>
     <path d="M83 72h28" stroke="#e4fff4" stroke-width="1.5"/>
     <rect x="94" y="66" width="5" height="18" fill="#345652"/>
   </g>
   <g fill="none" stroke="#c1d3d4" stroke-width="1.5">
     <path d="M111 24V67" stroke="${ink}" stroke-width="3.5"/>
     <path d="M111 24V67" stroke="${mint}"/>
     <path d="M105 121v14H55v6" stroke="${mint}"/>
     <path data-part="segment-line"/>
     <path data-part="bolt-line" stroke="${orange}"/>
     <path data-part="shoe-line"/>
   </g>
   <text x="48" y="21">Old ring</text>
   <text x="111" y="21" fill="${mint}">Pin</text>
   <text data-part="segment-label" x="210" y="21">New segment</text>
   <text data-part="mode" x="374" y="21"></text>
   <text x="55" y="159" fill="${mint}">Gasket</text>
   <text data-part="bolt-label" y="159" fill="${orange}">Bolt</text>
   <text data-part="shoe-label" y="159">Thrust shoe</text>
 </svg>`;
 const part=name=>container.querySelector('[data-part="'+name+'"]');
 const shoe=part('shoe'),sector=part('sector'),seals=part('seals'),bolt=part('bolt');
 const shoeLabel=part('shoe-label'),boltLabel=part('bolt-label'),segmentLabel=part('segment-label');
 const top=part('rod-top'),bottom=part('rod-bottom'),back=part('back'),pad=part('toe');
 const shoeLine=part('shoe-line'),boltLine=part('bolt-line'),segmentLine=part('segment-line'),action=part('action');
 const stage=part('stage'),stageTop=part('stage-top'),stageBottom=part('stage-bottom');
 const barrels=part('barrels'),rings=part('rings'),mount=part('mount'),label=part('mode');
 function update({retract=0,press=0,bolt:turn=0,radial=0,contact=0}={},stroke,mode='nested'){
   // Keep the drawing in the old ring's frame. During the inbound drive
   // the toe holds the old ring and the machine advances behind the rams.
   const opening=(advance+transfer)*retract-shoeClearance*contact-axialGap*press;
   const {sleeve,rod}=stroke??thrustStroke(reach-opening,mode);
   const x=old+5+axialGap*scale*(1-press),y=90*(1-radial);
   const shoeX=old+opening*scale,gland=shoeX+toe+rod*scale;
   const tandem=mode==='tandem',piston=sleeve*scale;
   // On the tandem bank the guides and blue barrels ride on the first
   // piston. On the telescopic pair a gold sleeve emerges from each barrel.
   const title=tandem?'Tandem rings':'Telescopic';
   if(label.textContent!==title){
     label.textContent=title;
     rings.setAttribute('display',tandem?'inline':'none');
     stage.setAttribute('fill',tandem?chrome:gold)
   }
   barrels.setAttribute('transform',`translate(${gland+(tandem?0:piston)} 0)`);
   stage.setAttribute('transform',`translate(${gland+(tandem?body:0)} 0)`);
   mount.setAttribute('transform',`translate(${gland+body+piston} 0)`);
   stageTop.setAttribute('width',piston);stageBottom.setAttribute('width',piston);
   top.setAttribute('width',rod*scale);bottom.setAttribute('width',rod*scale);
   shoe.setAttribute('transform',`translate(${shoeX} 0)`);
   const pressing=contact>.99&&turn<1;
   pad.setAttribute('fill',pressing?'#28c7b6':'#39474e');
   back.setAttribute('fill',pressing?'#ffaa31':'#e2e7e0');
   sector.setAttribute('transform',`translate(${x} ${y}) scale(${segmentScale} 1)`);
   seals.setAttribute('transform',`translate(${old-2} 0) scale(${Math.min(9,x-old+2)/9} 1)`);
   bolt.setAttribute('transform',`translate(${37*(1-turn)} 0)`);
   segmentLabel.setAttribute('opacity',radial>0?1:0);
   segmentLine.setAttribute('d',radial>0?`M210 25v5H${x+66*segmentScale}V${35+y}`:'');
   boltLabel.setAttribute('opacity',y<21?1:0);
   boltLine.setAttribute('opacity',y<21?1:0);
   boltLabel.setAttribute('x',x+21);
   boltLine.setAttribute('d',`M${x+21} ${104+y}V141`);
   shoeLine.setAttribute('d',`M${shoeX+9} 111v24h31v6`);
   shoeLabel.setAttribute('x',shoeX+40);
   const text=retract<1?(retract?'Retract →':'Hold'):!radial?'Clear':radial<1?'↑ Align':contact<1?'← Extend':press<1?'← Press':turn<1?'Bolt':'Hold';
   if(action.textContent!==text)action.textContent=text
 }
 update();
 return update
}
