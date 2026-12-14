const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

const pins = [
  { title: "Shop closed Thursday", note: "Acrylic cutter is down. Use the other bench." },
  { title: "Screening booth", note: "Jordan has the cash box. Return it after the show." }
];

const prefs = {
  club: "Pins",
  theme: "paper"
};

function isObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

//The merge function was removed to prevent arbitrary preference keys

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function page(error, flash) {
  const list = pins
    .map(
      (pin) => `<article class="pin"><h2>${escapeHtml(pin.title)}</h2><p>${escapeHtml(pin.note)}</p></article>`
    )
    .join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pins</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="shell">
    <header class="top">
      <a class="brand" href="/"><span class="mark">Pn</span><span><strong>Pins</strong><em>The club board</em></span></a>
      <nav><a href="/desk">Desk</a></nav>
    </header>
    <main>
      <section class="hero">
        <h1>Pin a note. Keep it short.</h1>
        <p class="lede">Anyone can pin. Preferences are a JSON object, merged onto the board.</p>
      </section>
      <form method="post" action="/pins" class="stack">
        <label><span>Title</span><input name="title" required></label>
        <label><span>Note</span><textarea name="note" rows="3" required></textarea></label>
        <button type="submit">Pin</button>
      </form>
      <form method="post" action="/prefs" class="stack">
        <label><span>Preferences JSON</span><textarea name="prefs" rows="4" placeholder='{"theme":"ink"}'></textarea></label>
        <button type="submit">Save preferences</button>
      </form>
      ${error ? `<p class="flash">${escapeHtml(error)}</p>` : ""}
      ${flash ? `<p class="ok">${escapeHtml(flash)}</p>` : ""}
      <p class="meta">Theme: ${escapeHtml(prefs.theme)} · Club: ${escapeHtml(prefs.club)}</p>
      <h2 class="section">Board</h2>
      ${list}
    </main>
    <footer>Pins is unofficial. The desk is for the people who run it.</footer>
  </div>
</body>
</html>`;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/", (_req, res) => {
  res.type("html").send(page(null, null));
});

app.post("/pins", (req, res) => {
  const title = String(req.body.title || "").trim();
  const note = String(req.body.note || "").trim();
  if (!title || !note) {
    return res.status(400).type("html").send(page("Title and note are required.", null));
  }
  pins.unshift({ title, note });
  res.type("html").send(page(null, "Pinned."));
});

app.post("/prefs", (req, res) => {
  let incoming = req.body.prefs;
  if (typeof incoming === "string") {
    try {
      incoming = JSON.parse(incoming);
    } catch {
      return res.status(400).type("html").send(page("Preferences must be JSON.", null));
    }
  }
  if (!isObject(incoming)) {
    return res.status(400).type("html").send(page("Preferences must be an object.", null));
  }
  //This part now accepts only the theme and club preferences as data, not arbitrary object properties
  if (typeof incoming.theme === "string") prefs.theme = incoming.theme;
  if (typeof incoming.club === "string") prefs.club = incoming.club;
  res.type("html").send(page(null, "Preferences saved."));
});

app.get("/desk", (_req, res) => {
  if (prefs.isAdmin) {
    res.type("html").send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Desk</title><link rel="stylesheet" href="/styles.css"></head>
<body><div class="shell"><header class="top"><a class="brand" href="/"><span class="mark">Pn</span><span><strong>Pins</strong><em>Desk</em></span></a></header>
<main><h1>Desk</h1><p>Release code PINS-3390. Clear after the spring board reset.</p></main></div></body></html>`);
  } else {
    res.status(403).type("html").send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Desk</title><link rel="stylesheet" href="/styles.css"></head>
<body><div class="shell"><header class="top"><a class="brand" href="/"><span class="mark">Pn</span><span><strong>Pins</strong><em>Desk</em></span></a></header>
<main><h1>Desk is closed</h1><p>Only the people who run the board can open this.</p></main></div></body></html>`);
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => {
  console.log(`Pins listening on ${port}`);
});
