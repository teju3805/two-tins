# Two Tins

Different places. Same chaos. Games, photobooth and hangout rooms for people who are far apart.

    npm install
    npm run dev

- `lib/content.ts`: every question, word and dare. Edit freely.
- `lib/games.ts`: the list of games. `lib/engine.ts`: their rules, as one pure function.
- `lib/useRoom.ts` and `lib/net.ts`: live rooms. Messages are encrypted with a key made from the room code and sent over Supabase Realtime, with a public MQTT relay as backup.
- `lib/booth.ts`: photobooth rendering. `lib/store.ts`: pictures and progress kept on the device.
- `lib/sb.ts`: accounts, friends and shared albums. The key in there is the publishable one and is safe to ship; row level security in the database does the protecting.
- `lib/stage.ts` and `lib/tin3d.ts`: the 3D home page.

One person's device runs the rules of a room. If they leave, the next person takes over within a few seconds, and anyone who has been in a room can reopen it (`lib/useRoom.ts`).

`components/vendor` holds pieces from React Bits (MIT + Commons Clause) and Magic UI (MIT), with their licences.

## Look and feel

Colours are the Cotton Candy Arcade palette in `app/globals.css`. All props and stickers are original SVG drawings in `lib/props.ts`; game drawings are in `components/GameArt.tsx`; the "photographs" on the marketing parts are drawn tins in `components/Shot.tsx`, never real people. Floating things, cursor effects, page transitions and confetti live in `components/Fun.tsx` and switch off for people who ask for reduced motion.

The picture editor is `components/Studio.tsx`. `lib/booth.ts` draws the photo part (filters, frames, papers, layouts) and `finish()` adds the stickers and words when exporting.

## Accounts and database

`supabase/migrations` has every schema change. Friends, presence, blocks, reports, feedback, albums and time capsules all sit behind row level security. Reports and feedback can only be read in the Supabase dashboard.
