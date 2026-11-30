# My Candy Shop

Walk down Sugarbell Lane to **My Candy Shop**, the big pink shop at the end of the road. Buy ingredients across the lane at **Sugar & Spice**, turn them into chocolate bars in your bakery, put them on display, and watch customers come in to buy them.

## Play

Open the [published game](https://robleuscaesar.github.io/my-candy-shop/) in a desktop browser.

- **WASD** or **arrow keys** to walk
- **E** to use whatever is in front of you (shelves, the machine, the display)
- **Drag the mouse** to look around, **scroll** to zoom
- Doors open as you walk up. Step inside and the roof and front wall lift away so you can see the room
- **G** shows the collision boxes, drawn at the hero's height
- Your progress saves automatically in the browser. **New game** (bottom right) starts over

## The core loop

1. **Buy ingredients.** In Sugar & Spice, chocolate costs $2 and sugar costs $1. Each shelf holds 7 and restocks one every 30 seconds. You start with $10 and can carry 12 items.
2. **Make candy.** The Chocolate Bar Maker at the back of the bakery turns 1 chocolate + 1 sugar into a chocolate bar in 8 seconds. Press E to start it, then E again to collect the bar.
3. **Display it.** The display stand just inside the shop's front door holds 4 bars.
4. **Sell it.** One to two minutes after a bar goes on display, a customer walks up the lane, picks it up, pays $8 at the checkout and leaves. The money goes into your bank account.
5. Spend the earnings on more ingredients and keep the shop stocked.

The checklist in the top left walks new players through this the first time.

## The town

| Place | What's there |
| --- | --- |
| My Candy Shop | Shop floor with wall shelves, the candy display, three spare display tables and the checkout. An archway leads to the bakery |
| Bakery | The Chocolate Bar Maker in bay 1, two bays marked for future machines, steel counters and shelving |
| Sugar & Spice | Chocolate and sugar shelves, an island and a checkout |
| Sugarbell Park | Fountain, flower beds and benches facing the street |
| Flowers, Post Office, Books | Storefronts facing the lane (exteriors only for now) |

## Building on it

| File | What it holds |
| --- | --- |
| `src/economy.js` | All the rules: prices, recipes, timings, shelf sizes, inventory limit, and save/load. No 3D code, so you can tune numbers here safely |
| `src/hud.js` | Bank account, inventory bar, goal checklist, messages and sounds |
| `src/main.js` | The 3D town, the machine, the display, customers and controls |

- **Add a candy:** put the item in `ITEMS` and its recipe in `RECIPES` (in `economy.js`), then build its machine like the Chocolate Bar Maker in `main.js`.
- `SCALE` in `main.js` holds the size rules. The hero is 3.1 units tall, doors are 4 × 4.8, counters are 1.25 high and aisles are at least 3.5 wide.
- `SPOTS` lists key world positions, such as the machine bays, checkouts and the customer spawn point.
- Anything you can press E on is an entry in `interactables`, with a prompt and an action.
- In `npm run dev`, `window.game` has testing helpers:
  - `teleport(x, z)` moves the hero
  - `step(seconds)` fast-forwards the game
  - `speed(n)` runs time n times faster
  - `interact()` presses E
  - `resetGame()` starts a new game
  - `state` is the live game state

## Run locally

```sh
npm install
npm run dev
```

Create the production build with `npm run build`. GitHub Actions deploys `dist/` to GitHub Pages whenever `main` changes.

The town, buildings, props and characters are all original procedural Three.js geometry. Sounds are synthesized in the browser. No downloaded assets are needed.
