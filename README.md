# Reindeer Derby

A family Christmas racing game. The TV is the track and every phone is a controller.

- `/tv` is the host screen. Open it on the laptop plugged into the TV. It shows a QR code and room code.
- `/play/CODE` is the phone controller. Scanning the QR code opens it.
- `/` is a landing page where a phone can type the room code.

## How it works

The TV runs the whole race. Phones send taps to it over Supabase Realtime broadcast, and the TV sends the race state back about five times a second. There are no database tables, so there is no SQL to run.

## Setup

1. Copy `.env.local.example` to `.env.local` and fill in the URL and anon key of any Supabase project.
2. `npm install`
3. `npm run dev`, then open `http://localhost:3000/tv`.

Phones cannot reach `localhost`, so test with real phones after deploying, or open `/play/CODE` in a second browser tab.

## Rules

- Alternate the LEFT and RIGHT hoof to run. The wrong hoof makes you stumble for half a second.
- Snowdrift: swipe up four times to dig out.
- Ice patch: stop tapping for two seconds, or you spin out.
- The racer in last place gets a carrot boost. One racer who is not leading draws the Grinch card, which freezes the leader.
- Heats hold up to five racers and the top two advance until there is a final.
- Spectators pick a winner before each heat. A correct pick is worth 3 candy canes. First place earns 5 and second earns 2.

## Tuning

The numbers are at the top of `lib/game.ts`: race length, stride size, kid speed bonus, heat size and digs needed.
