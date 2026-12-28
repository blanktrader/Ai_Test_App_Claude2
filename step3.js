const STORAGE_KEY = "campusGuildUser";
const MIN_TAGS = 3;
const MAX_TAGS = 5;
const TAGS =
  "Tech Support, Math Tutor, Co-op Gamer, Design Help, Music Jam, Study Buddy, Photography, Language Swap, Fitness Coach, Writing Coach, Robotics, Debate Prep".split(
    ", ",
  );

const $ = (selector) => document.querySelector(selector);
const [list, error, counter, finish] = [
  "#tagList",
  "#tagError",
  "#tagCounter",
  "#finishButton",
].map($);

const readUser = () => {
  try {
    return JSON.parse(localStorage[STORAGE_KEY]);
  } catch {
    return null;
  }
};

const saved = readUser();
if (!saved?.codename)
  location.replace("index.html"); // page 1 comes first
else if (!saved.avatar) location.replace("step2.html");
const selected = new Set(
  (saved?.tags ?? []).filter((tag) => TAGS.includes(tag)),
);

// Refresh chips, counter and error in place (keeps focus)
const sync = (message = "") => {
  [...list.children].forEach((chip) => {
    const on = selected.has(chip.dataset.tag);
    chip.classList.toggle("is-active", on);
    chip.setAttribute("aria-pressed", on);
  });
  counter.textContent = `${selected.size}/${MAX_TAGS}`;
  error.textContent = message;
};

list.innerHTML = TAGS.map(
  (tag) =>
    `<button class="tag-chip" data-tag="${tag}" type="button">${tag}</button>`,
).join("");

list.onclick = ({ target }) => {
  const tag = target.closest("button")?.dataset.tag;
  if (!tag) return;
  if (selected.has(tag)) selected.delete(tag);
  else if (selected.size < MAX_TAGS) selected.add(tag);
  else return sync(`Pick up to ${MAX_TAGS} tags.`);
  sync();
};

finish.onclick = () => {
  if (selected.size < MIN_TAGS) return sync(`Pick at least ${MIN_TAGS} tags.`);
  const user = {
    ...saved,
    tags: [...selected],
    step: 3,
    onboardingComplete: true,
  };
  try {
    localStorage[STORAGE_KEY] = JSON.stringify(user);
  } catch {}
  location.href = "card.html";
};

sync();