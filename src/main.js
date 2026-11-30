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
// Sugarbell Lane stays clear of the candy-shop lot, then runs out at the far edge.
cube(world,0,-.02,8,17,.16,64,M.road,false);cube(world,0,.055,8,18.5,.08,65,M.roadEdge,false);cube(world,0,.11,8,17,.08,64,M.road,false);
cube(world,0,-.02,49,17,.16,22,M.road,false);cube(world,0,.055,49,18.5,.08,22,M.roadEdge,false);cube(world,0,.11,49,17,.08,22,M.road,false);
for(let z=-22;z<60;z+=7)cube(world,0,.16,z,.18,.025,2.5,mat('#d8d2c5'),false);
for(const side of [-1,1]){cube(world,side*11,.04,8,4,.18,65,M.stone,false);cube(world,side*11,.04,49,4,.18,22,M.stone,false);}
// Two cross streets make a small grid and visibly continue beyond the town.
for(const z of [-5,33]){
  cube(world,0,-.02,z,104,.16,15,M.road,false);
  cube(world,0,.055,z,105,.08,16.5,M.roadEdge,false);
  cube(world,0,.11,z,104,.08,15,M.road,false);
  for(let x=-50;x<51;x+=7)cube(world,x,.16,z,.18,.025,2.5,mat('#d8d2c5'),false);
}
for(const z of [-5,33])for(let i=0;i<6;i++)cube(world,0,.205,z-2.5+i,2.6,.035,.48,M.white,false);
// Small pebbled pavers along the street edge.
for(let z=-24;z<41;z+=3.2) for(const side of [-1,1]) cube(world,side*9.25,.155,z,3.2,.035,2.95,mat((Math.floor(z)%2)?'#e6dbc6':'#d9cdb7'),false);
for(let z=41;z<59;z+=3.2)for(const side of [-1,1])cube(world,side*9.25,.155,z,3.2,.035,2.95,mat((Math.floor(z)%2)?'#e6dbc6':'#d9cdb7'),false);

// Rolling distant hills soften the horizon.
for(let i=0;i<13;i++){const x=-58+i*9;const h=8+(i*7%13);const hill=ball(world,x,h*.36,-48,12,h,8,i%2?M.leaf:M.grass2);hill.castShadow=false;}

// Candy shop sits on a grassy north-side lot, set back from the roadway.
const shop = new THREE.Group(); shop.position.set(0,0,-37); world.add(shop);
// An enlarged shell leaves room for a broad, real walk-in floor behind the facade.
cube(shop,0,4,-20,24,8,.55,M.cream);
cube(shop,-11.72,4,-8,.56,8,24,M.cream);cube(shop,11.72,4,-8,.56,8,24,M.cream);
cube(shop,-9.5,4,4,5,8,.5,M.cream);cube(shop,9.5,4,4,5,8,.5,M.cream);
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
  // Clear jars packed with individually wrapped taffy, plus unmistakable lollipops.
  for(let j=0;j<4;j++){
    const jx=x-1.35+j*.9;
    mesh(cylGeo,M.glass,shop,jx,2.85,4.66,.32,.94,.3);
    mesh(cylGeo,M.gold,shop,jx,3.34,4.66,.35,.1,.33);
    for(let k=0;k<5;k++){
      const candyMat=[M.pink,M.gold,M.blue,M.mint,M.deepPink][(j+k+(x>0?2:0))%5];
      const cy=2.48+(k%3)*.25;
      cube(shop,jx+((k%2)-.5)*.12,cy,4.91,.26,.13,.11,candyMat);
      ball(shop,jx+((k%2)-.5)*.12-.16,cy,4.91,.07,.11,.075,M.white);
      ball(shop,jx+((k%2)-.5)*.12+.16,cy,4.91,.07,.11,.075,M.white);
    }
  }
  for(let j=0;j<4;j++){
    const lx=x-1.38+j*.92;const candyMat=[M.deepPink,M.gold,M.mint,M.blue][j];
    mesh(cylGeo,M.white,shop,lx,4.12,4.66,.055,.65,.055);
    ball(shop,lx,4.65,4.66,.3,.3,.14,candyMat);
    const swirl=mesh(new THREE.TorusGeometry(.17,.035,8,24),j%2?M.white:M.pink,shop,lx,4.65,4.82);
    swirl.scale.set(.95,1,1);
    ball(shop,lx,4.65,4.84,.055,.055,.025,M.white);
  }
}
// Central door, brass handle and tiny transom.
const shopFrontDoor=new THREE.Group();shopFrontDoor.position.set(-1.025,0,4.16);shop.add(shopFrontDoor);
cube(shopFrontDoor,1.025,2.1,0,2.05,4.2,.2,M.wood);
cube(shopFrontDoor,1.025,2.17,.14,1.72,3.75,.12,M.pink);
cube(shopFrontDoor,1.025,3.8,.23,1.58,.5,.08,M.glass,false);
ball(shopFrontDoor,1.63,1.65,.29,.1,.1,.08,M.gold);
cube(shop,0,.18,5.42,3.6,.36,2.7,M.stone,false);
cube(shop,0,7.12,4.17,5.25,.95,.28,M.white);
label(shop,'SWEET SHOP',0,7.12,4.34,4.8,.68,'#fff8ec','#b94f70','800 49px "DM Sans", Arial');
// Roof gable gives the shop a cozy, storybook silhouette.
const gableGeo=new THREE.ConeGeometry(8.6,4.1,4);const gable=mesh(gableGeo,M.pink,shop,0,9.85,-8,1.45,1,1.45);gable.rotation.y=Math.PI/4;
cube(shop,0,8.5,3.72,15.5,.18,.25,M.white);
cube(shop,0,8.5,-8,24,.25,24,M.pink);

