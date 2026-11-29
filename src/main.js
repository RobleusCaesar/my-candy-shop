import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
const prompt = document.querySelector('#interaction');
const fade = document.querySelector('#transition');
const error = document.querySelector('#error');

if (!window.WebGLRenderingContext) {
  error.hidden = false;
  error.textContent = 'This browser does not support WebGL, which this little 3D world needs.';
  throw new Error('WebGL is not available');
}

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.domElement.setAttribute('aria-label', 'Sugarbell Lane. Use W A S D or arrow keys to walk, drag to look, and E to enter the shop.');
root.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9def4');
scene.fog = new THREE.Fog('#c2e4ec', 48, 112);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 180);
const hemi = new THREE.HemisphereLight('#eafaff', '#71834e', 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4d6', 3.3); sun.position.set(-20, 32, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -42; sun.shadow.camera.right = 42; sun.shadow.camera.top = 42; sun.shadow.camera.bottom = -42; sun.shadow.bias = -.0003; scene.add(sun);
const fill = new THREE.DirectionalLight('#c6e5ff', .75); fill.position.set(22, 15, -22); scene.add(fill);

const mat = (color, roughness=.88, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const M = {
  grass: mat('#8dbb70'), grass2: mat('#9bc67c'), road: mat('#777a78'), roadEdge: mat('#ede1c9'), stone: mat('#d8cdb7'), cream: mat('#fff0d7'), pink: mat('#e87991'), deepPink: mat('#c95676'), red: mat('#cf735c'), mint: mat('#a9c9ae'), blue: mat('#87b7cf'), roof: mat('#815e55'), dark: mat('#4c5150'), glass: mat('#a9dced', .25, { metalness:.08 }), wood: mat('#986c50'), leaf: mat('#50865c'), leaf2: mat('#78a969'), gold: mat('#e5ad55', .5, { metalness:.18 }), white: mat('#fffaf0'), soil: mat('#795847'),
};
const boxGeo = new THREE.BoxGeometry(1,1,1);
const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
const cylGeo = new THREE.CylinderGeometry(.5,.5,1,12);
const capsuleGeo = new THREE.CapsuleGeometry(.5,1,5,10);
function mesh(geometry, material, parent, x,y,z, sx=1,sy=1,sz=1, cast=true) { const o=new THREE.Mesh(geometry,material); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.castShadow=cast; o.receiveShadow=true; parent.add(o); return o; }
function cube(parent,x,y,z,sx,sy,sz,material,cast=true){ return mesh(boxGeo,material,parent,x,y,z,sx,sy,sz,cast); }
function ball(parent,x,y,z,sx,sy,sz,material){ return mesh(sphereGeo,material,parent,x,y,z,sx,sy,sz); }
function label(parent,text,x,y,z,width,height,bg,fg,font='700 72px "Playfair Display", Georgia'){ const c=document.createElement('canvas'); c.width=512;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(8,8,496,144,26);ctx.fill();ctx.fillStyle=fg;ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,83);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));m.position.set(x,y,z);parent.add(m);return m; }

const world = new THREE.Group(); scene.add(world);
cube(world,0,-.33,0,100,.6,100,M.grass,false);
// A winding little town street with broad, cream colored walks.
cube(world,0,-.02,8,17,.16,64,M.road,false);
cube(world,0,.055,8,18.5,.08,65,M.roadEdge,false);
cube(world,0,.11,8,17,.08,64,M.road,false);
for(let z=-22;z<41;z+=7){cube(world,0,.16,z,.18,.025,2.5,mat('#d8d2c5'),false);}
for(const side of [-1,1]) cube(world,side*11,.04,8,4,.18,65,M.stone,false);
// Small pebbled pavers along the street edge.
for(let z=-24;z<41;z+=3.2) for(const side of [-1,1]) cube(world,side*9.25,.155,z,3.2,.035,2.95,mat((Math.floor(z)%2)?'#e6dbc6':'#d9cdb7'),false);

// Rolling distant hills soften the horizon.
for(let i=0;i<13;i++){const x=-58+i*9;const h=8+(i*7%13);const hill=ball(world,x,h*.36,-48,12,h,8,i%2?M.leaf:M.grass2);hill.castShadow=false;}

