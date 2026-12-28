const QUEST_KEY = "campusQuests";
const USER_KEY = "campusGuildUser";
const MINUTE = 60000;
const LABELS = { all: "ALL", matched: "MATCHED", active: "MY ACTIVE" };
// Montmorency landmarks and their distance (m) from the player
const LANDMARKS = {
  "L'Agora": 140,
  Bibliothèque: 85,
  Cafétéria: 110,
  "Entrée Métro": 320,
  "Bloc A": 60,
  "Bloc B": 180,
  "Bloc C": 230,
};
const hero = (hair, eyes, outfit, gear) => ({ hair, eyes, outfit, gear });
const SEED_AVATARS = {
  Maya: hero(
    { style: 0, color: 0 },
    { style: 0, color: 0 },
    { style: 0, color: 1 },
    { style: 1, color: 0 },
  ),
  Kenji: hero(
    { style: 2, color: 1 },
    { style: 1, color: 1 },
    { style: 3, color: 3 },
    { style: 3, color: 1 },
  ),
  Sora: hero(
    { style: 0, color: 1 },
    { style: 0, color: 2 },
    { style: 0, color: 1 },
    { style: 1, color: 0 },
  ),
};
// Core fields: id, title, reward, location, creator, status. The rest drives timers and the MATCHED tab.
const SEED = [
  {
    title: "Need USB-C Charger (1 Hr)",
    reward: "Free iced coffee + 150 XP",
    location: "Bibliothèque",
    creator: "Maya",
    minutes: 38,
    tags: ["UTILITY", "QUICK"],
    skills: ["Tech Support"],
  },
  {
    title: "Calculus Study Partner (30m)",
    reward: "Skill trade + 200 XP",
    location: "Cafétéria",
    creator: "Kenji",
    minutes: 75,
    tags: ["ACADEMIC", "STUDY"],
    skills: ["Math Tutor"],
  },
  {
    title: "2 Players for Smash Bros",
    reward: "+100 XP • Casual",
    location: "L'Agora",
    creator: "Sora",
    minutes: 120,
    tags: ["GAMING", "SOCIAL"],
    skills: ["Co-op Gamer"],
  },
];

const $ = (selector) => document.querySelector(selector);
const [
  feed,
  template,
  subtitle,
  empty,
  notice,
  dialog,
  form,
  formError,
  locationSelect,
] = [
  "#questFeed",
  "#questTemplate",
  "#boardSubtitle",
  "#emptyState",
  "#boardNotice",
  "#postDialog",
  "#postForm",
  "#postError",
  "#postLocation",
].map($);
const tabs = [...document.querySelectorAll(".filter-tab")];

const read = (key) => {
  try {
    return JSON.parse(localStorage[key]);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage[key] = JSON.stringify(value);
  } catch {}
};
const set = (root, selector, text) =>
  (root.querySelector(selector).textContent = text);

const user = read(USER_KEY);
const me = user?.codename ?? "You";
const myTags = (user?.tags ?? []).map((tag) => tag.toLowerCase());
const isOpen = (quest) =>
  quest.status === "open" && quest.expiresAt > Date.now();
const FILTERS = {
  all: isOpen,
  matched: (quest) =>
    isOpen(quest) &&
    quest.skills.some((skill) => myTags.includes(skill.toLowerCase())),
  active: (quest) => quest.status === "active",
};

// Seed the three sample quests when storage is empty (or holds an older format)
const stored = read(QUEST_KEY);
let quests =
  stored?.length && stored.every((quest) => quest.creator)
    ? stored
    : SEED.map(({ minutes, ...quest }, i) => ({
        ...quest,
        id: `seed-${i}`,
        status: "open",
        expiresAt: Date.now() + minutes * MINUTE,
      }));
write(QUEST_KEY, quests);
let filter = "all";

locationSelect.innerHTML = Object.keys(LANDMARKS)
  .map((name) => `<option>${name}</option>`)
  .join("");