// A short flagstone walk connects the shop's front steps to the end of the street.
cube(world,0,.09,-28.8,5.8,.14,12.0,M.roadEdge,false);
cube(world,0,.17,-28.8,5.15,.06,11.6,M.stone,false);
for(let i=0;i<6;i++)cube(world,0,.215,-34+i*1.75,4.8,.025,.08,mat(i%2?'#c9bba4':'#e8ddca'),false);

// Neighboring bakery, florist and homes.
function building(x,z,color,roofColor,name,scale=1){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cube(g,0,2.7,0,11*scale,5.4*scale,7*scale,color);cube(g,0,5.48,3.56*scale,11.6*scale,.35*scale,.35*scale,roofColor);const roof=mesh(new THREE.ConeGeometry(7.2*scale,3.3*scale,4),roofColor,g,0,7,0);roof.rotation.y=Math.PI/4;for(const wx of [-3.2,3.2]){cube(g,wx,3.1,3.55*scale,1.8*scale,2*scale,.16,M.wood);cube(g,wx,3.1,3.66*scale,1.48*scale,1.65*scale,.1,M.glass,false);cube(g,wx,3.1,3.75*scale,.1,.0+2*scale,.1,M.white,false);}cube(g,0,1.65,3.72*scale,1.6*scale,3.3*scale,.18,M.wood);cube(g,0,1.7,3.85*scale,1.25*scale,3*scale,.12,M.pink);cube(g,0,5.05,3.78*scale,4.2*scale,.7*scale,.2,M.white);label(g,name,0,5.06,3.9*scale,3.8*scale,.48*scale,'#fff8ec','#76524a','800 38px "DM Sans", Arial');}
building(-19,-17,M.mint,M.roof,'BAKERY',.9);
building(20,-18,M.blue,mat('#cc855f'),'FLOWERS',.9);
building(-20,11,mat('#eed4a6'),mat('#a96d59'),'POST',.85);

// The neighborhood ingredient pantry: a distinctive, richly dressed storefront.
const supplyStore = new THREE.Group(); supplyStore.position.set(20.5,0,13); world.add(supplyStore);
const supply = {
  wall: mat('#f0dfba'), mint: mat('#4d8d82'), deepMint: mat('#31685f'), roof: mat('#456b63'), trim: mat('#fff2d8'), brick: mat('#d5b586'), wood: mat('#8b5c3f'), darkWood: mat('#604638'), glass: mat('#9fcbd0',.24,{metalness:.08}), gold: mat('#dda951',.46,{metalness:.2}), paper: mat('#f6e9cf'), cocoa: mat('#745044'), berry: mat('#c95367'), herb: mat('#77964e'),
};
// The facade keeps its original storefront scale; a larger shell makes room behind it.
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
// The glazed hinged entry is added after shifting the facade forward onto the sidewalk.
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
// Pull the detailed facade forward so it faces a broad walk from the sidewalk.
for(const piece of supplyStore.children)piece.position.z+=6;
// A roomy shop shell and covered roof extend behind the original facade.
cube(supplyStore,0,3.5,-12,24,7,.55,supply.wall);
cube(supplyStore,-11.72,3.5,-.65,.56,7,22.7,supply.wall);cube(supplyStore,11.72,3.5,-.65,.56,7,22.7,supply.wall);
cube(supplyStore,-9.5,3.5,10.7,5,7,.5,supply.wall);cube(supplyStore,9.5,3.5,10.7,5,7,.5,supply.wall);
for(const x of [-1.45,1.45])cube(supplyStore,x,3.5,10.7,.55,7,.5,supply.wall);
cube(supplyStore,0,7.25,-.65,24,.5,24,supply.roof);
// Recessed hinged glazed entry with brass hardware.
const supplyFrontDoor=new THREE.Group();supplyFrontDoor.position.set(-.975,0,9.77);supplyStore.add(supplyFrontDoor);
cube(supplyFrontDoor,.975,2.55,0,1.95,4.85,.22,supply.deepMint);
cube(supplyFrontDoor,.975,2.65,.12,1.58,4.45,.12,supply.wood);
cube(supplyFrontDoor,.975,3.54,.18,1.28,2.4,.08,supply.glass,false);
cube(supplyFrontDoor,.975,1.3,.18,1.27,1.55,.1,supply.mint);
cube(supplyFrontDoor,.975,2.25,.24,.08,1.75,.12,supply.trim);
cube(supplyFrontDoor,.975,3.54,.24,1.34,.09,.12,supply.trim);
ball(supplyFrontDoor,1.52,2.35,.34,.11,.11,.1,supply.gold);
// Paving joins the sidewalk to the raised doorstep.
cube(world,15.7,.15,24.15,10.0,.12,2.8,mat('#d9c8ad'),false);
cube(world,19.8,.16,24.25,6.2,.14,6.2,mat('#e9ddc8'),false);
for(let i=0;i<7;i++)cube(world,12.0+i*1.15,.24,24.15,.08,.025,2.6,mat('#c4b397'),false);

