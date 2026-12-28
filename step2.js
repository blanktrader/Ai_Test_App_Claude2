const STORAGE_KEY = "campusGuildUser";

const $ = (selector) => document.querySelector(selector);
const [art, controls, tabs, options, swatches, randomize, next] = [
  "#avatarArt",
  "#partControls",
  ".part-tabs",
  ".part-options",
  ".part-swatches",
  "#randomizeButton",
  "#continueButton",
].map($);

const rand = (n) => (Math.random() * n) | 0;
const readUser = () => {
  try {
    return JSON.parse(localStorage[STORAGE_KEY]);
  } catch {
    return null;
  }
};

const saved = readUser();
if (!saved?.codename) location.replace("index.html"); // page 1 comes first
let avatar = saved?.avatar ?? makeAvatar();
let part = "hair";

const mark = (el, on) => {
  el.classList.toggle("is-active", on);
  el.setAttribute("aria-pressed", on);
};

// Refresh the avatar and the active tab's options in place (keeps focus)
function update() {
  art.innerHTML = draw(avatar);
  [...tabs.children].forEach((el) => mark(el, el.dataset.part === part));
  [...options.children].forEach((el, style) => {
    mark(el, style === avatar[part].style);
    el.firstChild.innerHTML = draw({
      ...avatar,
      [part]: { ...avatar[part], style },
    });
  });
  [...swatches.children].forEach((el, i) => mark(el, i === avatar[part].color));
}

function showTab(name) {
  part = name;
  options.innerHTML = STYLES[part]
    .map(
      (_, i) =>
        `<button class="option-box" data-style="${i}" type="button" aria-label="${part} style ${i + 1}"><svg viewBox="${CROPS[part]}"></svg></button>`,
    )
    .join("");
  swatches.innerHTML = COLORS[part]
    .map(
      (c, i) =>
        `<button class="swatch-dot" data-color="${i}" style="--swatch:${c}" type="button" aria-label="${part} color ${i + 1}"></button>`,
    )
    .join("");
  update();
}

tabs.innerHTML = Object.keys(STYLES)
  .map(
    (name) =>
      `<button class="part-tab" data-part="${name}" type="button">${name.toUpperCase()}</button>`,
  )
  .join("");

controls.onclick = ({ target }) => {
  const { part: tab, style, color } = target.closest("button")?.dataset ?? {};
  if (tab) return showTab(tab);
  if (style ?? color) {
    avatar[part] = {
      ...avatar[part],
      ...(style ? { style: +style } : { color: +color }),
    };
    update();
  }
};

randomize.onclick = () => {
  avatar = makeAvatar(rand);
  update();
};

next.onclick = () => {
  const user = { ...saved, avatar, step: 3 };
  try {
    localStorage[STORAGE_KEY] = JSON.stringify(user);
  } catch {}
  console.log(user);
  location.href = "step3.html";
};

showTab(part);