// Candy shop is the colorful focal point; the doorway sits near z=0.
const shop = new THREE.Group(); shop.position.set(0,0,-10); world.add(shop);
cube(shop,0,4,0,15,8,8,M.cream);
// rosy corner pilasters and roof band
for(const x of [-7.35,7.35]) cube(shop,x,4.15,4.08,.42,8.3,.38,M.pink);
cube(shop,0,8.05,4.1,15.6,.52,.65,M.deepPink);
// striped awning (individual panels, scalloped lower edge)
for(let i=0;i<11;i++){const x=-6.5+i*1.3;const stripe=i%2===0?M.pink:M.white;cube(shop,x,6.18,5.02,1.28,.18,2.2,stripe);const frill=mesh(cylGeo,stripe,shop,x,5.95,5.95,.64,.34,.24);frill.rotation.z=Math.PI/2;}
cube(shop,0,6.7,4.15,15,.3,.38,M.deepPink);
// large candy shop windows
for(const x of [-4.6,4.6]){
  cube(shop,x,3.95,4.12,4.8,3.85,.14,M.wood);
  cube(shop,x,3.98,4.23,4.35,3.4,.12,M.glass,false);
  cube(shop,x,3.98,4.32,.13,3.5,.12,M.white);
  cube(shop,x,3.98,4.34,4.5,.13,.12,M.white);
  cube(shop,x,2.25,4.35,4.55,.17,.3,M.wood);
  // Glass jars, striped candy sticks and bonbons behind each window.
  for(let j=0;j<5;j++){const cx=x-1.65+j*.82;const jar=mesh(cylGeo,M.glass,shop,cx,3.22,4.65,.48,.72,.44);const candy=ball(shop,cx,3.15,4.66,.32,.3,.31,[M.pink,M.gold,M.blue,M.mint,M.deepPink][(j+(x>0?2:0))]);cube(shop,cx,3.64,4.65,.55,.12,.5,M.gold);}
  for(let j=0;j<5;j++){const b=ball(shop,x-1.55+j*.78,4.62,4.59,.22,.23,.2,[M.deepPink,M.gold,M.mint,M.blue,M.red][j]);}
}
// Central door, brass handle and tiny transom.
cube(shop,0,3.2,4.16,2.05,4.2,.2,M.wood);
cube(shop,0,3.27,4.3,1.72,3.75,.12,M.pink);
cube(shop,0,4.9,4.39,1.58,.5,.08,M.glass,false);
ball(shop,.61,2.75,4.45,.1,.1,.08,M.gold);
cube(shop,0,7.12,4.17,5.25,.95,.28,M.white);
label(shop,'SWEET SHOP',0,7.12,4.34,4.8,.68,'#fff8ec','#b94f70','800 49px "DM Sans", Arial');
// Roof gable gives the shop a cozy, storybook silhouette.
const gableGeo=new THREE.ConeGeometry(8.6,4.1,4);const gable=mesh(gableGeo,M.pink,shop,0,9.85,-.35,1,1,1);gable.rotation.y=Math.PI/4;
cube(shop,0,8.5,3.72,15.5,.18,.25,M.white);
// Side windows and candy barrels add depth.
for(const x of [-6.5,6.5]){cube(shop,x,3.8,-4.12,1.6,2.1,.12,M.wood);cube(shop,x,3.8,-4.02,1.25,1.7,.12,M.glass,false);}

// Neighboring bakery, florist and homes.
function building(x,z,color,roofColor,name,scale=1){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cube(g,0,2.7,0,11*scale,5.4*scale,7*scale,color);cube(g,0,5.48,3.56*scale,11.6*scale,.35*scale,.35*scale,roofColor);const roof=mesh(new THREE.ConeGeometry(7.2*scale,3.3*scale,4),roofColor,g,0,7,0);roof.rotation.y=Math.PI/4;for(const wx of [-3.2,3.2]){cube(g,wx,3.1,3.55*scale,1.8*scale,2*scale,.16,M.wood);cube(g,wx,3.1,3.66*scale,1.48*scale,1.65*scale,.1,M.glass,false);cube(g,wx,3.1,3.75*scale,.1,.0+2*scale,.1,M.white,false);}cube(g,0,1.65,3.72*scale,1.6*scale,3.3*scale,.18,M.wood);cube(g,0,1.7,3.85*scale,1.25*scale,3*scale,.12,M.pink);cube(g,0,5.05,3.78*scale,4.2*scale,.7*scale,.2,M.white);label(g,name,0,5.06,3.9*scale,3.8*scale,.48*scale,'#fff8ec','#76524a','800 38px "DM Sans", Arial');}
building(-19,-11,M.mint,M.roof,'BAKERY',.9);
building(20,-8,M.blue,mat('#cc855f'),'FLOWERS',.9);
building(-20,11,mat('#eed4a6'),mat('#a96d59'),'POST',.85);

