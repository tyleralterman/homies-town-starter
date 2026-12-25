# Claude designer

Claude draws custom houses, avatars and gifts. Then the model on the Mac if there is one, then the manual controls.

- **Key.** On the Mac, the host reads the login keychain item `Homies Town Claude` when it starts. Anywhere else, set `TOWN_CLAUDE_KEY` in the host's secret store. The key expires Dec 30, 2027.
- **Limit.** `TOWN_CLAUDE_DAILY` caps calls per UTC day, default 80. The count resets on restart. A design uses one call, or two if the first has a visible fault.
- **Privacy.** Only the description is sent to Anthropic.
- **Safety.** Claude returns named choices, colours and numbers. Nothing it writes is run. Every value is checked here and again on save.
- **Check a change.** `live.mjs` costs credits, about 8 cents a design. `render.mjs` draws the results and `liveboard.mjs` puts them beside their requests. `run.mjs` uses saved replies and is free.

## 3D gifts

A gift is data too: up to 18 joints that move and up to 72 solid pieces. `workshop/gift-model.mjs` holds the rules and checks it when it is made and again when it is saved. `web/gift3d.js` draws it. Gifts from before Dec 24, 2026 have no `model` and keep their emoji seal, which is also what shows if a phone has no 3D graphics.

- **Cost.** About 9 cents a gift (6 to 15), one call each, usually 30 to 60 seconds.
- **Limits.** `TOWN_CLAUDE_GIFTS` caps gifts per UTC day, default 25, counted inside the shared 80. Each member can make 8 and shelve 8 a day, once they have joined. The shelf keeps 150 in 3D; past that the oldest unused one drops off, and gifts friends were given stay theirs. The owner can take one off the shelf on the host page.
- **Tests.** `gift-replies.json` holds real saved answers, so `gift-model.test.mjs` and `gift-shop.mjs` are free.
