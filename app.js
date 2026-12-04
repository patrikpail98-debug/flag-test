const UI = {
  sk: {
    title: "Vlajky sveta",
    subtitle: "Uhádni krajinu podľa vlajky a napíš jej názov po slovensky.",
    region: "Oblasť",
    count: "Počet vlajok",
    allFlags: "Všetky",
    regions: {
      all: "Celý svet", europe: "Európa", asia: "Ázia", africa: "Afrika",
      americas: "Amerika", north: "– Severná Amerika", central: "– Stredná Amerika a Karibik", south: "– Južná Amerika",
      oceania: "Oceánia",
    },
    start: "Začať hru",
    placeholder: "Napíš názov krajiny…",
    check: "Skontrolovať",
    skip: "Preskočiť",
    quit: "Ukončiť hru",
    next: "Ďalšia vlajka (Enter)",
    practice: (n) => `Precvičiť chybné vlajky (${n})`,
    practiceHint: "Vlajka zmizne zo zoznamu, keď ju uhádneš správne.",
    clearPractice: "Vymazať zoznam chýb",
    retry: (n) => `Zopakovať chyby z tejto hry (${n})`,
    saveCat: "Uložiť chyby ako vlastnú kategóriu",
    catName: "Názov kategórie",
    catDefault: (d) => `Chyby ${d}`,
    saved: (n) => `Uložené ako „${n}“. Nájdeš ju v menu.`,
    myCats: "Moje kategórie",
    play: "Hrať",
    del: "Vymazať",
    confirmDel: (n) => `Naozaj vymazať kategóriu „${n}“?`,
    flagsN: (n) => `${n} ${n === 1 ? "vlajka" : n < 5 ? "vlajky" : "vlajok"}`,
    correct: "Správne! ✔",
    almost: "Takmer správne, uznávam. Píše sa:",
    wrong: "Nesprávne. Správne je:",
    skipped: "Preskočené. Bola to krajina:",
    progress: (i, n) => `Vlajka ${i} / ${n}`,
    score: (s) => `Skóre: ${s}`,
    finished: "Koniec hry!",
    result: (s, n) => `Uhádol si ${s} z ${n} vlajok (${n ? Math.round((s / n) * 100) : 0} %).`,
    mistakes: "Čo si nevedel:",
    noMistakes: "Žiadne chyby, výborne! 🎉",
    yourAnswer: "tvoja odpoveď",
    again: "Hrať znova",
    menu: "Menu",
    flagAlt: "Vlajka neznámej krajiny",
  },
  en: {
    title: "World Flags",
    subtitle: "Guess the country from its flag and type its name in English.",
    region: "Region",
    count: "Number of flags",
    allFlags: "All",
    regions: {
      all: "Whole world", europe: "Europe", asia: "Asia", africa: "Africa",
      americas: "Americas", north: "– North America", central: "– Central America & Caribbean", south: "– South America",
      oceania: "Oceania",
    },
    start: "Start game",
    placeholder: "Type the country name…",
    check: "Check",
    skip: "Skip",
    quit: "Quit game",
    next: "Next flag (Enter)",
    practice: (n) => `Practice missed flags (${n})`,
    practiceHint: "A flag leaves the list once you get it right.",
    clearPractice: "Clear missed list",
    retry: (n) => `Retry this game's mistakes (${n})`,
    saveCat: "Save mistakes as my own category",
    catName: "Category name",
    catDefault: (d) => `Mistakes ${d}`,
    saved: (n) => `Saved as "${n}". You'll find it in the menu.`,
    myCats: "My categories",
    play: "Play",
    del: "Delete",
    confirmDel: (n) => `Really delete the category "${n}"?`,
    flagsN: (n) => `${n} ${n === 1 ? "flag" : "flags"}`,
    correct: "Correct! ✔",
    almost: "Close enough, accepted. It's spelled:",
    wrong: "Wrong. The answer is:",
    skipped: "Skipped. It was:",
    progress: (i, n) => `Flag ${i} / ${n}`,
    score: (s) => `Score: ${s}`,
    finished: "Game over!",
    result: (s, n) => `You got ${s} of ${n} flags right (${n ? Math.round((s / n) * 100) : 0} %).`,
    mistakes: "What you missed:",
    noMistakes: "No mistakes, well done! 🎉",
    yourAnswer: "your answer",
    again: "Play again",
    menu: "Menu",
    flagAlt: "Flag of an unknown country",
  },
};

