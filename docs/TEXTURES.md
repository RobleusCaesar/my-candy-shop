# My Candy Shop — ideal textures

This lists the texture each object in the candy shop and bakery should ideally use. Today every
surface is a flat colour or a small canvas texture drawn in code (`tileMaterial`, `brickMaterial`,
`stripeMaterial` in `src/kit.js`, plus the candy-cane and swirl canvases in `src/candyshop.js`).
When real texture files are added, the table below says what to make for each object.

## House style

- **Look:** soft, stylized PBR. Picture a toy shop or a picture book, not photo-real. Edges are
  slightly rounded, colours are pastel but saturated, and nothing looks grimy.
- **Maps:** each material gets base colour (sRGB), normal (OpenGL, +Y), and roughness. Add
  metalness only for metal. Ambient occlusion can be baked into the base colour at about 20%.
- **Texel density:** 512 px per metre for things you see up close (counters, shelves, machines),
  256 px per metre for walls, floors and roofs. One game unit is about 0.35 m (the hero is
  3.1 units tall).
- **Sizes:** use powers of two. 1024² is the default, 2048² only for large tiling surfaces, and
  512² for small props.
- **Format:** author as PNG and ship as KTX2 (Basis UASTC for normals, ETC1S for colour) to keep
  phones and tablets fast. Keep the total for the shop under about 40 MB of GPU memory.
- **Tiling:** floors, walls and roofs must tile seamlessly. Props use a unique UV layout.
- **Palette:** stay on the shop palette: blush `#f7d9c0`, rose `#e7a1b2`, frosting pink `#f49ab2`,
  candy red `#e8506f`, mint `#bfe6d9`, bakery teal `#6bbcc6` / `#2f8794`, gold `#e2b65e`, wood
  `#9a6a4c`.

## Building shell (outside)

| Object | Where in code | Ideal texture | Notes |
|---|---|---|---|
| Outer walls | `candy.wall(...)` in `main.js` | Smooth painted stucco in blush `#f7d9c0`, with a very fine trowel normal (strength 0.15) and roughness about 0.85 | 2048² tiling, 4 m repeat. No visible pattern from far away. |
| Pastel plinth tiles (front base) | facade dressing in `main.js` | Glazed ceramic tile with a slight bevel normal and roughness 0.3 | Five colour variants or one atlas. |
| Pilasters, cornices, belt course, sills | `candyshop.js` (`roll`, `cube` in white/pink) | Painted wood or plaster in satin finish (roughness 0.45) with a subtle brush-stroke normal | Trim sheet: one 1024×256 strip shared by every moulding. |
| Corner columns (back) | `dressCandyShop` | Same stucco as the walls, plus the trim sheet on the pink rings | |
| Parapet sign "MY CANDY SHOP" | `label(...)` in `main.js` | Hand-painted sign: cream panel, raised gold-leaf letters (emissive off, metalness 0.6 on the letters) | 2048×256 unique. |
| Frosting drips along the roofline | `ball(...)` in `main.js` / `decor.js` | Glossy icing: roughness 0.25, soft subsurface tint (pink to warmer pink in the base colour), tiny sugar-crystal normal | 512² tiling. |
| Ice-cream-cone turrets | `main.js` | Cone: waffle-cone grid normal with golden-brown base colour. Scoop: strawberry ice cream with a lumpy normal. Body: stucco. | Waffle cone 1024² is worth it, as it reads from the street. |
| Flat roof deck | `cube(R, ...)` in `main.js` | Pink rubber-membrane or sugar-glass tiles, roughness 0.6, with grout lines in the normal | 2048² tiling, 2 m repeat. |
| Frosted dome | `domeGeo` over the shop | Same glossy icing as the drips, with scattered sprinkles baked into the base colour as a cheap alternative to the instanced sprinkles | 2048² spherical-mapped. |
| Chimney | `main.js` | Red-pink brick with cream mortar (normal depth for the mortar), terracotta pots | Replace `brickMaterial` with a real brick set. 1024² tiling. |
| Candy-cane railing, door columns, counter posts | `caneMat` in `candyshop.js` | Diagonal red/white stripe with a glossy hard-candy finish (roughness 0.15, clearcoat if using `MeshPhysicalMaterial`) | 256×512, tiles along the post. |
| Giant cupcake | `cupcake()` in `candyshop.js` | Wrapper: pleated paper (normal from the pleats, matte). Frosting: glossy icing. Cherry: glossy red with a spec highlight. | 1024² unique atlas. |
| Side windows and shutters | `sideWindow()` in `candyshop.js` | Glass: slightly blue reflective (roughness 0.05, metalness 0.3) with a faint warm interior "fake room" in the emissive. Shutters: painted louvred wood. | One 1024² window atlas reused on every window. |
| Awnings | `awning(...)` in `kit.js` | Striped canvas with a woven-fabric normal, matte (roughness 0.9), slight sun fading at the edges | 1024² tiling. |
| Front doors | `Site.door(...)` in `kit.js` | Painted panelled wood (pink), brass knobs (metalness 1, roughness 0.3), glass inserts | 1024² atlas. |
| Door casing | `Site.door(...)` | Trim sheet (see pilasters) | |
| Window boxes and flowers | `decor.js` | Painted wood box; flower petals from a 512² petal atlas with alpha | |
| Swirl above the door / floor medallion | `swirlMat` in `candyshop.js` | Inlaid terrazzo or glazed tile in a pinwheel, with a gold metal ring at the edge | 2048² unique, the hero piece of the floor. |