// The neighborhood ingredient pantry: a distinctive, richly dressed storefront.
const supplyStore = new THREE.Group(); supplyStore.position.set(20.5,0,13); world.add(supplyStore);
const supply = {
  wall: mat('#f0dfba'), mint: mat('#4d8d82'), deepMint: mat('#31685f'), roof: mat('#456b63'), trim: mat('#fff2d8'), brick: mat('#d5b586'), wood: mat('#8b5c3f'), darkWood: mat('#604638'), glass: mat('#9fcbd0',.24,{metalness:.08}), gold: mat('#dda951',.46,{metalness:.2}), paper: mat('#f6e9cf'), cocoa: mat('#745044'), berry: mat('#c95367'), herb: mat('#77964e'),
};
// Main volume, stone base and handsome timber framing.
cube(supplyStore,0,3.15,0,12.4,6.3,7.2,supply.wall);
cube(supplyStore,0,.32,3.68,12.8,.64,.45,supply.brick);
cube(supplyStore,0,.68,3.77,12.5,.14,.22,supply.trim);
for(const x of [-6.05,6.05]){
  cube(supplyStore,x,3.35,3.74,.42,6.0,.42,supply.mint);
  cube(supplyStore,x,6.48,3.76,.72,.28,.52,supply.trim);
  cube(supplyStore,x,1.0,3.77,.72,.28,.52,supply.trim);
}
cube(supplyStore,0,6.3,3.74,12.75,.35,.46,supply.trim);
cube(supplyStore,0,6.55,3.72,12.45,.17,.4,supply.deepMint);
// A steep, dark-green roof with cream gable trim and fine raised ribs.
function roofPanel(points,material,parent){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();const panel=new THREE.Mesh(geometry,material);panel.material.side=THREE.DoubleSide;panel.castShadow=true;panel.receiveShadow=true;parent.add(panel);return panel;}
roofPanel([[-6.8,6.62,-4.1],[0,9.45,-4.1],[-6.8,6.62,4.1],[0,9.45,4.1]],supply.roof,supplyStore);
roofPanel([[0,9.45,-4.1],[6.8,6.62,-4.1],[0,9.45,4.1],[6.8,6.62,4.1]],supply.roof,supplyStore);
function roofRib(a,b,r=.065){const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));const part=mesh(cylGeo,supply.deepMint,supplyStore,...new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5).toArray(),r,d.length,r);part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return part;}
for(const z of [-4.13,-2.75,-1.38,0,1.38,2.75,4.13]){roofRib([-6.75,6.7,z],[0,9.48,z],.055);roofRib([0,9.48,z],[6.75,6.7,z],.055);}
roofRib([0,9.48,-4.2],[0,9.48,4.2],.12);
// Gable face details: round attic window, trim and a small sugar-flower medallion.
const gableTrim=[[-6.5,6.62,4.08],[0,9.3,4.08],[6.5,6.62,4.08]];
roofRib(gableTrim[0],gableTrim[1],.16);roofRib(gableTrim[1],gableTrim[2],.16);roofRib(gableTrim[0],gableTrim[2],.12);
mesh(cylGeo,supply.gold,supplyStore,0,8.12,4.12,.62,.12,.62).rotation.x=Math.PI/2;
ball(supplyStore,0,8.12,4.28,.28,.28,.1,M.white);
for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(supplyStore,Math.cos(a)*.39,8.12+Math.sin(a)*.39,4.29,.12,.12,.08,[M.pink,M.gold,M.mint][i%3]);}
// Raised shop sign, with the business name clearly readable from the street.
cube(supplyStore,0,5.82,4.04,9.8,1.26,.35,supply.deepMint);
cube(supplyStore,0,6.52,4.04,10.05,.16,.46,supply.gold);
cube(supplyStore,0,5.12,4.04,10.05,.16,.46,supply.gold);
label(supplyStore,'SUGAR & SPICE',0,5.88,4.25,9.0,.76,'#31685f','#fff1d2','800 55px "DM Sans", Arial');
label(supplyStore,'CANDY INGREDIENTS  •  EST. 2026',0,4.85,4.08,7.4,.42,'#fff2d8','#31685f','700 27px "DM Sans", Arial');
// Broad striped canvas canopy over the windows, finished with scalloped valance.
for(let i=0;i<13;i++){
  const x=-5.8+i*.97;const stripe=i%2===0?supply.mint:supply.trim;
  cube(supplyStore,x,4.38,4.65,.94,.16,1.45,stripe);
  const scallop=mesh(cylGeo,stripe,supplyStore,x,4.18,5.34,.48,.24,.22);scallop.rotation.z=Math.PI/2;
}
cube(supplyStore,0,4.54,3.94,12.1,.15,.25,supply.deepMint);
// Display windows framed in warm wood, with stocked shelves behind the glass.
for(const cx of [-3.7,3.7]){
  cube(supplyStore,cx,2.76,3.73,4.15,2.85,.28,supply.wood);
  cube(supplyStore,cx,2.8,3.9,3.75,2.48,.1,supply.glass,false);
  for(const y of [1.85,2.85,3.65])cube(supplyStore,cx,y,4.0,3.58,.10,.16,supply.trim,false);
  cube(supplyStore,cx,2.8,4.02,.09,2.4,.08,supply.trim,false);
  for(let j=0;j<4;j++){
    const x=cx-1.25+j*.82;
    // Ingredient tins with colored paper bands.
    mesh(cylGeo,supply.paper,supplyStore,x,2.3,4.13,.25,.56,.25);
    cube(supplyStore,x,2.34,4.36,.4,.25,.045,[supply.berry,supply.mint,supply.gold,supply.cocoa][j]);
    mesh(cylGeo,supply.gold,supplyStore,x,2.62,4.13,.28,.09,.28);
    ball(supplyStore,x,3.25,4.14,.3,.31,.27,[M.pink,M.gold,M.mint,M.blue][j]);
    ball(supplyStore,x,3.26,4.43,.09,.09,.035,M.white);
  }
  // Paper sacks of flour and sugar are visible behind the lower pane.
  for(let j=0;j<3;j++){
    const sack=mesh(cylGeo,supply.paper,supplyStore,cx-1+j*.95,1.34,4.12,.42,.62,.36);sack.rotation.z=(j-1)*-.13;
    cube(supplyStore,cx-1+j*.95,1.35,4.48,.27,.18,.04,[supply.mint,supply.gold,supply.berry][j],false);
  }
}
// Recessed glazed entry, inset panels, brass hardware and welcoming stone step.
cube(supplyStore,0,2.55,3.77,1.95,4.85,.32,supply.deepMint);
cube(supplyStore,0,2.65,3.96,1.58,4.45,.12,supply.wood);
cube(supplyStore,0,3.54,4.04,1.28,2.4,.08,supply.glass,false);
cube(supplyStore,0,1.3,4.05,1.27,1.55,.1,supply.mint);
cube(supplyStore,0,2.25,4.11,.08,1.75,.12,supply.trim);
cube(supplyStore,0,3.54,4.12,1.34,.09,.12,supply.trim);
ball(supplyStore,.56,2.35,4.22,.11,.11,.1,supply.gold);
cube(supplyStore,0,.27,4.7,2.8,.48,1.9,supply.brick);
cube(supplyStore,0,.53,5.12,2.6,.14,1.0,supply.trim);
// Brass lanterns and little hanging ingredient signs make the doorway easy to spot.
for(const x of [-5.1,5.1]){
  cube(supplyStore,x,4.55,4.02,.14,.14,.72,supply.wood);
  mesh(cylGeo,supply.gold,supplyStore,x,4.03,4.18,.17,.12,.17);
  const lantern=mesh(cylGeo,M.gold,supplyStore,x,3.67,4.18,.24,.55,.24);lantern.material=mat('#f3cf85',.3,{emissive:'#f3cf85',emissiveIntensity:.25});
  const glow=new THREE.PointLight('#ffe4a8',1.15,5,2);glow.position.set(x,3.7,4.3);supplyStore.add(glow);
}
// Side sign, chalkboard and compact outdoor displays of the pantry goods.
cube(supplyStore,6.35,5.08,2.95,.85,.17,.18,supply.wood);
cube(supplyStore,6.72,4.48,3.0,.16,1.18,.2,supply.gold);
cube(supplyStore,6.75,4.48,3.15,.08,.76,.08,supply.deepMint);
label(supplyStore,'PANTRY',6.81,4.52,3.22,.72,.48,'#31685f','#fff1d2','800 36px "DM Sans", Arial');
// Little bins contain cocoa beans, berries, sugar and mint leaves.
function supplyCrate(x,z,w,color,labelText){
  cube(supplyStore,x,.47,z,w,.9,.9,supply.wood);
  cube(supplyStore,x,.94,z,w+.06,.14,.98,supply.gold);
  for(let i=0;i<4;i++)cube(supplyStore,x-w*.39+i*w*.26,.48,z+.47,.11,.78,.12,supply.darkWood);
  for(let i=0;i<5;i++)ball(supplyStore,x-w*.38+i*w*.19,1.12,z,.22,.19,.22,color);
  label(supplyStore,labelText,x,1.48,z+.53,w*.9,.28,'#fff2d8','#604638','800 22px "DM Sans", Arial');
}
supplyCrate(-5.0,5.0,1.65,supply.berry,'BERRIES');
supplyCrate(5.0,5.0,1.65,supply.herb,'MINT');
for(const x of [-6.4,6.4]){
  const barrel=mesh(cylGeo,supply.wood,supplyStore,x,.57,5.45,.56,1.05,.56);
  for(const y of [.26,.76,.96])mesh(cylGeo,supply.gold,supplyStore,x,y,5.45,.59,.07,.59);
  ball(supplyStore,x,1.19,5.45,.38,.28,.38,[supply.gold,supply.cocoa][x>0?1:0]);
}
// Repeated ingredient flower-pots and a pollinator-friendly herb bed.
for(const x of [-7.5,-4.3,4.3,7.5]){
  mesh(cylGeo,supply.wood,supplyStore,x,.35,5.95,.48,.7,.48);
  for(let i=0;i<5;i++){const a=i*Math.PI*.4;const stem=mesh(cylGeo,supply.herb,supplyStore,x+Math.cos(a)*.17,.94,5.95+Math.sin(a)*.17,.055,.65,.055);stem.rotation.z=Math.cos(a)*.35;ball(supplyStore,x+Math.cos(a)*.34,1.29,5.95+Math.sin(a)*.34,.19,.1,.12,[M.pink,M.gold,M.white][i%3]);}
}
cube(supplyStore,0,.13,8.0,13,.16,3.2,mat('#d9c8a5'),false);
for(let i=0;i<12;i++)cube(supplyStore,-5.5+i, .23,8.0,.92,.04,3.05,mat(i%2?'#d0bea0':'#e6d8bb'),false);
// A neat paved spur joins the storefront to the sidewalk so it feels easy to visit.
cube(world,15.7,.15,18.55,10.0,.12,2.8,mat('#d9c8ad'),false);
cube(world,19.8,.16,18.7,6.2,.14,6.2,mat('#e9ddc8'),false);
for(let i=0;i<7;i++)cube(world,12.0+i*1.15,.24,18.55,.08,.025,2.6,mat('#c4b397'),false);