// Empty, walkable ingredient shop interior with broad future-stock shelving.
const ingredientRoom=new THREE.Group();ingredientRoom.position.set(20.5,0,11);scene.add(ingredientRoom);ingredientRoom.visible=true;
const pantryFloor=mat('#e9dfc9'), pantryWall=mat('#f3ead8'), pantryShelf=mat('#987450'), pantryTrim=mat('#4d7f72');
cube(ingredientRoom,0,-.18,0,24,.36,24,pantryFloor,false);
for(let ix=0;ix<8;ix++)for(let iz=0;iz<8;iz++)cube(ingredientRoom,-10.5+ix*3,.035,-10.5+iz*3,2.92,.05,2.92,(ix+iz)%2?mat('#efe6d6') : mat('#e4dfd2'),false);
cube(ingredientRoom,0,5,-12,24,10,.5,pantryWall);cube(ingredientRoom,-12,5,0,.5,10,24,pantryWall);cube(ingredientRoom,12,5,0,.5,10,24,pantryWall);
for(const x of [-9.5,9.5])cube(ingredientRoom,x,5,12,5,10,.5,pantryWall);for(const x of [-1.4,1.4])cube(ingredientRoom,x,5,12,.55,10,.5,pantryWall);
cube(ingredientRoom,0,7.45,0,24,.5,24,mat('#fffaf0'));
for(const x of [-7,0,7]){cube(ingredientRoom,x,7.1,0,.34,.12,.34,supply.gold);const glow=new THREE.PointLight('#fff2db',1.8,20,2);glow.position.set(x,6.6,0);ingredientRoom.add(glow);}
cube(ingredientRoom,0,.65,-11.68,23.6,1.3,.14,pantryTrim);
label(ingredientRoom,'OPEN INGREDIENT PANTRY',0,8.8,11.68,12,.68,'#31685f','#fff1d2','800 38px "DM Sans", Arial');
function emptyPantryRack(parent,x,z,w=7,rotateY=0){
  const r=new THREE.Group();r.position.set(x,0,z);r.rotation.y=rotateY;parent.add(r);
  for(const sx of [-w/2+.12,w/2-.12])cube(r,sx,2.15,0,.18,4.3,.7,pantryShelf);
  for(const y of [.9,2.0,3.1,4.2])cube(r,0,y,.1,w,.16,.85,pantryShelf);
}
emptyPantryRack(ingredientRoom,-6.8,-10.3,7);emptyPantryRack(ingredientRoom,6.8,-10.3,7);
emptyPantryRack(ingredientRoom,-10.3,-2,6,Math.PI/2);emptyPantryRack(ingredientRoom,10.3,2,6,Math.PI/2);
function pantryCounter(parent,x,z,w,d){
  for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.18,d/2-.18])cube(parent,x+dx,.4,z+dz,.16,.76,.16,pantryTrim);
  cube(parent,x,.82,z,w,.16,d,pantryTrim);cube(parent,x,.94,z,w+.08,.12,d+.08,mat('#e4d3b5'));
}
pantryCounter(ingredientRoom,0,4.8,7,1.6);pantryCounter(ingredientRoom,-5,0,3.5,2.0);pantryCounter(ingredientRoom,5,0,3.5,2.0);

