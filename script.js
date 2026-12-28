const STORAGE_KEY = "campusGuildUser";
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
const [form, field, input, dice, error, counter, back] = [
  "#codenameForm",
  ".field",
  "#codenameInput",
  "#diceButton",
  "#codenameError",
  "#codenameCounter",
  "#backButton",
].map($);

const pick = (list) => list[(Math.random() * list.length) | 0];
const readUser = () => {
  try {
    return JSON.parse(localStorage[STORAGE_KEY]);
  } catch {
    return null;
  }
};

// Set the input value and reset the counter and error
const syncCodename = (value = input.value) => {
  input.value = value;
  counter.textContent = `${value.length}/${input.maxLength}`;
  error.textContent = "";
  field.classList.remove("is-invalid");
};

input.oninput = () => syncCodename();
dice.onclick = () => syncCodename(`${pick(ADJECTIVES)} ${pick(NOUNS)}`);
back.onclick = () => history.back();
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
  const user = { ...DEFAULT_USER, ...readUser(), codename, step: 2 };
  try {
    localStorage[STORAGE_KEY] = JSON.stringify(user);
  } catch {}
  console.log(user);
  location.href = "step2.html";
};

syncCodename(readUser()?.codename ?? "");