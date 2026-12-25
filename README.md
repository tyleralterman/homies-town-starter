# ✴ Homies Town

**A little 3D town where your friends live.** Everyone gets an avatar and a house. You can wander around, say hi, leave gifts, read the town gossip and find out what you have in common.

![A painted 3D town by the water, with a stage, a river, a Ferris wheel and a main street](docs/town.jpg)

This is the code, for anyone to copy and make their own. **Everyone you see here is made up.**

## 🏡 Make your own town

**You don't need to code.** Paste this into a coding agent that can run commands on your computer, such as Claude Code, Codex or Cursor:

```text
Make me my own town from https://github.com/tyleralterman/homies-town-starter

Clone it, read AGENTS.md, and follow the section "Helping someone make their own town".
Ask me what to call the town, what my first name is, and which friends to add.
Get it running on my computer with my friends in it, and show me.
Ask me before anything costs money or goes online.
```

It will ask you a few questions, then open your town. When you like it, ask it to **put the town online and give you the invite link**.

| | Time | Cost |
| --- | --- | --- |
| **Try it** on your computer | A few minutes | Free, plus your agent |
| **Put it online** so friends can join | About half an hour | About $4 a month for hosting, plus your agent |

**Prefer to do it yourself?** You need [Node 24 or newer](https://nodejs.org).

```sh
git clone https://github.com/tyleralterman/homies-town-starter my-town
cd my-town
npm run setup
npm start
```

Open the link it prints. That's a town with three example friends. **[Make your own town](Make%20your%20own%20town.md)** covers the rest: adding friends, going online and inviting people.

## 🔒 Your friends stay private

- Your friends list and photos stay in the `My town` folder. Git ignores it, so they can't end up in a public copy of the code.
- Once your town is online, the list, the photos and what people save are also on your hosting account.
- Only people with your join link can move in, and they sign in with a code sent to their email.
- Someone who isn't signed in sees none of your friends unless you turn that on.
- **Ask before adding someone.** Leave out anything they wouldn't want the group to read.

## 👀 A look around

| Say hi, or see what people are up to | Find out who to meet |
| --- | --- |
| ![Two avatars in a rowboat under a footbridge, and a third on the dock](docs/close-up.jpg) | ![A page of friends with things in common](docs/friends.jpg) |

It has seasons, weekly events on the green, and homes you can walk into and decorate. It dresses up for the holidays by itself:

![The same town at night with snow, lights, a menorah, a kinara and trees](docs/holiday.jpg)

To try a bigger town first, `npm run sample` opens one with 24 pretend residents. Run it in the main folder.

## 🧩 Where things are

| To change | Look in |
| --- | --- |
| Your town's name and friends | `My town` |
| The pages, buttons and profiles | `Shared Town/web` |
| The houses and avatars members make | `Shared Town/engine` |
| The 3D town | `Shared Town/original` |
| A place to visit | `Shared Town/places/index.mjs` |
| A seasonal look | `Shared Town/skins` and its README |
| Gifts and design choices | `Shared Town/workshop` |
| Who to meet, and what people get up to | `Shared Town/suggestions.mjs` and `behaviors.mjs` |
| What gets saved and who sees it | `Shared Town/town.mjs`, `households.mjs`, `look.mjs` and `server.mjs` |

[How the town works](How%20the%20town%20works.md) explains how it fits together. Ideas and fixes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[MIT](LICENSE). Use it, change it and share it, as long as you keep the license file. It comes as is: whoever runs a town looks after its people and their data.
