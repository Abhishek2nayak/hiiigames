import { WORDS, check, wordOfDay } from "./logic.js";

const Hiii = window.Hiii;
const $ = (id) => document.getElementById(id);
const cells = Array.from({ length: 30 }, () => Object.assign(document.createElement("div"), { className: "cell" }));
const keys = {};
let word, day, daily, guesses, typed, done;

$("grid").append(...cells);
for (const row of ["qwertyuiop", "asdfghjkl", "+zxcvbnm-"]) {
  const line = document.createElement("div");
  for (const c of row) {
    const button = document.createElement("button");
    button.type = "button";
    const name = c === "+" ? "enter" : c === "-" ? "backspace" : c;
    button.textContent = c === "+" ? "Enter" : c === "-" ? "Delete" : c;
    if (name.length > 1) button.className = "wide";
    button.onclick = () => { press(name); button.blur(); };
    keys[name] = button;
    line.append(button);
  }
  $("keyboard").append(line);
}

function begin(isDaily, saved = []) {
  daily = isDaily;
  const today = wordOfDay(new Date());
  day = today.day;
  word = daily ? today.word : WORDS[Math.floor(Math.random() * WORDS.length)];
  guesses = saved;
  typed = "";
  done = guesses.includes(word) || guesses.length === 6;
  $("mode").textContent = daily ? "Word of the day" : "Practice";
  render();
  if (!done) Hiii.gameplayStart();
}
function render() {
  const rank = { miss: 1, near: 2, hit: 3 };
  const best = {};
  cells.forEach((cell, i) => {
    const row = Math.floor(i / 5);
    const guess = guesses[row] ?? (row === guesses.length ? typed : "");
    const letter = guess[i % 5] ?? "";
    cell.textContent = letter;
    cell.classList.toggle("typed", Boolean(letter));
    delete cell.dataset.state;
    if (row < guesses.length) {
      const state = check(guesses[row], word)[i % 5];
      cell.dataset.state = state;
      if ((rank[state] ?? 0) > (rank[best[letter]] ?? 0)) best[letter] = state;
    }
  });
  for (const [name, button] of Object.entries(keys)) {
    if (best[name]) button.dataset.state = best[name]; else delete button.dataset.state;
  }
  $("grid").ariaLabel = guesses.map((g) => `${g}: ${check(g, word).join(", ")}`).join(". ") || "No guesses yet";
  $("again").hidden = !done;
  if (done) $("message").textContent = guesses.includes(word) ? `Solved in ${guesses.length}. ${daily ? "A new word comes tomorrow" : ""}` : `The word was ${word.toUpperCase()}`;
  else $("message").textContent = guesses.length ? `${6 - guesses.length} guesses left` : daily ? "Guess today's five-letter word" : "Guess the five-letter word";
}
function press(name) {
  if (done) return;
  if (name === "backspace") typed = typed.slice(0, -1);
  else if (/^[a-z]$/.test(name) && typed.length < 5) typed += name;
  else if (name === "enter") {
    if (typed.length < 5) { $("message").textContent = "Type five letters first"; return; }
    guesses.push(typed);
    typed = "";
    done = guesses.at(-1) === word || guesses.length === 6;
    if (daily) Hiii.storage.set("daily", { day, guesses });
    if (done) Hiii.gameplayStop();
  }
  render();
}
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "Enter" && event.target === $("again")) return;
  press(event.key.toLowerCase());
});
$("again").onclick = () => { begin(false); $("again").blur(); };

begin(true);
await Hiii.init();
const saved = await Hiii.storage.get("daily");
if (saved?.day === day && Array.isArray(saved.guesses) && !guesses.length) begin(true, saved.guesses);