// Flowerbeds, trees and small candy-colored garden details.
function tree(x,z,s=1){const t=new THREE.Group();t.position.set(x,0,z);world.add(t);mesh(cylGeo,M.wood,t,0,1.5*s,0,.48*s,3*s,.48*s);ball(t,-.8*s,3.4*s,0,1.65*s,1.6*s,1.5*s,M.leaf);ball(t,.7*s,3.75*s,.2*s,1.7*s,1.75*s,1.55*s,M.leaf2);ball(t,0,4.75*s,-.15*s,1.5*s,1.45*s,1.5*s,M.leaf);}
for(const [x,z,s] of [[-15,-24,1.2],[15,-23,1.2],[-25,-1,1],[26,-1,1.1],[-15,24,1.3],[15,25,1.15],[-29,20,.85],[29,22,.9]]) tree(x,z,s);
function planter(x,z){cube(world,x,.36,z,2.5,.7,1.45,M.wood);cube(world,x,.73,z,2.25,.13,1.2,M.soil,false);for(let i=0;i<9;i++){const xx=x-1+i*.25;const zz=z+((i%2)*.35-.15);const stem=mesh(cylGeo,M.leaf,world,xx,1.05,zz,.06,.65,.06);ball(world,xx,1.43,zz,.22,.18,.22,[M.pink,M.gold,M.white,M.deepPink][i%4]);}}
for(const [x,z] of [[-9,-4],[9,-4],[-14,5],[14,5],[-9,19],[9,19]]) planter(x,z);
function bench(x,z,rot=0){const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=rot;world.add(b);for(const y of [.7,1,1.3])cube(b,0,y,0,2.3,.22,.3,M.wood);for(const xx of [-.78,.78]){cube(b,xx,.42,0,.18,.75,.5,M.dark);cube(b,xx,1.55,-.16,.18,1.1,.18,M.dark);}}
bench(-12,9,.25);bench(12,11,-.2);bench(-12,-18,-.25);
function lamp(x,z){const l=new THREE.Group();l.position.set(x,0,z);world.add(l);mesh(cylGeo,M.dark,l,0,2.5,0,.13,5,.13);mesh(cylGeo,M.dark,l,0,5.1,0,.9,.13,.16);ball(l,0,4.72,0,.48,.48,.48,M.gold);const glow=new THREE.PointLight('#ffe4a8',4,8,2);glow.position.set(0,4.7,0);l.add(glow);}
for(const z of [-24,-12,0,12,24,36]){lamp(-9.1,z);lamp(9.1,z+4);}