## Shop floor (inside)

| Object | Where in code | Ideal texture | Notes |
|---|---|---|---|
| Floor tiles | `candy.floor(...)` in `main.js` | Glossy checkerboard ceramic (cream `#f7e7d6` / pink `#f1c9d1`), roughness 0.25, grout recessed in the normal, faint wear in high-traffic areas | 2048², 2 m repeat. |
| Floor border ribbon | `dressCandyShop` | Inlaid rose tile strip with a thin gold edge | Part of the floor atlas. |
| Wallpaper | `stripeMaterial` in `decor.js` | Printed paper: cream and pink stripes with a small embossed dot motif, a soft paper-grain normal, matte | 1024², 1.6 m repeat. |
| Wainscot, raised panels, chair rail, baseboards | `decor.js` / `candyshop.js` | Painted wood in rose and white satin with a light brush normal | Trim sheet. |
| Dentils and crown band | `candyshop.js` | Trim sheet (white plaster) | |
| Wall shelves (5) | `shelfUnit` + `dressShelf` | Warm walnut-ish wood, satin varnish (roughness 0.4), visible grain in the normal. Gold trim is brushed brass. | 1024² wood that tiles along the boards. |
| Candy jars | `jar()` in `decor.js` (`HI.jarGlass`) | Glass: clear, roughness 0.05, slight green edge tint. Candy fill: per-candy atlas (gumballs, jelly beans, taffy, mints) as a cylinder wrap. Gold lids: brushed metal. | One 1024² candy-fill atlas with 8 tiles; pick a tile per jar. |
| Penny-candy barrels | `candyBarrel()` in `decor.js` | Oak staves with dark iron hoops (metalness 0.8, roughness 0.5); candies on top in the candy atlas | 1024². |
| Display tables | `table` + `skirtTable` | Top: white marble with soft pink veining (roughness 0.2). Skirt: candy-stripe cotton with a fabric normal and a satin bow. | Marble 1024², fabric 512² tiling. |
| Checkout counter | `counter(...)` + raised panels | Body: painted wood. Top: white marble. Panel mouldings: gold leaf. | |
| Brass register | `decor.js` | Polished brass (metalness 1, roughness 0.25) with engraved scroll pattern in the normal, ivory keys | 1024² unique. |
| Glass candy case | `decor.js` | Glass as above, dark wood base | |
| Gumball machines | `decor.js` | Red enamel (roughness 0.3), glass globe, chrome coin plate; gumballs glossy in mixed colours | 512². |
| Lollipop stands | `main.js` | Painted wood or acrylic base, lollipops in glossy hard candy with swirl bands | Lollipop swirl 512² reused. |
| Pendant lights (shop) | `pendant()` | Frosted pink glass with emissive glow (0.5), brass fittings | 512². |
| Sconces | `sconce()` in `decor.js` | Brass and frosted glass | Reuse the pendant set. |
| Signs ("PENNY CANDY" etc.) | `board()` in `decor.js` | Hand-lettered painted wood with gold frames | One 2048² sign atlas. |
| Chalkboard menu | `decor.js` | Slate chalkboard with chalk smudges and dusty letters | 1024². |
| Window display stands | `decor.js` | Cream painted tiers, glossy candy | |
| Welcome mat | `doormat(...)` | Coir with woven texture and printed lettering | 512². |

