# Tests

Run from this folder. They need Google Chrome (set `CHROME` if it isn't at `/usr/bin/google-chrome`).

```bash
npm install
./serve.sh             # builds the app, serves it on port 3000 and starts a local message relay
node booth.mjs         # run this first: acct, pages and p2 reuse its pictures
node multi2.mjs        # four players
npx tsx --tsconfig ../tsconfig.json sim.ts   # game rules, no browser needed
```

`two` is a three-player Game Night, `leave` is the owner leaving, `lock` is locked doors, twists and rewards, `duo` is the Together Booth, `call` is voice and video, `tv` is the YouTube TV with a pretend player, and `acct` is the signed-in screens with a pretend account. `home`, `pages` and `p2` check the other pages. Screenshots go in `s/`, which git ignores.

`../tools/lettering.mjs` regenerates `lib/lettering.ts`. Run `npm install` in `tools` first.