// Flowerbeds, trees and small candy-colored garden details.
function tree(x,z,s=1){const t=new THREE.Group();t.position.set(x,0,z);world.add(t);mesh(cylGeo,M.wood,t,0,1.5*s,0,.48*s,3*s,.48*s);ball(t,-.8*s,3.4*s,0,1.65*s,1.6*s,1.5*s,M.leaf);ball(t,.7*s,3.75*s,.2*s,1.7*s,1.75*s,1.55*s,M.leaf2);ball(t,0,4.75*s,-.15*s,1.5*s,1.45*s,1.5*s,M.leaf);}
for(const [x,z,s] of [[-15,-24,1.2],[15,-23,1.2],[-25,-1,1],[26,-1,1.1],[-15,24,1.3],[15,25,1.15],[-29,20,.85],[29,22,.9]]) tree(x,z,s);
for(const [x,z,s] of [[-39,-34,1.25],[40,-34,.82],[-42,12,1.35],[41,18,.95],[-36,43,.9],[39,44,1.3],[-35,-18,.85],[36,-18,1.15],[-42,23,1.05],[42,23,.82],[-31,7,.9],[35,7,1.15]])tree(x,z,s);
function bush(x,z,s=1){ball(world,x-.46*s,.62*s,z,.75*s,.62*s,.62*s,M.leaf2);ball(world,x+.38*s,.58*s,z+.18*s,.7*s,.58*s,.72*s,M.leaf);ball(world,x,.82*s,z-.28*s,.66*s,.58*s,.62*s,M.leaf2);}
for(const [x,z,s] of [[-32,-31,1],[-29,-29,.8],[32,-31,.9],[35,-29,1.05],[-34,5,.9],[33,5,.8],[-34,39,1],[34,40,1.15],[-27,28,.75],[29,-17,.9]])bush(x,z,s);
function planter(x,z){cube(world,x,.36,z,2.5,.7,1.45,M.wood);cube(world,x,.73,z,2.25,.13,1.2,M.soil,false);for(let i=0;i<9;i++){const xx=x-1+i*.25;const zz=z+((i%2)*.35-.15);const stem=mesh(cylGeo,M.leaf,world,xx,1.05,zz,.06,.65,.06);ball(world,xx,1.43,zz,.22,.18,.22,[M.pink,M.gold,M.white,M.deepPink][i%4]);}}
for(const [x,z] of [[-14,-4],[14,-4],[-14,5],[14,5],[-9,19],[9,19]]) planter(x,z);
function bench(x,z,rot=0){const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=rot;world.add(b);for(const xx of [-.7,-.35,0,.35,.7])cube(b,xx,.72,0,.3,.16,.34,M.wood);for(const y of [1.15,1.48,1.81])cube(b,0,y,-.19,2.15,.23,.16,M.wood);for(const xx of [-.86,.86]){cube(b,xx,.38,0,.16,.7,.5,M.dark);cube(b,xx,1.12,-.18,.18,1.45,.18,M.dark);cube(b,xx,1.76,0,.3,.15,.52,M.dark);}}
bench(-12,9,.25);bench(12,11,-.2);bench(-12,-18,-.25);
function trashcan(x,z){const b=new THREE.Group();b.position.set(x,0,z);world.add(b);mesh(cylGeo,mat('#4d5c58',.7,{metalness:.35}),b,0,.72,0,.52,1.35,.52);mesh(cylGeo,M.dark,b,0,1.42,0,.58,.16,.58);cube(b,0,1.08,.48,.42,.4,.08,M.dark,false);mesh(cylGeo,M.gold,b,0,.22,0,.57,.12,.57);}
for(const [x,z] of [[-13.1,9],[13.1,14],[-13,-18],[13,41],[-38,9],[38,12]])trashcan(x,z);
function hydrant(x,z){const h=new THREE.Group();h.position.set(x,0,z);world.add(h);mesh(cylGeo,M.red,h,0,.58,0,.36,1.05,.36);mesh(cylGeo,M.red,h,0,1.15,0,.55,.25,.55);mesh(cylGeo,M.red,h,0,.75,.42,.28,.3,.3);mesh(cylGeo,M.white,h,0,1.33,0,.24,.14,.24);}
for(const [x,z] of [[-8,21],[8,-19]])hydrant(x,z);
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
const ingredientActor=new THREE.Group();ingredientRoom.add(ingredientActor);const ingredientAvatar=avatar.clone(true);ingredientActor.add(ingredientAvatar);ingredientActor.visible=false;

// Fully built, walk-through rooms share the town scene; doors never trigger a scene load.
const interior=new THREE.Group();interior.position.set(0,0,-45);scene.add(interior);interior.visible=true;
const shopActor=new THREE.Group();interior.add(shopActor);const shopAvatar=avatar.clone(true);shopActor.add(shopAvatar);shopActor.visible=false;
const shopFloors=mat('#e9d7c3'), shopWall=mat('#fff0d9'), shopRose=mat('#d78da0'), shopWood=mat('#916247'), shopShelf=mat('#a57957'), shopGlass=mat('#b5dce1',.22,{metalness:.06}), shopGold=mat('#e2b65e',.42,{metalness:.2});
cube(interior,0,-.2,0,24,.4,24,shopFloors,false);
// The rear opening leads directly into the baking room.
cube(interior,-7,5,-12,10,10,.5,shopWall);cube(interior,7,5,-12,10,10,.5,shopWall);cube(interior,0,8.35,-12,4,3.3,.5,shopWall);
cube(interior,12,5,0,.5,10,24,shopWall);cube(interior,-12,5,0,.5,10,24,shopWall);
// Wide window bays remain open behind the storefront glass; only the door jambs are solid.
for(const x of [-9.5,9.5])cube(interior,x,5,12,5,10,.5,shopWall);
for(const x of [-1.7,1.7])cube(interior,x,5,12,1,10,.5,shopWall);
cube(interior,0,8.0,0,24,.5,24,mat('#fff8eb'));
for(let ix=0;ix<8;ix++)for(let iz=0;iz<8;iz++)cube(interior,-10.5+ix*3,.015,-10.5+iz*3,2.92,.025,2.92,(ix+iz)%2?mat('#f4e8d6'):mat('#eadcc9'),false);
for(const x of [-7,0,7]){cube(interior,x,7.45,0,.32,.1,.32,shopGold);const glow=new THREE.PointLight('#fff0d5',1.8,19,2);glow.position.set(x,7.05,0);interior.add(glow);}
// Rose wainscot, picture rail and warm ceiling trim make the shop feel finished.
cube(interior,-7,.65,-11.72,9.5,1.3,.12,shopRose,false);cube(interior,7,.65,-11.72,9.5,1.3,.12,shopRose,false);
cube(interior,11.72,.65,0,.12,1.3,23.5,shopRose,false);
cube(interior,-11.72,.65,3.4,.12,1.3,17.0,shopRose,false);
cube(interior,-11.72,.65,-9.9,.12,1.3,4.0,shopRose,false);
cube(interior,0,1.35,-11.63,23.6,.12,.16,shopGold,false);
cube(interior,11.63,1.35,0,.16,.12,23.6,shopGold,false);
cube(interior,-11.63,1.35,3.4,.16,.12,17.0,shopGold,false);
cube(interior,-11.63,1.35,-9.9,.16,.12,4.0,shopGold,false);
label(interior,'A SWEET LITTLE START',0,8.1,-11.68,10,.95,'#fff8ec','#b94f70','800 46px "Playfair Display", Georgia');

