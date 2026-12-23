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

The person who makes a room runs the game, so they need to keep it open.

`components/vendor` holds pieces from React Bits (MIT + Commons Clause) and Magic UI (MIT), with their licences.
