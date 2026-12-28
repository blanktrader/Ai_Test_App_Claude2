const QUEST_KEY = "campusQuests";
const USER_KEY = "campusGuildUser";
const ARRIVAL_RADIUS = 15; // meters
const XP_REWARD = 150;
// Approximate Collège Montmorency landmark coordinates, plus where each pin sits on the radar SVG
const LANDMARKS = {
  "L'Agora": { latitude: 45.5583, longitude: -73.7211, pin: [350, 272] },
  Bibliothèque: { latitude: 45.5588, longitude: -73.7216, pin: [232, 158] },
  Cafétéria: { latitude: 45.5582, longitude: -73.7225, pin: [52, 270] },
  "Entrée Métro": { latitude: 45.559, longitude: -73.7205, pin: [312, 352] },
  "Bloc A": { latitude: 45.558, longitude: -73.7217, pin: [205, 334] },
  "Bloc B": { latitude: 45.5592, longitude: -73.7222, pin: [348, 70] },
  "Bloc C": { latitude: 45.559, longitude: -73.723, pin: [57, 76] },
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

const ui = Object.fromEntries(
  [
    "radarShell",
    "targetDistance",
    "targetTitle",
    "targetTimer",
    "timerText",
    "signalStatus",
    "dialArrow",
    "routeLine",
    "routeChevron",
    "targetPin",
    "pinCallout",
    "pinChip",
    "pinLabel",
    "partnerArt",
    "partnerName",
    "partnerQuest",
    "arrivedButton",
    "compassButton",
    "simulateButton",
  ].map((id) => [id, document.getElementById(id)]),
);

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

// Load the active quest (activeQuestId is stored as plain text)
const quests = read(QUEST_KEY) ?? [];
const user = read(USER_KEY);
let activeId = null;
try {
  activeId = localStorage.activeQuestId;
} catch {}
const quest = quests.find((q) => q.id === activeId && q.status === "active");
const target = LANDMARKS[quest?.location];

// Geometry
const rad = (deg) => (deg * Math.PI) / 180;
const distanceBetween = (a, b) => {
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};
const bearingTo = (a, b) => {
  const dLng = rad(b.longitude - a.longitude);
  const y = Math.sin(dLng) * Math.cos(rad(b.latitude));
  const x =
    Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) -
    Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};
const meters = (d) =>
  d < 1000 ? `${Math.round(d)}m` : `${(d / 1000).toFixed(1)}km`;
const timeLeft = (ms) => {
  const minutes = Math.max(0, Math.round(ms / 60000));
  const hours = (minutes / 60) | 0;
  return hours
    ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}`
    : `${minutes}m`;
};

if (!target) {
  ui.radarShell.classList.add("is-idle");
  ui.targetDistance.textContent = "NO ACTIVE QUEST";
} else {
  let position = null; // latest GPS fix
  let heading = 0; // device compass heading, clockwise from north
  let simulated = false;
  let shown = 0; // arrow angle, unwrapped so it always turns the short way

  // Static quest details
  const mine = quest.creator === user?.codename;
  ui.targetTitle.textContent = quest.title;
  ui.partnerName.textContent = `${quest.creator} • ${quest.location}`;
  ui.partnerQuest.textContent = quest.title;
  ui.partnerArt.innerHTML = draw(
    (mine && user?.avatar) || SEED_AVATARS[quest.creator] || makeAvatar(),
  );
  ui.targetTimer.hidden = !quest.expiresAt;

  // Radar: move the target pin, route and label to the landmark
  const [x, y] = target.pin;
  const label = `${quest.creator.toUpperCase()} [TARGET]`;
  const chipWidth = label.length * 6.2 + 16;
  ui.targetPin.setAttribute("transform", `translate(${x} ${y})`);
  ui.pinChip.setAttribute("width", chipWidth);
  ui.pinLabel.setAttribute("x", 18 + chipWidth / 2);
  ui.pinLabel.textContent = label;
  ui.pinCallout.setAttribute(
    "transform",
    `translate(${x > 260 ? -(chipWidth + 36) : 0} 0)`,
  );
  ui.routeLine.setAttribute("d", `M203 246L${x} ${y - 4}`);
  ui.routeChevron.setAttribute(
    "transform",
    `translate(${(203 + x) / 2} ${(242 + y) / 2}) rotate(${(Math.atan2(x - 203, 246 - y) * 180) / Math.PI})`,
  );

  const turn = (angle) => {
    shown += ((angle - shown + 540) % 360) - 180;
    ui.dialArrow.style.transform = `rotate(${shown}deg)`;
  };

  // Live readouts: distance, arrow, arrival button, other landmark pins
  function update() {
    const distance = simulated
      ? 10
      : position
        ? distanceBetween(position, target)
        : null;
    const known = distance !== null;
    ui.targetDistance.textContent = `${known ? meters(distance) : "--"} • ${quest.location.toUpperCase()}`;
    ui.arrivedButton.disabled = !(known && distance <= ARRIVAL_RADIUS);
    if (position && !simulated) turn(bearingTo(position, target) - heading);
    document.querySelectorAll(".pin-group").forEach((group) => {
      const spot = LANDMARKS[group.dataset.landmark];
      group.classList.toggle("is-target", spot === target);
      if (position)
        group.querySelector("[data-distance]").textContent = meters(
          distanceBetween(position, spot),
        );
    });
    if (quest.expiresAt)
      ui.timerText.textContent = `EXP: ${timeLeft(quest.expiresAt - Date.now())}`;
  }

  // GPS
  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (simulated) return;
        position = coords;
        ui.signalStatus.textContent = `GPS ±${Math.round(coords.accuracy)}m`;
        update();
      },
      () => (ui.signalStatus.textContent = "GPS UNAVAILABLE • USE SIMULATE"),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
  } else ui.signalStatus.textContent = "NO GPS • USE SIMULATE";

  // Compass: iOS reports webkitCompassHeading; Android reports absolute alpha (counter-clockwise)
  const onOrientation = (event) => {
    const compass =
      event.webkitCompassHeading ??
      (event.absolute && event.alpha != null ? 360 - event.alpha : null);
    if (compass == null) return;
    heading = compass;
    update();
  };
  const startCompass = () => {
    addEventListener("deviceorientationabsolute", onOrientation);
    addEventListener("deviceorientation", onOrientation);
  };
  if (typeof window.DeviceOrientationEvent?.requestPermission === "function") {
    ui.compassButton.hidden = false; // iOS needs a tap before it shares orientation
    ui.compassButton.onclick = async () => {
      try {
        if ((await DeviceOrientationEvent.requestPermission()) === "granted") {
          startCompass();
          ui.compassButton.hidden = true;
        }
      } catch {}
    };
  } else startCompass();

  // Indoor testing: pretend we're 10m away
  ui.simulateButton.onclick = () => {
    simulated = true;
    ui.signalStatus.textContent = "SIMULATED • <15M";
    update();
  };

  // Arrival: complete the quest, award XP, back to the board
  ui.arrivedButton.onclick = () => {
    quest.status = "completed";
    write(QUEST_KEY, quests);
    try {
      localStorage.removeItem("activeQuestId");
    } catch {}
    write(USER_KEY, { ...user, xp: (user?.xp ?? 0) + XP_REWARD });
    location.href = "quests.html";
  };

  update();
  setInterval(update, 60000); // keep the EXP timer fresh
}