function candyShelf(parent,x,z,width=5.2,rotateY=0){
  const rack=new THREE.Group();rack.position.set(x,0,z);rack.rotation.y=rotateY;parent.add(rack);
  for(const sx of [-width/2+.12,width/2-.12])cube(rack,sx,2.55,0,.18,5.1,.72,shopWood);
  for(const y of [.95,2.2,3.45,4.7]){
    cube(rack,0,y,.12,width,.18,1.0,shopShelf);
    cube(rack,0,y+.16,.62,width,.08,.1,shopGold);
  }
  return rack;
}
// Empty wall shelves, counters and roomy display islands leave space for future stock.
candyShelf(interior,-6.8,-10.4,5.2);candyShelf(interior,6.8,-10.4,5.2);
candyShelf(interior,10.45,-3.2,5.2,Math.PI/2);candyShelf(interior,-10.45,3.2,5.2,-Math.PI/2);
cube(interior,0,.72,5.25,6.2,1.35,1.4,shopWood);cube(interior,0,1.45,5.25,6.5,.18,1.65,mat('#d8b78b'));
function emptyDisplay(parent,x,z,w=3.6,d=1.8){
  for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.18,d/2-.18])cube(parent,x+dx,.42,z+dz,.16,.78,.16,shopWood);
  cube(parent,x,.88,z,w,.18,d,shopWood);cube(parent,x,.99,z,w+.08,.1,d+.08,mat('#d8b78b'));
}
emptyDisplay(interior,-5,0,3.6,1.8);emptyDisplay(interior,5,0,3.6,1.8);emptyDisplay(interior,0,-4.8,3.8,1.8);
// The rear doorway opens directly into the blue baking room.
const bakeDoor=new THREE.Group();bakeDoor.position.set(-2.15,0,-11.62);interior.add(bakeDoor);
cube(bakeDoor,2.15,2.35,0,4.3,4.7,.28,shopWood);
cube(bakeDoor,2.15,2.38,.18,3.82,4.35,.12,mat('#719fa0'));
cube(bakeDoor,2.15,3.25,.27,3.55,.12,.1,shopGold);cube(bakeDoor,2.15,1.0,.27,3.55,.12,.1,shopGold);
ball(bakeDoor,3.82,2.25,.35,.1,.1,.1,shopGold);
cube(bakeDoor,2.15,4.92,.03,4.8,.62,.35,shopRose);
label(bakeDoor,'BAKING SPACE',2.15,4.93,.25,4.3,.42,'#d78da0','#fff7e9','800 28px "DM Sans", Arial');

