# Suggesting a change to Homies Town

Making your own town? You don't need any of this. See [Make your own town](Make%20your%20own%20town.md).

## The short version

1. Make a branch, or a fork if you can't push here.
2. Change one thing.
3. Run `npm test`, then `npm run sample` and try it on a wide window and a phone-sized one.
4. Open a pull request with a screenshot and a sentence on why.

If you use an AI tool, point it at [AGENTS.md](AGENTS.md) first.

## Three rules

- **No real people.** No names, photos, emails, phone numbers or stories about anyone, in code, tests, screenshots or comments. Use the made-up residents. For emails, use `@example.invalid`.
- **No secrets.** No keys, passwords, invite links or saved towns.
- **The server decides.** Anything about who can see what is checked in the server code, never only in the page.

## A good first change

Add a place. Open `Shared Town/places/index.mjs`, copy Star Hill, and give yours a new id and an unused plot from 30 to 39. Don't renumber the others.

## One thing you can't rebuild here

`Shared Town/original/engine.js` is made on the owner's computer from a private file, so please don't edit it. Changes to `original/adapter.js`, and to the light, street and map code in `engine/`, show on the main map only after the owner rebuilds it. Say so in your pull request and it will be tried for you. Pages, places, seasonal looks, houses and avatars all work here straight away.

## Tests

- `npm test` takes a few seconds.
- `npm run test:browser` opens Chrome and takes several minutes. Run it if you changed pages, sign-in or the map.

## How it reaches the live town

Merging here **doesn't** change the owner's own town. The owner:

1. reads the change and tries it with made-up people,
2. brings it into the private copy, which may have newer work,
3. tests again and deploys,
4. refreshes this repo from the private copy.

So a suggestion can go live a little after it's accepted, and small wording may differ. `Email invitations.mjs` and `Friendly facts.mjs` are stand-ins for private files, so changes to those two stay here.
