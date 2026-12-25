# How the town works

The one guide to Homies Town, for people and AI tools. If another note disagrees, this one wins. When you change how something works, change this file in the same sitting.

## 🌱 The short version

A town is one small web server with one saved file. Members get an avatar, a house, a profile and an inbox, all on one shared 3D map.

## 🧩 The pieces

| Piece | Where | What it does |
| --- | --- | --- |
| Pages | `Shared Town/web` | Sign-in, profiles, Homies, Inbox, editors |
| 3D town | `Shared Town/original` | The original town's finished engine, fitted for the web |
| Avatars and houses members make | `Shared Town/engine` | Drawn by their own code inside that engine |
| Places | `Shared Town/places` | Spots to visit, on plots 30 to 39. Clubhouses have ten plots of their own |
| Land that grows | `Shared Town/original/own-land.js`, `Shared Town/engine/wards.js` | New land opens south of the old valley when homes run out. See **Where people live** |
| Seasonal looks | `Shared Town/skins` | One file each. They switch on by date |
| What people get up to | `Shared Town/behaviors.mjs` | Activities worked out from what a profile shows |
| Weekly events | `Shared Town/events.mjs`, `original/own-events.js` | Dance party, talent show and salon on the Green |
| Get the tea | `Shared Town/tea.mjs`, `original/own-tea.js`, `places/own-songs.mjs` | Who sits at the Gossip Girls' table, what counts as gossip, and the songs |
| What people do together | `Shared Town/original/own-kin.js` | Shared-interest activities: two or three people with a real interest in common get a thing to do about it. Add one as a row in `kinBook`. |
| Inside people's homes | `Shared Town/interiors.mjs`, `Shared Town/original/homes-inside.js`, `Shared Town/original/homes-things.js` | Every home is furnished from public interests and work, never private subjects; children get a neutral one. Members can look inside, and owners can decorate their own by dragging things off a shelf. No AI. An arranged home is saved as `room.things`, at most 40 rows of whole numbers checked by `cleanRoom`; homes saved earlier as `room.pieces` still open. To add a piece: name it in `roomExtras` and put it on a tab in `roomShelf` in the first file, then draw it in the third. Never rename or remove an id, or it vanishes from people's homes |
| Who to meet | `Shared Town/suggestions.mjs` | Suggestions with a true reason. No AI, no private notes |
| What two people share | `Shared Town/common-ground.mjs` | The subjects the town knows and which words mean which, for “You both like” and Who to meet. Add a word to a row to teach it. Health, dating and family never count. Belief, politics and money count only when both people joined and wrote it themselves. Sent only to finished members |
| Look around | `Shared Town/look.mjs` | The short list a visitor may see before signing in |
| Design tools | `Shared Town/workshop`, `designer.mjs` | Turn a description into checked choices, colours and shapes |
| Rules and saving | `Shared Town/town.mjs`, `households.mjs` | What a member may change, and who sees what |
| Server | `Shared Town/server.mjs` | Sessions, limits, sending pages |
| Email sign-in | `Group pilot.mjs` | Group link, email codes, the host page |
| Phone sign-in and texts | `Phone sign-in.mjs`, `Shared Town/texts.mjs` | Need a Twilio account. Without one, nothing about phones shows |
| Friends who haven't joined | `Group scenery.mjs`, `Friendly facts.mjs` | Shows their avatar, home and approved facts |
| Claims | `Claim desk.mjs` | Fixes a character claimed by the wrong person |
| Saves | `Town archive.mjs` | The database, with rolling backups |
| Your own town | `My town.mjs`, `Open my town.mjs`, `My town` | In the GitHub copy only. Runs a town from someone's own friends list |

### Where people live

There are 480 homes: 172 in the old valley, then 308 on new land to the south. The new land opens in four parts, called wards, as people need it. Everyone sees the same land, and it never shrinks.

- **Friends who haven't joined** keep the home they are drawn in. The save pins it under `homes`, so nobody else can take it.
- **A new person** gets the first home nobody lives in or is waited for in. Past the old valley, that is new land. A sign-in nobody finished is marked `unsettled` and holds no home, so it can't grow the town.
- **`plot` and `land`.** `plot` is always a number below 218, the ones older versions know. `land` is the real home when it differs. Ask `homeOf(member)` in `town.mjs`, never `member.plot`.
- **How far the land reaches** is `reach` in the save, the highest plot ever used. The page gets it as `land`. It says nothing about who is waiting.
- **New land is painted ahead of time.** `Shared Town/land/rules.js` decides lanes, plots, woods and the river. The paintings are `terrain/bg0-1.webp` to `depth-4.png`. A test locks `engine/wards.js`, because people live on those plots.
- **To add a fifth ward,** add it at the end. Never run the rules again for the first four.