// An empty, generously sized ocean-blue baking room behind the candy shop.
const bakery=new THREE.Group();bakery.position.set(0,0,-69);scene.add(bakery);bakery.visible=true;
const bakeryActor=new THREE.Group();bakery.add(bakeryActor);const bakeryAvatar=avatar.clone(true);bakeryActor.add(bakeryAvatar);bakeryActor.visible=false;
const blueWall=mat('#4ba6b1'), blueTrim=mat('#287784'), blueTile=mat('#d7eeee',.23), ivoryTile=mat('#f5f2e8',.22), grout=mat('#9dbfc2');
cube(bakery,0,-.18,0,24,.36,24,blueTile,false);
for(let ix=0;ix<8;ix++)for(let iz=0;iz<8;iz++){
  const x=-10.5+ix*3,z=-10.5+iz*3;
  cube(bakery,x,.035,z,2.92,.055,2.92,(ix+iz)%2?ivoryTile:mat('#e5f0ec',.25),false);
}
// Turquoise tiled walls; the broad front opening aligns with the shop's rear door.
cube(bakery,0,5,-12,24,10,.5,blueWall);cube(bakery,-12,5,0,.5,10,24,blueWall);cube(bakery,12,5,0,.5,10,24,blueWall);
for(const x of [-7,7])cube(bakery,x,5,12,10,10,.5,blueWall);cube(bakery,0,8.4,12,4,3.2,.5,blueWall);
cube(bakery,0,.65,-11.68,23.6,1.3,.14,blueTrim);
cube(bakery,11.68,.65,0,.14,1.3,23.6,blueTrim);cube(bakery,-11.68,.65,0,.14,1.3,23.6,blueTrim);
cube(bakery,0,9.85,0,24,.5,24,mat('#edf5ee'));
for(const x of [-7,0,7]){cube(bakery,x,8.55,0,.34,.12,.34,shopGold);const glow=new THREE.PointLight('#fff4df',1.8,20,2);glow.position.set(x,8.1,0);bakery.add(glow);}
label(bakery,'OPEN BAKING SPACE',0,8.8,11.68,10,.68,'#287784','#fff6e3','800 39px "DM Sans", Arial');
// Empty counters and machine bays leave a clear central aisle for easy walking.
function workCounter(parent,x,z,w,d){
  for(const dx of [-w/2+.2,w/2-.2])for(const dz of [-d/2+.2,d/2-.2])cube(parent,x+dx,.43,z+dz,.18,.82,.18,blueTrim);
  cube(parent,x,.9,z,w,.16,d,blueTrim);cube(parent,x,1.02,z,w+.08,.12,d+.08,mat('#dbe7e4',.25));
}
workCounter(bakery,-7,-5,4.2,2.8);workCounter(bakery,-7,1.4,4.2,2.8);
workCounter(bakery,7,-5,4.2,2.8);workCounter(bakery,7,1.4,4.2,2.8);
workCounter(bakery,0,-9,10,1.6);
// Empty wall shelving shows where future tools and ingredients can go.
for(const x of [-10.5,10.5]){
  for(const y of [1.6,3.1,4.6])cube(bakery,x,y,-9.2,1.1,.14,5.2,shopWood);
  for(const y of [1.6,3.1,4.6])cube(bakery,x,y,9.0,1.1,.14,5.2,shopWood);
}

// Collision volumes keep the player in the two rooms and clear of the fixtures.
const shopObstacles=[
  {x:-7,z:-12,w:10,d:.5},{x:0,z:-12,w:4,d:.6},{x:7,z:-12,w:10,d:.5},{x:-12,z:0,w:.5,d:24},{x:12,z:0,w:.5,d:24},
  {x:0,z:12,w:3.4,d:.6},
  {x:-9.5,z:12,w:5,d:.5},{x:9.5,z:12,w:5,d:.5},{x:-1.7,z:12,w:1,d:.5},{x:1.7,z:12,w:1,d:.5},
  {x:-6.8,z:-10.4,w:5.4,d:1.1},{x:6.8,z:-10.4,w:5.4,d:1.1},
  {x:-10.45,z:-3.2,w:1.1,d:5.4},{x:10.45,z:3.2,w:1.1,d:5.4},
  {x:0,z:5.25,w:6.6,d:1.7},
  {x:-5,z:0,w:3.7,d:1.9},{x:5,z:0,w:3.7,d:1.9},{x:0,z:-4.8,w:4,d:2}
];
const bakeryObstacles=[
  {x:0,z:-12,w:24,d:.5},{x:-12,z:0,w:.5,d:24},{x:12,z:0,w:.5,d:24},
  {x:-9.5,z:12,w:5,d:.5},{x:0,z:12,w:3.4,d:.6},{x:9.5,z:12,w:5,d:.5},{x:-1.7,z:12,w:1,d:.5},{x:1.7,z:12,w:1,d:.5},
  {x:-7,z:-5,w:4.3,d:2.9},{x:-7,z:1.4,w:4.3,d:2.9},{x:7,z:-5,w:4.3,d:2.9},{x:7,z:1.4,w:4.3,d:2.9},{x:0,z:-9,w:10.1,d:1.7},
  {x:-10.5,z:-9.2,w:1.2,d:5.3},{x:10.5,z:-9.2,w:1.2,d:5.3},{x:-10.5,z:9,w:1.2,d:5.3},{x:10.5,z:9,w:1.2,d:5.3}
];
const ingredientObstacles=[
  {x:0,z:-12,w:24,d:.5},{x:-12,z:0,w:.5,d:24},{x:12,z:0,w:.5,d:24},
  {x:-9.5,z:12,w:5,d:.5},{x:0,z:12,w:2.8,d:.6},{x:9.5,z:12,w:5,d:.5},{x:-1.4,z:12,w:.55,d:.5},{x:1.4,z:12,w:.55,d:.5},
  {x:-6.8,z:-10.3,w:7.1,d:1},{x:6.8,z:-10.3,w:7.1,d:1},
  {x:-10.3,z:-2,w:1,d:6.2},{x:10.3,z:2,w:1,d:6.2},
  {x:0,z:4.8,w:7.1,d:1.7},{x:-5,z:0,w:3.6,d:2.1},{x:5,z:0,w:3.6,d:2.1}
];

