const STORAGE_KEY = "campusGuildUser";
const STEP_LABELS = ["IDENTITY", "CHARACTER CREATION", "SKILL TAGS"];
const CODENAME_PATTERN = /^[A-Za-z0-9_ ]{2,16}$/;
const ADJECTIVES =
  "Neon Midnight Lunar Static Crimson Pixel Velvet Ghost Cobalt Solar Turbo Hollow".split(
    " ",
  );
const NOUNS =
  "Ronin Kitsune Senpai Kohai Sensei Koi Tanuki Sakura Comet Samurai Ninja Phoenix".split(
    " ",
  );
const DEFAULT_USER = {
  codename: "",
  avatar: null,
  tags: [],
  xp: 0,
  level: 1,
  step: 1,
  onboardingComplete: false,
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const [shell, form, field, input, dice, error, counter, back, label] = [
  "#appShell",
  "#codenameForm",
  ".field",
  "#codenameInput",
  "#diceButton",
  "#codenameError",
  "#codenameCounter",
  "#backButton",
  "#stepLabel",
].map($);
const steps = $$(".step");
const segments = $$(".progress-segment");

const pick = (list) => list[(Math.random() * list.length) | 0];
const readUser = () => {
  try {
    return JSON.parse(localStorage[STORAGE_KEY]);
  } catch {
    return null;
  }
};
const saveUser = () => {
  try {
    localStorage[STORAGE_KEY] = JSON.stringify(user);
  } catch {}
};

let user = { ...DEFAULT_USER, ...readUser() };
let step = 1;

const syncCodename = (value = input.value) => {
  input.value = value;
  counter.textContent = `${value.length}/${input.maxLength}`;
  error.textContent = "";
  field.classList.remove("is-invalid");
};

function go(next) {
  shell.style.setProperty("--direction", next > step ? 1 : -1);
  step = next;
  steps.forEach((screen, i) => (screen.hidden = i + 1 !== next));
  segments.forEach((segment, i) =>
    segment.classList.toggle("is-active", i < next),
  );
  label.textContent = `[ STEP ${next} OF 3 • ${STEP_LABELS[next - 1]} ]`;
  if (next === 1) syncCodename(user.codename);
  if (user.codename) {
    user.step = next;
    saveUser();
  }
  scrollTo(0, 0);
}

input.oninput = () => syncCodename();
dice.onclick = () => syncCodename(`${pick(ADJECTIVES)} ${pick(NOUNS)}`);
back.onclick = () => step > 1 && go(step - 1);
$$(".step-next").forEach((button) => (button.onclick = () => go(step + 1)));
input.onfocus = () =>
  setTimeout(
    () => input.scrollIntoView({ block: "center", behavior: "smooth" }),
    300,
  );

form.onsubmit = (event) => {
  event.preventDefault();
  const codename = input.value.trim();
  if (!CODENAME_PATTERN.test(codename)) {
    error.textContent = "Use 2–16 letters, numbers, underscores or spaces.";
    field.classList.add("is-invalid");
    return input.focus();
  }
  user = { ...user, codename };
  go(2);
};

go((user.codename && Math.min(user.step, steps.length)) || 1);
