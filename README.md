
# My Candy Shop

Walk down Sugarbell Lane to **My Candy Shop**, the big pink shop at the end of the road. Its open shop floor leads through an archway into the bakery. Across the lane is **Sugar & Spice**, the ingredient store, and Sugarbell Park sits just past Maple Street.

This is the wireframe stage. The buildings, rooms and furniture are in place and sized for the characters. Shelves, counters and tables are intentionally empty, ready for the core game loop.

## Play

Open the [published game](https://robleuscaesar.github.io/my-candy-shop/) in a desktop browser.

- **WASD** or **arrow keys** to walk
- **Drag the mouse** to look around, **scroll** to zoom
- Walk up to a door and it opens. Step inside and the roof and front wall lift away so you can see the room
- **G** shows the collision boxes, drawn at the hero's height, for checking sizes

## The town

| Place | What's there |
| --- | --- |
| My Candy Shop | Shop floor with empty wall shelves, three display tables, a checkout and a marked **First Candy Display** spot. The archway leads to the bakery |
| Bakery | Empty steel counters, a central island, shelving and three marked **Machine Bays** |
| Sugar & Spice | Faces the lane. Empty shelving, an island, a checkout, and two shelves tagged **Ingredient A / B** |
| Sugarbell Park | Fountain, flower beds and benches facing the street (this was the old parking lot) |
| Flowers, Post Office, Books | Storefronts facing the lane (exteriors only for now) |

## Building on it

All the game code is in `src/main.js`.

- `SCALE` holds the size rules. The hero is 3.1 units tall, doors are 4 × 4.8, counters are 1.25 high and aisles are at least 3.5 wide. Size new props against these numbers.
- `SPOTS` lists the world positions the next sprint needs: machine bays, the first display, checkouts, ingredient shelves, the customer spawn point and the shop doors.
- Each building is a `Site` with its own local frame, where the front faces local +z. Walls, floors, doors and collisions are added in that frame, so a rotated building just works.
- In `npm run dev`, `window.game` exposes `teleport(x, z)`, `view([x,y,z],[x,y,z])` and the data above for quick checks.

## Run locally

```sh
npm install
npm run dev
```

Create the production build with `npm run build`. GitHub Actions deploys `dist/` to GitHub Pages whenever `main` changes.

The town, buildings, props and character are all original procedural Three.js geometry. No downloaded art assets are needed.