// Collision volumes match the solid buildings and garden furniture.
const obstacles=[];
function obstacle(x,z,w,d){obstacles.push({x,z,w,d});}
// Outer collision walls leave a wide centered opening at each customer entrance.
obstacle(-11.72,-45,.6,24);obstacle(11.72,-45,.6,24);obstacle(0,-57,24,.6);
obstacle(-9.5,-33,5,.5);obstacle(0,-33,2.4,.6);obstacle(9.5,-33,5,.5);obstacle(-1.7,-33,1,.5);obstacle(1.7,-33,1,.5);
obstacle(-19,-17,10,7);obstacle(20,-18,10,7);obstacle(-20,11,9,6);
obstacle(8.78,12.35,.6,22.7);obstacle(32.22,12.35,.6,22.7);obstacle(20.5,1,24,.6);
obstacle(11,23.7,5,.5);obstacle(20.5,23.7,2.4,.6);obstacle(30,23.7,5,.5);obstacle(19.05,23.7,.55,.5);obstacle(21.95,23.7,.55,.5);
for(const [x,z] of [[-15,-24],[15,-23],[-25,-1],[26,-1],[-15,24],[15,25],[-29,20],[29,22]]) obstacle(x,z,2.3,2.3);
for(const [x,z] of [[-9,-4],[9,-4],[-14,5],[14,5],[-9,19],[9,19]]) obstacle(x,z,2.6,1.5);
for(const [x,z] of [[-12,9],[12,11],[-12,-18]]) obstacle(x,z,2.6,1.2);

