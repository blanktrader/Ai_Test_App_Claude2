const STORAGE_KEY = "campusGuildUser";

const $ = (selector) => document.querySelector(selector);
const [portrait, codename, rank, tags, xp] = [
  "#portraitArt",
  "#cardName",
  "#cardRank",
  "#cardTags",
  "#cardXp",
].map($);

const readUser = () => {
  try {
    return JSON.parse(localStorage[STORAGE_KEY]);
  } catch {
    return null;
  }
};

// Send people back to the first unfinished page
const user = readUser();
const unfinished = !user?.codename
  ? "index.html"
  : !user.avatar
    ? "step2.html"
    : !user.onboardingComplete
      ? "step3.html"
      : null;

if (unfinished) location.replace(unfinished);
else {
  portrait.innerHTML = draw(user.avatar);
  codename.textContent = user.codename;
  rank.textContent = `LVL ${user.level} RECRUIT`;
  xp.textContent = user.xp;
  tags.replaceChildren(
    ...user.tags.map((tag) =>
      Object.assign(document.createElement("li"), {
        className: "card-tag",
        textContent: `[${tag.toUpperCase()}]`,
      }),
    ),
  );
}