## Bakery

| Object | Where in code | Ideal texture | Notes |
|---|---|---|---|
| Floor | `candy.floor(...)` | Mint and white hex or square tile, roughness 0.3, a few flour dust patches in the base colour | 2048², 1.5 m repeat. |
| Walls | blue liners in `main.js` | Teal enamel-painted plaster, roughness 0.5 | 1024² tiling. |
| Backsplash | `splash()` in `candyshop.js` | White subway tile with glossy glaze (roughness 0.1) and recessed grout | 1024², tiles every 2 units. |
| Counters and island | `counter(...)` + `cabinetFront` | Body: teal-painted cabinets with white raised panels and brass knobs. Top: brushed stainless steel (metalness 1, roughness 0.35, fine directional scratches in the normal). | Steel 1024² tiling. |
| Wall storage shelves | `shelfUnit` + `dressShelf` (teal and steel) | Teal powder-coat frame, stainless boards | |
| Canisters | `tin()` in `decor.js` (`HI.tin`) | Enamel tins in pastel colours with a printed label band ("FLOUR", "SUGAR") and a steel lid | 512² label atlas. |
| Pegboard and utensils | `decor.js` | Pegboard: cream hardboard with hole pattern in alpha and normal. Utensils: stainless. | 512². |
| Copper pots and rail | `candyshop.js` | Hammered copper (metalness 1, roughness 0.35, hammer-dent normal), brass rail | 1024². |
| Oven tower | `decor.js` | Brushed stainless, black enamel door frames, glowing amber window (emissive) | 1024² unique. |
| Range hood | `candyshop.js` | Brushed stainless with a copper trim strip | Same steel set. |
| Sink | `decor.js` | Stainless basin with a darker drain, chrome tap | |
| Stand mixer | `standMixer()` | Glossy pink enamel (roughness 0.2), stainless bowl | 512². |
| Layer cake | `layerCake()` | Sponge layers, buttercream with piping, cherries; white porcelain cake stand | 512² unique. |
| Bowls, rolling pin, flour sacks | `decor.js` | Ceramic bowls (glossy), maple rolling pin, burlap sacks with stencilled "FLOUR" | Burlap 512² tiling. |
| Mid-bake island | `bakingInProgress()` in `decor.js` | Floured wooden board, dough with a soft bumpy normal, cookies with a baked-edge gradient, cracked eggshells | 1024² atlas. |
| Machines (chocolate, lollipop, gummy) | `main.js` | Each machine its own 2048² atlas: enamel body, chrome trim, glass windows, printed name panel | The machines are the stars, so they deserve the most pixels. |
| Bakery shelves' stored items | `pantryModel()` in `main.js` | Reuse the ingredient atlases from Sugar & Spice (chocolate slabs, sugar sacks, gelatin boxes, colour bottles) | |
| Pendant lights (bakery) | `pendant(..., { shade })` | Teal enamel shade outside, white inside, warm bulb | 512². |
| Clock | `decor.js` | Enamel face with painted numerals, pink rim | 512². |

## Hooking up real textures later

1. Put files under `public/textures/<object>/` (for example `public/textures/marble/basecolor.ktx2`).
2. Load them once with `KTX2Loader` and keep the materials in one shared `TEX` object, the same way
   `K` in `src/candyshop.js` holds the colours today.
3. Swap a colour material for a textured one where the object is built (the "Where in code" column).
   Most objects already have UVs because they're standard three.js primitives or lathes.
4. Set `texture.colorSpace = THREE.SRGBColorSpace` on base colour maps only, and
   `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` on floors and walls.