const $ = (id) => document.getElementById(id);
const COUNT_OPTIONS = [10, 20, 50, 0]; // 0 = všetky

let lang = localStorage.getItem("flag-lang") || "sk";
let game = null;
let locked = false;
let advanceTimer = null;

// Rozdelenie Ameriky na časti
const AMERICAS_SUB = {
  north: ["ca", "us", "mx"],
  central: ["bz", "cr", "sv", "gt", "hn", "ni", "pa", // Stredná Amerika
            "ag", "bs", "bb", "cu", "dm", "do", "gd", "ht", "jm", "kn", "lc", "vc", "tt"], // Karibik
  south: ["ar", "bo", "br", "cl", "co", "ec", "gy", "py", "pe", "sr", "uy", "ve"],
};

const countries = COUNTRIES.map(([code, region, en, sk]) => ({
  code,
  region,
  sub: Object.keys(AMERICAS_SUB).find((k) => AMERICAS_SUB[k].includes(code)) || null,
  names: { en: en.split("|"), sk: sk.split("|") },
}));

function inRegion(c, key) {
  return key === "all" || c.region === key || c.sub === key;
}

// --- Vlastné kategórie (uložené chyby z hier) ---
function loadCategories() {
  try {
    return JSON.parse(localStorage.getItem("flag-categories") || "[]");
  } catch {
    return [];
  }
}
let categories = loadCategories();
function saveCategories() {
  localStorage.setItem("flag-categories", JSON.stringify(categories));
}

// --- Uložené chybné vlajky (zostanú aj po zatvorení stránky) ---
function loadMistakes() {
  try {
    const codes = JSON.parse(localStorage.getItem("flag-mistakes") || "[]");
    return new Set(codes.filter((c) => countries.some((x) => x.code === c)));
  } catch {
    return new Set();
  }
}
const savedMistakes = loadMistakes();
function saveMistakes() {
  localStorage.setItem("flag-mistakes", JSON.stringify([...savedMistakes]));
}

// --- Porovnávanie odpovedí ---
function normalize(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // odstráni diakritiku
    .replace(/&/g, " and ")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]/g, "");
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

// vráti "exact", "close" alebo null
function judge(answer, country) {
  const a = normalize(answer);
  if (!a) return null;
  const options = country.names[lang].map(normalize);
  if (options.includes(a)) return "exact";
  for (const o of options) {
    const allowed = o.length >= 10 ? 2 : o.length >= 5 ? 1 : 0;
    if (allowed && levenshtein(a, o) <= allowed) return "close";
  }
  return null;
}

// --- Texty ---
function applyLang() {
  const t = UI[lang];
  document.documentElement.lang = lang;
  document.title = `${t.title} – Flag Test`;
  $("title").textContent = t.title;
  $("subtitle").textContent = t.subtitle;
  $("region-label").textContent = t.region;
  $("count-label").textContent = t.count;
  $("start").textContent = t.start;
  $("answer").placeholder = t.placeholder;
  $("check").textContent = t.check;
  $("skip").textContent = t.skip;
  $("quit").textContent = t.quit;
  $("next").textContent = t.next;
  $("practice-hint").textContent = t.practiceHint;
  $("clear-practice").textContent = t.clearPractice;
  updatePracticeButton();
  renderCategories();
  $("cats-title").textContent = t.myCats;
  $("cat-name").placeholder = t.catName;
  $("save-cat").textContent = t.saveCat;
  $("finished").textContent = t.finished;
  $("again").textContent = t.again;
  $("menu").textContent = t.menu;
  $("flag").alt = t.flagAlt;

  const region = $("region").value || "all";
  $("region").innerHTML = Object.entries(t.regions)
    .map(([k, v]) => {
      const n = countries.filter((c) => inRegion(c, k)).length;
      return `<option value="${k}">${v} (${n})</option>`;
    })
    .join("");
  $("region").value = region;

  const count = $("count").value || "0";
  $("count").innerHTML = COUNT_OPTIONS.map(
    (n) => `<option value="${n}">${n === 0 ? t.allFlags : n}</option>`
  ).join("");
  $("count").value = count;

  document.querySelectorAll(".lang-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.lang === lang)
  );
  if (game) updateStats();
  if (!$("screen-result").hidden && game) showResult();
}