// Original, simple player character with a bobbing walk cycle.
const player=new THREE.Group();world.add(player);player.position.set(0,0,17);
const avatar=new THREE.Group();player.add(avatar);
const skin=mat('#f2c49c'), hair=mat('#754b3a'), coat=mat('#6b94c9'), scarf=mat('#f0bd5c'), pants=mat('#4e5e76'), shoes=mat('#f5e7d0');
ball(avatar,0,2.35,0,.62,.76,.52,skin);ball(avatar,0,2.76,-.18,.67,.5,.56,hair);ball(avatar,0,2.24,.47,.47,.37,.13,hair);
mesh(capsuleGeo,coat,avatar,0,1.15,0,.72,.78,.62);
cube(avatar,0,1.68,.28,.48,.22,.2,scarf);
const limbs=[];for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.27,.68,0);avatar.add(leg);mesh(capsuleGeo,pants,leg,0,-.28,0,.28,.54,.3);cube(leg,0,-.68,.1,.43,.22,.64,shoes);limbs.push(leg);const arm=new THREE.Group();arm.position.set(side*.58,1.52,0);avatar.add(arm);mesh(capsuleGeo,coat,arm,0,-.37,0,.23,.5,.24);ball(arm,0,-.68,.02,.2,.21,.2,skin);limbs.push(arm);}

