# Make your own town

You'll try it on your own computer first, then put it online for your friends. Trying it is free. Putting it online costs about $4 a month.

**Using a coding agent?** Paste the prompt from the [README](README.md) and it does most of this for you. Type passwords yourself, never into the chat.

## 1. 🌱 Try it on your computer

1. Install [Node 24 or newer](https://nodejs.org).
2. Open a terminal and run these:

   ```sh
   git clone https://github.com/tyleralterman/homies-town-starter my-town
   cd my-town
   npm run setup
   npm start
   ```

3. Open the link it prints. Sign in with any made-up email, such as `wren@example.invalid`. The code appears in the terminal, because nothing is really sent.

To see it with two people, open the link again in a private window and sign in with a different made-up email.

Nothing you do here is kept. It's for looking.

## 2. ✏️ Make it yours

The first run makes two files in the `My town` folder. Edit them in any text editor, then run `npm start` again. If there's a mistake, it tells you what and where.

**`town.json`** is the town itself:

| Line | What it is |
| --- | --- |
| `name` | Shown everywhere, up to 40 letters, without apostrophes or quotes |
| `host` | Your first name. Profiles say "How Robin knows Juno" |
| `address` | Leave it empty for now |
| `weather` | `true` gives the town New York's real weather once it's online. `false` keeps it calm |
| `lookAround` | `false` keeps your friends hidden from people who haven't signed in. `true` shows them names, avatars and houses |

**`friends.json`** is who already has a house, up to 172 people. Others can join with your link, and the land grows to fit up to 480 homes. Only `name` is needed. Anything you leave out is chosen for you.

```json
[
 {
  "name": "Juno Example",
  "email": "juno@example.invalid",
  "interests": ["Ceramics", "Tea"],
  "work": ["Potter"],
  "offers": ["Pottery lessons"],
  "communities": ["Tuesday Supper Club"],
  "bio": "Throws a new mug every morning.",
  "know": "We met in a pottery class.",
  "photo": "juno.jpg",
  "look": {"hair": "curls", "skin": "#713c30", "shirt": "#267874", "glasses": true},
  "house": {"name": "The Kiln", "shape": "greenhouse", "walls": "#f3dfb4", "roof": "#20746a"}
 },
 {"name": "Little Fern Example", "child": true}
]
```

- **`email`** keeps that character for whoever signs in with it. Without one, anybody with your join link can pick the character.
- **`photo`** is a file in `My town/photos`. The town shrinks it and removes hidden details such as where it was taken.
- **`child`** means nobody can sign in as them, they're never in a love story, and people who haven't signed in never see them.
- **`noRomance`** set to `true` keeps an adult out of the town's make-believe love stories.
- **Hair:** curls, short, bob, crop, long, straight, ringlets, tight crop, bald, loose, long curls, short curls, neck curls.
- **House shapes:** cottage, shell, dome, tower, shop, mushroom, castle, greenhouse, pagoda, lighthouse.
- **Hats:** none, beret, beanie, cap, brim, petals, wrap, visor, crown, wizard, headphones.
- **Other choices:** `look` also takes `height` (standard, shorter or taller), `beard` (`true`), `hairColor` (like `"#5a3420"`) and `outfit` (0 to 29). `house` also takes `grounds`: none, roses, pines, lanterns or pond.

What you write about someone shows until they move in. After that they write their own profile, and yours goes away.

Add new friends at the **end** of the list so nobody's house moves. If you change someone's name later, add an `id` line with their old name in small letters, so they keep their character.

> **Be kind with this list.** Everyone who joins can read it. Ask people before you add them, and leave out health, money, dating, addresses and anything they'd wince at.

## 3. 📮 Set up the emails

Friends sign in with a code sent by email, so the town needs an account to send from. A new Gmail account just for the town works well.

1. Turn on [2-Step Verification](https://myaccount.google.com/security) for that account.
2. Make an [app password](https://myaccount.google.com/apppasswords). It's 16 letters, and it isn't your normal password.

App passwords don't work on most work or school accounts. If you use another email service, set `SMTP_URL` and `MAIL_FROM` in the next step instead of the two Gmail lines.

## 4. 🚀 Put it online

These steps use [Fly.io](https://fly.io), which charges about $4 a month for a town this size. [Check their prices](https://fly.io/docs/about/pricing/) first. You'll need an account with a payment card.

1. [Install the `fly` command](https://fly.io/docs/flyctl/install/), then run `fly auth login`.
2. Pick a name nobody else has. It becomes your address, so `pinecone-town` lives at `https://pinecone-town.fly.dev`. Use it in place of `pinecone-town` below.

   ```sh
   fly apps create pinecone-town
   ```

3. Give it the email account. Fly keeps these secret.

   ```sh
   fly secrets set -a pinecone-town GMAIL_USER="the Gmail address" GMAIL_APP_PASSWORD="the 16 letters"
   ```

4. Far from the eastern US? Change `primary_region` in `fly.toml` to a place near you before the first time. `fly platform regions` lists them.
5. Send it up. The first time takes a few minutes.

   ```sh
   fly deploy -a pinecone-town --ha=false
   ```

   **Always keep `--ha=false`.** It means one town. Two copies at once would each save half of what your friends do.

6. Get your join link. Run this, leave it running, and open <http://127.0.0.1:4290>:

   ```sh
   fly proxy 4290:4290 -a pinecone-town
   ```

7. Open the join link yourself first and move in.

### Hosting somewhere else

Any host that runs a `Dockerfile` works if it gives you:

- **https** at an address you put in `town.json`,
- **a disk** at `/data` that survives restarts,
- **exactly one copy** running.

If your host adds a header with each visitor's real network address, put that header's name in `VISITOR_ADDRESS_HEADER`. It helps the town slow down strangers who guess. Use only a header the host always sets itself.

## 5. 💌 Invite your friends

Paste the join link in your group chat. Something like:

> I made us a little town! Open this, put in your email, and pick your character. You might already have a house: *(your link)*

- **Friends on your list** find their character by typing their name, or get it right away if their email is on the list.
- **Anyone else** with the link can start fresh and gets a house of their own.
- **Anyone with the link can move in**, so keep it in your group and off public pages.
- People come back at the town's plain address, with a code sent to their email.

## 6. 🏡 Look after it

- **Change the friends list or the code:** edit it, then run the `fly deploy` line again. What people saved stays.
- **Someone took the wrong character:** open the host page from part 4 and press **Release**.
- **Backups:** the town keeps its last 12 saves on its disk, and Fly copies the disk every day and keeps each copy for 14 days. For your own copy, run `fly ssh sftp get /data/town.sqlite ~/pinecone-town-backup.sqlite -a pinecone-town`. It has your friends' emails and messages in it, so keep it private and out of this folder.
- **Your own web address:** run `fly certs add your-address.com -a pinecone-town`, follow what it says, put the address in `town.json` and deploy again.
- **AI drawing, optional:** members can describe a house or outfit and have Claude draw it. Set `TOWN_CLAUDE_KEY` to an [Anthropic key](https://platform.claude.com/) the same way as in step 3. It costs money each time, up to 80 drawings a day unless you change `TOWN_CLAUDE_DAILY`. Without it, people use the design buttons.
- **Get newer versions of this code:** run `git pull` in your folder, then deploy.

### If someone asks to leave

You're the one looking after your friends' details, so do this when they ask:

1. Take them out of `friends.json`, and delete their photo from `My town/photos`.
2. Add the email they sign in with to `town.json`, like `"removed": ["juno@example.invalid"]`. The host page shows everyone's email.
3. Run the `fly deploy` line again, then `fly logs -a pinecone-town`. It says how many people were taken out, and warns you if an email matches nobody.

That deletes their account, profile, home and conversations, and the town's older saves. Fly's own daily copies last up to 14 more days. Delete any copy you downloaded too. If they ever want to come back, take their email off that line first.

## 7. 🎨 Make it stranger

It's your copy, so change anything. Some first asks for your agent:

- **"Add a place to visit."** New spots go in `Shared Town/places/own.mjs`.
- **"Add a look for our anniversary."** See `Shared Town/skins/README.md`.
- **"Move the town to our city."** The clock, sunset, weather and weekly events follow New York. Search for `America/New_York` and `40.7128`, and see `Shared Town/sky.mjs`.
- **"Change the weekly events."** The dance party, talent show and salon are in `Shared Town/events.mjs`.