function setLang(l) {
  lang = l;
  localStorage.setItem("flag-lang", l);
  applyLang();
}

// --- Obrazovky ---
function show(screen) {
  ["menu", "game", "result"].forEach((s) => ($("screen-" + s).hidden = s !== screen));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function updatePracticeButton() {
  const n = savedMistakes.size;
  $("practice-box").hidden = n === 0;
  $("practice").textContent = UI[lang].practice(n);
}

function renderCategories() {
  const t = UI[lang];
  $("cats-box").hidden = categories.length === 0;
  $("cats").innerHTML = "";
  for (const cat of categories) {
    const li = document.createElement("li");
    const label = document.createElement("span");
    label.className = "cat-label";
    const name = document.createElement("strong");
    name.textContent = cat.name;
    const count = document.createElement("span");
    count.className = "muted small";
    count.textContent = t.flagsN(cat.codes.length);
    label.append(name, count);
    const play = document.createElement("button");
    play.type = "button";
    play.className = "primary";
    play.textContent = t.play;
    play.addEventListener("click", () => startGame(countries.filter((c) => cat.codes.includes(c.code))));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger";
    del.textContent = t.del;
    del.addEventListener("click", () => {
      if (!confirm(t.confirmDel(cat.name))) return;
      categories = categories.filter((x) => x.id !== cat.id);
      saveCategories();
      renderCategories();
    });
    li.append(label, play, del);
    $("cats").append(li);
  }
}

function defaultCatName() {
  const d = new Date();
  const loc = lang === "sk" ? "sk-SK" : "en-GB";
  const stamp = `${d.toLocaleDateString(loc, { day: "numeric", month: "numeric" })} ${d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })}`;
  return UI[lang].catDefault(stamp);
}

function saveCategory() {
  if (!game || !game.mistakes.length || game.catSaved) return;
  const name = $("cat-name").value.trim() || defaultCatName();
  const codes = [...new Set(game.mistakes.map((m) => m.country.code))];
  categories.push({ id: Date.now().toString(36), name, codes });
  saveCategories();
  renderCategories();
  game.catSaved = name;
  showSaveState();
}

function showSaveState() {
  const t = UI[lang];
  const has = game.mistakes.length > 0;
  $("save-box").hidden = !has;
  $("save-cat").disabled = !!game.catSaved;
  $("cat-name").disabled = !!game.catSaved;
  $("save-msg").textContent = game.catSaved ? t.saved(game.catSaved) : "";
}

function startGame(customPool) {
  let pool;
  if (Array.isArray(customPool)) {
    pool = shuffle(customPool);
  } else {
    const region = $("region").value;
    const count = Number($("count").value);
    pool = shuffle(countries.filter((c) => inRegion(c, region)));
    if (count > 0) pool = pool.slice(0, count);
  }
  if (!pool.length) return;
  game = { pool, index: 0, score: 0, mistakes: [], replay: () => startGame(customPool) };
  $("cat-name").value = "";
  show("game");
  showFlag();
}

function showFlag() {
  const c = game.pool[game.index];
  locked = false;
  $("flag").src = `https://flagcdn.com/${c.code}.svg`;
  $("answer").value = "";
  $("answer").disabled = false;
  $("feedback").textContent = "";
  $("feedback").className = "";
  $("next").hidden = true;
  updateStats();
  $("answer").focus();
  // prednačítanie ďalšej vlajky
  const next = game.pool[game.index + 1];
  if (next) new Image().src = `https://flagcdn.com/${next.code}.svg`;
}

function updateStats() {
  const t = UI[lang];
  const n = game.pool.length;
  $("progress").textContent = t.progress(Math.min(game.index + 1, n), n);
  $("score").textContent = t.score(game.score);
  $("bar-fill").style.width = `${(game.index / n) * 100}%`;
}

function feedback(text, ok) {
  $("feedback").textContent = text;
  $("feedback").className = ok ? "ok" : "bad";
}

function resolve(answer, skipped) {
  if (locked) return;
  const t = UI[lang];
  const c = game.pool[game.index];
  const name = c.names[lang][0];
  const verdict = skipped ? null : judge(answer, c);
  if (!skipped && !verdict && !answer.trim()) return; // prázdna odpoveď

  locked = true;
  $("answer").disabled = true;
  if (verdict === "exact") {
    game.score++;
    feedback(t.correct, true);
  } else if (verdict === "close") {
    game.score++;
    feedback(`${t.almost} ${name}`, true);
  } else {
    feedback(`${skipped ? t.skipped : t.wrong} ${name}`, false);
    game.mistakes.push({ country: c, answer: skipped ? "" : answer.trim() });
  }
  if (verdict) savedMistakes.delete(c.code);
  else savedMistakes.add(c.code);
  saveMistakes();
  updateStats();
  if (verdict === "exact") {
    // pri správnej odpovedi ide ďalej samo
    advanceTimer = setTimeout(next, 1500);
  } else {
    // pri chybe počká, kým si to hráč pozrie a klikne / stlačí Enter
    $("next").hidden = false;
    $("next").focus();
  }
}

function next() {
  if (!locked) return;
  clearTimeout(advanceTimer);
  locked = false;
  $("next").hidden = true;
  game.index++;
  if (game.index >= game.pool.length) {
    $("bar-fill").style.width = "100%";
    showResult();
  } else {
    showFlag();
  }
}

function showResult() {
  const t = UI[lang];
  show("result");
  $("result-text").textContent = t.result(game.score, game.pool.length);
  $("mistakes-title").textContent = game.mistakes.length ? t.mistakes : t.noMistakes;
  $("retry").hidden = game.mistakes.length === 0;
  $("retry").textContent = t.retry(game.mistakes.length);
  showSaveState();
  $("mistakes").innerHTML = "";
  for (const m of game.mistakes) {
    const li = document.createElement("li");
    const img = document.createElement("img");
    img.src = `https://flagcdn.com/${m.country.code}.svg`;
    img.alt = "";
    const name = document.createElement("strong");
    name.textContent = m.country.names[lang][0];
    li.append(img, name);
    if (m.answer) {
      const yours = document.createElement("span");
      yours.className = "yours";
      yours.textContent = `(${t.yourAnswer}: ${m.answer})`;
      li.append(yours);
    }
    $("mistakes").append(li);
  }
}

// --- Udalosti ---
document.querySelectorAll(".lang-btn").forEach((b) =>
  b.addEventListener("click", () => setLang(b.dataset.lang))
);
$("start").addEventListener("click", () => startGame());
$("practice").addEventListener("click", () =>
  startGame(countries.filter((c) => savedMistakes.has(c.code)))
);
$("clear-practice").addEventListener("click", () => {
  savedMistakes.clear();
  saveMistakes();
  updatePracticeButton();
});
$("retry").addEventListener("click", () => startGame(game.mistakes.map((m) => m.country)));
$("answer-form").addEventListener("submit", (e) => {
  e.preventDefault();
  resolve($("answer").value, false);
});
$("skip").addEventListener("click", () => resolve("", true));
$("next").addEventListener("click", next);
$("quit").addEventListener("click", () => {
  clearTimeout(advanceTimer);
  game.pool = game.pool.slice(0, game.index + (locked ? 1 : 0)); // len zodpovedané vlajky
  locked = false;
  showResult();
});
$("again").addEventListener("click", () => game.replay());
$("save-cat").addEventListener("click", saveCategory);
$("cat-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveCategory();
});
$("menu").addEventListener("click", () => {
  updatePracticeButton();
  show("menu");
});
// Enter počas spätnej väzby preskočí čakanie
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.repeat && locked && !$("screen-game").hidden && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    next();
  }
});

applyLang();
