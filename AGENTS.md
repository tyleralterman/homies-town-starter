# For AI tools working on this repo

This is the public copy of Homies Town. Everyone in it is made up. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the rules and [How the town works](How%20the%20town%20works.md) for how it fits together.

## Helping someone make their own town

This is what most people want. Everything they need to change is in two files. Don't change code unless they ask.

### 1. Get it running

1. Check `node --version`. It must be 24 or newer. If it isn't, help them install it from nodejs.org.
2. Clone this repo into a new folder. A plain clone is best. **A fork of a public repo is public**, so use one only if they ask.
3. In the new folder, run `npm run setup`, then `npm start`.
4. `npm start` keeps running, so **run it in the background** and read what it prints. It builds for a few seconds, then prints a link with `#join/` in it. Port 4207 busy? Use `PORT=4300 npm start`.

The first run makes `My town/town.json` and `My town/friends.json` from the examples.

### 2. Make it theirs

Ask these together, in one message:

- What should the town be called?
- What's your first name?
- Who lives there, besides you? A name each is enough. Interests, work, a sentence about them, hair, clothes and house are optional.
- Is anyone a child?

Then:

1. Edit `My town/town.json` and `My town/friends.json`, and take out the example friends. Leave the two `.example.json` files alone. The person you're helping doesn't go on the list: they move in with the link like everyone else. Every field, with its choices, is in part 2 of [Make your own town](Make%20your%20own%20town.md). **Write only what they told you.** Don't invent facts about real people or look them up. Leave a field out and the town picks a look by itself.
2. Give every child `"child": true`.
3. Tell them once: ask friends before adding them, and leave out health, money, dating, addresses and unkind words. Everyone who joins can read the list.
4. Stop the old `npm start` and run it again. **The link changes each time**, so give them the newest one. A mistake in a file is explained in plain words.

### 3. Check it before you say it works

With a browser you can control, open the printed link, sign in as `wren@example.invalid`, and read the code from what `npm start` prints. Choose a friend or start fresh, finish the profile, and see the map draw. Then do the same in a second, separate browser session as `sol@example.invalid`, and check that the two people can see each other. No browser? Run `node "My town test.mjs"`, and ask the person to look.

Give them the link, and leave `npm start` running while they look. It works only on their computer, and **this practice town forgets everything when it stops**.

### 4. Put it online, when they ask

1. Tell them what it costs first (about $4 a month at Fly.io, on their card) and wait for a yes.
2. Follow parts 3 and 4 of [Make your own town](Make%20your%20own%20town.md).
3. **They do these themselves:** make the accounts, add the card, sign in with `fly auth login`, and type the email app password. Give them the `fly secrets set` line to finish and run in their own terminal. Never ask for a password in the chat or write one in a file.
4. **You can do these:** `fly apps create`, `fly deploy --ha=false`, and `fly proxy` to open the host page. Never run two copies of a town.
5. Open the address and check that the sign-in page shows their town's name. `fly logs` should say the town is open and email is connected.

### 5. Invite their friends

The invite link is on the host page, at the end of part 4. Have them join first, then send the link to their group. **Anyone with the link can move in**, so it belongs in a group chat, never on a public page. Offer to write the message.

If a friend later asks to leave, follow "If someone asks to leave" in the same guide. Releasing a character doesn't delete the person.

### Always

- Never commit anything from `My town` except the two example files, and never weaken `.gitignore`.
- In their own copy they may change anything, including `Shared Town/original/engine.js`. Ideas are at the end of [Make your own town](Make%20your%20own%20town.md).

## Changing the code

- Never add a real person's name, photo, contact details or story, or any key, invite link or save. If you were given one, leave it out and say so.
- `Email invitations.mjs` and `Friendly facts.mjs` are stand-ins for private files. Keep the shape of their records.
- Decide who is speaking from the server's session, never from what the browser sends. Check visibility and every saved value on the server.
- Never run code that a member typed. Designs are choices, colours and numbers, checked on save.
- Saved data only grows: add optional fields and keep old saves opening. Never renumber plots or change existing ids.
- For a change you want to send back here, don't edit `Shared Town/original/engine.js`. It is made from a private file, and edits would be lost. Changes to `original/adapter.js` and most of `engine/` reach the main map only when the owner rebuilds it.
- `Shared Town/build.mjs` joins the engine files in a fixed order into one script, so they share names.
- Respect reduced motion, keyboard use and phone width.
- Finish with `npm test`, then `npm run sample` at a wide and a phone width. Add a test for what you changed.
- Merging here doesn't change anyone's town. Whoever runs one deploys it themselves.