// A cozy little interior, ready when E is pressed at the doorway.
const interior=new THREE.Group();scene.add(interior);interior.visible=false;
cube(interior,0,-.2,0,24,.4,24,mat('#d8b997'),false);
cube(interior,0,5,-12,24,10,.5,mat('#f9dfd5'));
cube(interior,0,5,12,24,10,.5,mat('#f9dfd5'));
cube(interior,-12,5,0,.5,10,24,mat('#f2cfc9'));
cube(interior,12,5,0,.5,10,24,mat('#f2cfc9'));
cube(interior,0,10,0,24,.5,24,mat('#fff0d7'));
for(const side of [-1,1]){cube(interior,side*8,2.4,-7,1.2,4.8,5, M.wood);for(let i=0;i<5;i++)ball(interior,side*8+(i-2)*.2,4.8,-7,.36,.3,.35,[M.pink,M.gold,M.mint,M.blue][i%4]);}
label(interior,'A SWEET LITTLE START',0,7,-11.65,11,1.6,'#fff8ec','#b94f70','800 49px "Playfair Display", Georgia');
cube(interior,0,3,10,2.8,6,.4,M.wood);cube(interior,0,3,10.25,2.3,5.6,.15,M.pink);ball(interior,.82,2.6,10.42,.12,.12,.1,M.gold);

// Collision volumes match the solid buildings and garden furniture.
const obstacles=[];
function obstacle(x,z,w,d){obstacles.push({x,z,w,d});}
obstacle(0,-10,15,8);obstacle(-19,-11,10,7);obstacle(20,-8,10,7);obstacle(-20,11,9,6);obstacle(20.5,13,12.4,7.2);
for(const [x,z] of [[-15,-24],[15,-23],[-25,-1],[26,-1],[-15,24],[15,25],[-29,20],[29,22]]) obstacle(x,z,2.3,2.3);
for(const [x,z] of [[-9,-4],[9,-4],[-14,5],[14,5],[-9,19],[9,19]]) obstacle(x,z,2.6,1.5);
for(const [x,z] of [[-12,9],[12,11],[-12,-18]]) obstacle(x,z,2.6,1.2);