const timeLeft = (ms) => {
  const minutes = Math.max(0, Math.round(ms / MINUTE));
  const hours = (minutes / 60) | 0;
  return hours
    ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}`
    : `${minutes}m`;
};

function notify(message) {
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => (notice.hidden = true), 3500);
}

function questCard(quest) {
  const card = template.content.firstElementChild.cloneNode(true);
  const button = card.querySelector(".accept-button");
  const mine = quest.creator === me;
  card.dataset.id = quest.id;
  card.querySelector(".hex-art").innerHTML = draw(
    (mine && user?.avatar) || SEED_AVATARS[quest.creator] || makeAvatar(),
  );
  set(card, ".creator-pill", quest.creator);
  set(card, ".quest-title", quest.title);
  set(
    card,
    ".quest-timer span",
    `EXP: ${timeLeft(quest.expiresAt - Date.now())}`,
  );
  set(
    card,
    ".quest-place span",
    `${LANDMARKS[quest.location]}m • ${quest.location}`,
  );
  set(card, ".quest-reward", `REWARD: ${quest.reward.toUpperCase()}`);
  card
    .querySelector(".quest-tags")
    .replaceChildren(
      ...quest.tags.map((tag) =>
        Object.assign(document.createElement("li"), {
          className: "tag-chip",
          textContent: tag,
        }),
      ),
    );
  button.disabled = mine && quest.status === "open";
  set(
    button,
    "span",
    quest.status === "active"
      ? "OPEN MAP >"
      : mine
        ? "YOUR QUEST"
        : "ACCEPT QUEST >",
  );
  return card;
}

function render() {
  const visible = quests.filter(FILTERS[filter]);
  tabs.forEach((tab) => {
    const key = tab.dataset.filter;
    tab.classList.toggle("is-active", key === filter);
    tab.setAttribute("aria-pressed", key === filter);
    tab.firstElementChild.textContent = `${LABELS[key]} [${quests.filter(FILTERS[key]).length}]`;
  });
  subtitle.textContent = `CAMPUS SECTOR • ACTIVE QUESTS [${quests.filter(FILTERS.all).length}]`;
  feed.replaceChildren(...visible.map(questCard));
  empty.hidden = visible.length > 0;
}

tabs.forEach((tab) => {
  tab.onclick = () => {
    filter = tab.dataset.filter;
    render();
  };
});

// Accept: only one active quest at a time, then open the map
feed.onclick = ({ target }) => {
  const button = target.closest(".accept-button");
  if (!button || button.disabled) return;
  const quest = quests.find(
    (q) => q.id === button.closest(".quest-card").dataset.id,
  );
  if (quest.status !== "active") {
    if (quests.some((q) => q.status === "active"))
      return notify("Finish your active quest before accepting another.");
    quest.status = "active";
    write(QUEST_KEY, quests);
    try {
      localStorage.activeQuestId = quest.id;
    } catch {}
  }
  location.href = "map.html";
};

// Post quest modal
$("#postButton").onclick = () => {
  form.reset();
  formError.textContent = "";
  dialog.showModal();
};
$("#cancelPost").onclick = () => dialog.close();
dialog.onclick = ({ target }) => target === dialog && dialog.close(); // backdrop tap

form.onsubmit = (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const [title, reward, place] = ["title", "reward", "place"].map((name) =>
    data.get(name).trim(),
  );
  if (title.length < 3 || reward.length < 2) {
    formError.textContent = "Add a title (3+ characters) and a reward.";
    return;
  }
  quests.unshift({
    id: Date.now().toString(36),
    title,
    reward,
    location: place,
    creator: me,
    status: "open",
    expiresAt: Date.now() + 120 * MINUTE,
    tags: ["NEW"],
    skills: [],
  });
  write(QUEST_KEY, quests);
  filter = "all";
  render();
  dialog.close();
  scrollTo(0, 0);
};

render();
setInterval(render, MINUTE); // keep the EXP timers fresh