const shopLimbs=shopAvatar.children.slice(5), bakeryLimbs=bakeryAvatar.children.slice(5);
const ingredientLimbs=ingredientAvatar.children.slice(5);
let mode='outside'; let yaw=0; let camYaw=0; let dragging=false; let lastX=0; let walkTime=0; let ingredientToastUntil=0; const keys=new Set();
const target=new THREE.Vector3();
let cameraSnap=true;
function updateCamera(dt){
  let actor=player,distance=10,height=4.4,lookAhead=0;
  if(mode==='inside'){actor=shopActor;distance=4.6;height=3.5;lookAhead=-3.2;}
  if(mode==='baking'){actor=bakeryActor;distance=4.2;height=3.1;lookAhead=-2.6;}
  if(mode==='ingredients'){actor=ingredientActor;distance=4.6;height=3.5;lookAhead=-2.8;}
  actor.getWorldPosition(target);target.y=1.35;
  const desired=new THREE.Vector3(target.x+Math.sin(camYaw)*distance,target.y+height,target.z+Math.cos(camYaw)*distance);
  if(cameraSnap){camera.position.copy(desired);cameraSnap=false;}else{const blend=1-Math.exp(-(mode==='outside'?7:5)*dt);camera.position.lerp(desired,blend);}
  camera.lookAt(target.x,1.1,target.z+lookAhead);
}
function nearestCandy(){return Math.hypot(player.position.x,player.position.z+31.7)<3.1;}
function nearestIngredients(){return Math.hypot(player.position.x-20.5,player.position.z-25.3)<3.0;}
function nearestBakeryDoor(){return Math.hypot(shopActor.position.x,shopActor.position.z+10.3)<2.35;}
function nearestShopExit(){return Math.hypot(shopActor.position.x,shopActor.position.z-10.1)<2.35;}
function nearestBakeryExit(){return Math.hypot(bakeryActor.position.x,bakeryActor.position.z-10.1)<2.25;}
function nearestIngredientExit(){return Math.hypot(ingredientActor.position.x,ingredientActor.position.z-10.1)<2.35;}
function tryMove(dx,dz){const nx=player.position.x+dx,nz=player.position.z+dz;const radius=.55;const blocked=obstacles.some(o=>nx+radius>o.x-o.w/2&&nx-radius<o.x+o.w/2&&nz+radius>o.z-o.d/2&&nz-radius<o.z+o.d/2);if(!blocked){player.position.x=nx;player.position.z=nz;}}
function setPrompt(show,text){prompt.hidden=!show;if(show)prompt.innerHTML=`<span class="key">E</span><span>${text}</span>`;}
function animateDoor(door,open,done){
  const start=performance.now(),from=door.rotation.y,to=open?(door===bakeDoor?Math.PI*.48:-Math.PI*.48):0,duration=420;
  const frame=now=>{const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,3);door.rotation.y=from+(to-from)*ease;if(t<1)requestAnimationFrame(frame);else done();};
  requestAnimationFrame(frame);
}
function transition(next){
  if(mode==='transition')return;const previous=mode;mode='transition';setPrompt(false);
  const door=previous==='outside'?(next==='inside'?shopFrontDoor:supplyFrontDoor):(previous==='inside'?(next==='baking'||next==='inside'?bakeDoor:shopFrontDoor):previous==='baking'?bakeDoor:supplyFrontDoor);
  const opening=(previous==='outside'&&next!=='outside')||(previous==='inside'&&next==='baking');
  animateDoor(door,opening,()=>{
    world.visible=true;interior.visible=true;bakery.visible=true;ingredientRoom.visible=true;
    player.visible=next==='outside';shopActor.visible=next==='inside';bakeryActor.visible=next==='baking';ingredientActor.visible=next==='ingredients';
    if(next==='outside'){
      if(previous==='ingredients')player.position.set(20.5,0,26.4);else player.position.set(0,0,-31.6);
    }
    if(next==='inside'){
      if(previous==='baking')shopActor.position.set(0,0,-8.2);else shopActor.position.set(0,0,7.6);
      shopAvatar.rotation.y=Math.PI;
    }
    if(next==='baking'){bakeryActor.position.set(0,0,7.6);bakeryAvatar.rotation.y=Math.PI;}
    if(next==='ingredients'){ingredientActor.position.set(0,0,7.6);ingredientAvatar.rotation.y=Math.PI;}
    camYaw=0;mode=next;cameraSnap=true;
  });
}
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  keys.add(e.key.toLowerCase());
  if(e.key.toLowerCase()!=='e')return;
  if(mode==='outside'&&nearestCandy())transition('inside');
  else if(mode==='outside'&&nearestIngredients())transition('ingredients');
  else if(mode==='inside'&&nearestBakeryDoor())transition('baking');
  else if(mode==='inside'&&nearestShopExit())transition('outside');
  else if(mode==='baking'&&nearestBakeryExit())transition('inside');
  else if(mode==='ingredients'&&nearestIngredientExit())transition('outside');
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{if(dragging&&mode!=='transition'){camYaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}});
renderer.domElement.addEventListener('wheel',e=>{camera.fov=THREE.MathUtils.clamp(camera.fov+e.deltaY*.018,38,65);camera.updateProjectionMatrix();},{passive:true});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const clock=new THREE.Clock();
function moveActor(actor,model,limbs,dt,obstacleList,bounds,speed){
  let x=0,z=0;const forward=keys.has('w')||keys.has('arrowup'),back=keys.has('s')||keys.has('arrowdown'),left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright');
  if(forward)z-=1;if(back)z+=1;if(left)x-=1;if(right)x+=1;
  const moving=Math.hypot(x,z)>0;
  if(moving){
    const len=Math.hypot(x,z);x/=len;z/=len;const dx=(x*Math.cos(camYaw)+z*Math.sin(camYaw))*speed*dt,dz=(-x*Math.sin(camYaw)+z*Math.cos(camYaw))*speed*dt;
    const nx=actor.position.x+dx,nz=actor.position.z+dz,r=.52;
    if(nx>bounds.minX&&nx<bounds.maxX&&!obstacleList.some(o=>nx+r>o.x-o.w/2&&nx-r<o.x+o.w/2&&actor.position.z+r>o.z-o.d/2&&actor.position.z-r<o.z+o.d/2))actor.position.x=nx;
    if(nz>bounds.minZ&&nz<bounds.maxZ&&!obstacleList.some(o=>actor.position.x+r>o.x-o.w/2&&actor.position.x-r<o.x+o.w/2&&nz+r>o.z-o.d/2&&nz-r<o.z+o.d/2))actor.position.z=nz;
    model.rotation.y=Math.atan2(dx,dz);walkTime+=dt*11;for(let i=0;i<limbs.length;i++)limbs[i].rotation.x=Math.sin(walkTime+(i%2)*Math.PI)*.42;model.position.y=Math.abs(Math.sin(walkTime*2))*.06;
  }else{for(const limb of limbs)limb.rotation.x=THREE.MathUtils.damp(limb.rotation.x,0,8,dt);model.position.y=THREE.MathUtils.damp(model.position.y,0,8,dt);}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.045);
  if(mode==='outside'){
    moveActor(player,avatar,limbs,dt,obstacles,{minX:-32,maxX:32,minZ:-40,maxZ:35},6.1);
    if(nearestCandy())setPrompt(true,'Enter Candy Shop');
    else if(nearestIngredients())setPrompt(true,'Enter Ingredient Shop');
    else setPrompt(false,'');
  }else if(mode==='inside'){
    moveActor(shopActor,shopAvatar,shopLimbs,dt,shopObstacles,{minX:-10.75,maxX:10.75,minZ:-10.75,maxZ:10.75},4.5);
    if(nearestBakeryDoor())setPrompt(true,'Enter Baking Space');
    else if(nearestShopExit())setPrompt(true,'Return Outside');
    else setPrompt(false,'');
  }else if(mode==='baking'){
    moveActor(bakeryActor,bakeryAvatar,bakeryLimbs,dt,bakeryObstacles,{minX:-10.7,maxX:10.7,minZ:-10.7,maxZ:10.7},3.9);
    if(nearestBakeryExit())setPrompt(true,'Return to Candy Shop');else setPrompt(false,'');
  }else if(mode==='ingredients'){
    moveActor(ingredientActor,ingredientAvatar,ingredientLimbs,dt,ingredientObstacles,{minX:-10.7,maxX:10.7,minZ:-10.7,maxZ:10.7},4.2);
    if(nearestIngredientExit())setPrompt(true,'Return Outside');else setPrompt(false,'');
  }else setPrompt(false,'');
  updateCamera(dt);renderer.render(scene,camera);
}
updateCamera(1);animate();