let mode='outside'; let yaw=0; let camYaw=0; let dragging=false; let lastX=0; let walkTime=0; let ingredientToastUntil=0; const keys=new Set();
const target=new THREE.Vector3();
function updateCamera(dt){if(mode==='outside'){target.set(player.position.x,1.35,player.position.z);const distance=10;const desired=new THREE.Vector3(target.x+Math.sin(camYaw)*distance,target.y+4.4,target.z+Math.cos(camYaw)*distance);const blend=1-Math.exp(-7*dt);camera.position.lerp(desired,blend);camera.lookAt(target.x,1.1,target.z);}else{const blend=1-Math.exp(-3*dt);camera.position.lerp(new THREE.Vector3(0,6,19),blend);camera.lookAt(0,3,-2);}}
function nearestCandy(){return Math.hypot(player.position.x,player.position.z+4.1)<3.1;}
function nearestIngredients(){return Math.hypot(player.position.x-20.5,player.position.z-17.45)<3.25;}
function tryMove(dx,dz){const nx=player.position.x+dx,nz=player.position.z+dz;const radius=.55;const blocked=obstacles.some(o=>nx+radius>o.x-o.w/2&&nx-radius<o.x+o.w/2&&nz+radius>o.z-o.d/2&&nz-radius<o.z+o.d/2);if(!blocked){player.position.x=nx;player.position.z=nz;}}
function setPrompt(show,text){prompt.hidden=!show;if(show)prompt.innerHTML=`<span class="key">E</span><span>${text}</span>`;}
function transition(next){if(mode==='transition')return;mode='transition';setPrompt(false);fade.classList.add('show');setTimeout(()=>{mode=next;if(next==='inside'){world.visible=false;interior.visible=true;player.visible=false;}else{interior.visible=false;world.visible=true;player.visible=true;player.position.set(0,0,-1.5);camYaw=0;}setTimeout(()=>fade.classList.remove('show'),60);},430);}
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e'&&mode==='outside'&&nearestCandy())transition('inside');else if(e.key.toLowerCase()==='e'&&mode==='outside'&&nearestIngredients())ingredientToastUntil=Date.now()+2600;else if(e.key.toLowerCase()==='e'&&mode==='inside')transition('outside');});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{if(dragging&&mode==='outside'){camYaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}});
renderer.domElement.addEventListener('wheel',e=>{if(mode==='outside')camera.fov=THREE.MathUtils.clamp(camera.fov+e.deltaY*.018,38,65);camera.updateProjectionMatrix();},{passive:true});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.045);if(mode==='outside'){
  let x=0,z=0;const forward=keys.has('w')||keys.has('arrowup'),back=keys.has('s')||keys.has('arrowdown'),left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright');if(forward)z-=1;if(back)z+=1;if(left)x-=1;if(right)x+=1;
  const moving=Math.hypot(x,z)>0;if(moving){const len=Math.hypot(x,z);x/=len;z/=len;const speed=6.1*dt;const wx=x*Math.cos(camYaw)+z*Math.sin(camYaw),wz=-x*Math.sin(camYaw)+z*Math.cos(camYaw);tryMove(wx*speed,wz*speed);yaw=Math.atan2(wx,wz);avatar.rotation.y=THREE.MathUtils.damp(avatar.rotation.y,yaw,12,dt);walkTime+=dt*11;for(let i=0;i<limbs.length;i++)limbs[i].rotation.x=Math.sin(walkTime+(i%2)*Math.PI)*.45;avatar.position.y=Math.abs(Math.sin(walkTime*2))*.07;}else{for(const l of limbs)l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt);avatar.position.y=THREE.MathUtils.damp(avatar.position.y,0,8,dt);}
  // Keep the player within the little neighborhood.
  player.position.x=THREE.MathUtils.clamp(player.position.x,-32,32);player.position.z=THREE.MathUtils.clamp(player.position.z,-34,35);
  if(nearestCandy())setPrompt(true,'Enter Candy Shop');
  else if(nearestIngredients())setPrompt(true,Date.now()<ingredientToastUntil?'Our pantry is getting ready!':'Browse Ingredients');
  else setPrompt(false,'');
}updateCamera(dt);renderer.render(scene,camera);}
updateCamera(1);animate();

