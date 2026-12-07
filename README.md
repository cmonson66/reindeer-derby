# Save Christmas

A family Christmas adventure in seven challenges. The TV is the stage and every phone is a controller.

- `/tv` is the host screen. Open it on the laptop connected to the TV. It shows a QR code and room code.
- `/play/CODE` is the phone controller. Scanning the QR code opens it.
- `/` is a landing page where a phone can type the room code.

## The route

1. **Reindeer Derby** (North Pole Stables): alternate hoof taps, dig out of snowdrifts, stay off the ice.
2. **Present Catch** (Workshop Chute): drag your sack to catch presents and dodge coal.
3. **Chimney Drop** (Rooftop Run): time your drop from the flying sleigh. Narrow chimneys score more.
4. **Snowball Fight** (Frostbite Ridge): two teams, dodge and throw, three hits and you are a snowman.
5. **Wrap Race** (The Wrapping Room): memorize the order on the TV, then tap it on your phone.
6. **Carol Clash** (Carol Square): each phone becomes sleigh bells and plays Jingle Bells.
7. **Coal King Showdown** (Home): everyone works together to stop the Coal King before he reaches the tree.

Each challenge pays candy canes: 10, 7, 5, 4, then 3 for everyone else. The most candy canes wins.

## Hosting

Before each challenge the TV shows a how-to-play screen and every phone shows the same steps with an "I'm ready" button. The challenge starts when everyone is ready, or when the host starts it. The host clicks the button on the TV page (or presses Enter or Space) to move through the screens. The Announcer button (or the A key) reads the ticker out loud.

Each player gets their own color. Colors another player has taken are crossed out on the join screen.

## How it works

The TV page runs every game. Phones send inputs to it over Supabase Realtime broadcast, and the TV sends the game state back about five times a second. There are no database tables, so there is no SQL to run.

Keep the `/tv` tab in front on the laptop. Browsers pause it if it is hidden, and refreshing it resets the adventure.

## Setup

1. Copy `.env.local.example` to `.env.local` and fill in the URL and publishable key of a Supabase project.
2. `npm install`
3. `npm run dev`, then open `http://localhost:3000/tv`.

## Tuning

- The order of stops is in `lib/games/index.ts`. Remove a line to drop a challenge.
- Each challenge's numbers (length, speeds, hit points) are at the top of its file in `lib/games/`.
