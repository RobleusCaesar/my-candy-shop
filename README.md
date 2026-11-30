# My Candy Shop

The first playable Sugarbell Lane demo: explore a cheerful little town, visit the pink-and-white candy shop on its grassy lot, browse the candy displays, and step into the baking room. Sugar & Spice Supply is ready to visit for the future ingredients shop.

## Play

Open the [published game](https://robleuscaesar.github.io/my-candy-shop/) in a desktop browser.

- **WASD** or **arrow keys** to walk
- **Drag the mouse** to look around
- **E** near the candy shop door to enter; press **E** inside to return outside
- **E** at the shop's **Baking Space** door to enter the bakery room and return
- **E** at Sugar & Spice Supply to see the pantry opening-soon message

## Run locally

```sh
npm install
npm run dev
```

Create the production build with `npm run build`. GitHub Actions deploys `dist/` to GitHub Pages whenever `main` changes.

The town, buildings, props, candy displays, and character are built from original procedural Three.js geometry. No downloaded art assets are required.