**Get the tea** flies to the Gossip Girls' table and opens the gossip beside it. It holds only gossip: people falling in love, pranks, new buildings, new songs, and members redesigning their avatar or their home, inside or out. Arrivals, dreams, news and everyday activities stay out. Children, and members who opted out, are never in the romance stories.

- **Who sees what.** Redesigns, songs and members' own buildings show only to signed-in people. Someone looking around sees only the make-believe stories that happen while they watch.
- **Redesigns.** `town.mjs` notes when a member saves a new look (`avatarAt`), a new house (`homeAt`) or new rooms (`roomAt`). A first design isn't a redesign.
- **Songs.** None come with this copy. `places/own-songs.mjs` is an empty list, and the town runs fine without any.

When someone opens the town, the table also has **catch-up stories** from the days before: love and pranks only. The page works them out from the date and the people in town, so nothing goes to or from the server. They follow the same rules: members only, never children, and nobody who opted out in a love story.

## 🔒 Privacy rules

**Who sees what**

| Visitor | Sees |
| --- | --- |
| Not signed in | The sign-in page. "Look around" adds names, checked photos, avatars, houses and the map |
| Signed in, not finished joining | Names, photos, avatars and home designs |
| Finished joining | Profiles, as each person chose to share them |

**The rules behind it**

- The server decides what each person sees. Hiding something in the page is not privacy.
- Who is asking comes from their sign-in, never from what the browser says.
- `look.mjs` and `snapshot()` in `town.mjs` name each field they send. A new field stays hidden until someone adds it on purpose.
- Members appear to visitors only after saying yes to "Who can see you?".
- Children's records can't be claimed, show only the basics and never appear to visitors, in suggestions or in romance. Photos wait until someone has checked them for children.
- Never shown: health, drugs, family, dating, money, closeness, street addresses, private notes, unflattering words.
- Phone numbers are never shown to anyone. Friends reach each other with **Say wassup**, messages, presents and pranks, and nobody has to say yes first.
- Until someone answers, a friend can send one wassup, three messages and three pranks. The rules are in `town.mjs` (`reach`). Someone who was once told no can't reach that person until they write first.
- One person can reach 40 different people a day who haven't written back (`newPeople`), and introduce the same friend three times a day (`introsEach`). Each friend gets at most three alerts a day from someone they haven't answered: one for a wassup, one for everything else, one for introductions.
- **Block** is on every member's profile. It stops wassups, messages, presents, pranks, notes and introductions both ways. Only the person who blocked can see it. Nothing saved is deleted, so unblocking brings the messages back.
- Homes and housemates come only from what members enter themselves.
- Descriptions typed into the design tools go to Anthropic. Names, emails and profiles don't.
- Real facts or photos of someone who hasn't joined need the owner's approval first.

## 🛠️ Change something

1. Read the files you'll touch. Check that nobody else is editing them.
2. Keep old saves opening. Add optional fields, and never rename or remove saved ones.
3. Check every saved value on the server. Never run anything a member typed.
4. Test with made-up people, from `Shared Town`:

   ```sh
   npm test
   npm run test:e2e
   ```

5. Run the tests beside that folder that match your change, still from `Shared Town`:

   | Changed | Run |
   | --- | --- |
   | Email sign-in | `node '../Group pilot test.mjs'` and `node '../Sign in again test.mjs'` |
   | Who sees what | `node '../Look around test.mjs'` and `node '../Private until sign in test.mjs'` |
   | Claiming | `node '../Claim test.mjs'` and `node '../Claim race test.mjs'` |
   | Saving | `node '../Town archive test.mjs'` and `node '../Stay signed in test.mjs'` |
   | Who to meet | `node '../Meet people test.mjs'` |
   | Homes, plots or land | `node '../Homes test.mjs'` |
   | Limits, sign-in or anything a stranger can send | `node '../Security test.mjs'` |

6. Look at it at phone and desktop width with a full town. In the main folder, `npm run sample` opens one with made-up people.

**To add a place:** add an entry with a new id on an unused plot from 30 to 39 in `places/index.mjs`. Star Hill is a good one to copy. Keep the space in front of the door clear.

**To add a seasonal look:** see `Shared Town/skins/README.md`.

