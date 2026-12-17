import * as THREE from "three";

const $ = (selector) => document.querySelector(selector);
const sceneCanvas = $("#world");
const renderer = new THREE.WebGLRenderer({ canvas: sceneCanvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#86917c");
scene.fog = new THREE.Fog("#86917c", 30, 95);
const camera = new THREE.PerspectiveCamera(76, 1, 0.1, 150);
camera.rotation.order = "YXZ";
scene.add(camera);
const world = { size: 100, half: 50 };
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const projectileRaycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);
const usersKey = "huskt.local.users.v1";
const saveKeyPrefix = "huskt.local.profile.";
const slotKindOptions = ["any", "utility", "food", "healing", "weapon", "map", "quest"];
const defaultSlotKinds = ["any", "any", "any", "utility", "food", "any", "healing", "map", "quest"];

const player = {
  position: new THREE.Vector3(0, 1.7, 42),
  yaw: Math.PI,
  pitch: 0,
  health: 100,
  hunger: 100,
  activeSlot: 0,
  items: [],
  armor: { head: null, body: null, legs: null, feet: null },
  offhand: null,
  backpack: null,
  holdingItems: [],
  damageMultiplier: 1,
  weaponReadyAt: 0,
  alive: true,
};

const slots = [
  { kind: "any", item: null },
  { kind: "any", item: null },
  { kind: "any", item: null },
  { kind: "utility", item: null },
  { kind: "food", item: null },
  { kind: "any", item: null },
  { kind: "healing", item: null },
  { kind: "map", item: { name: "Field Map", icon: "⌖", type: "map" } },
  { kind: "quest", item: { name: "Quest Log", icon: "≡", type: "quest" } },
];

const itemCatalog = [
  { name: "Bandage", icon: "✚", type: "healing", value: 30, price: 18, category: "HEALING" },
  { name: "Health Potion", icon: "♜", type: "healing", value: 55, price: 48, category: "POTION" },
  { name: "Damage Potion", icon: "♦", type: "potion", value: 1.5, price: 42, category: "POTION" },
  { name: "Ration", icon: "◒", type: "food", value: 32, price: 12, category: "FOOD" },
  { name: "Hatchet", icon: "⚒", type: "weapon", damage: 35, durability: 80, price: 45, category: "WEAPON" },
  { name: "Short Bow", icon: "⌁", type: "weapon", ranged: "bow", damage: 28, durability: 70, price: 80, category: "WEAPON" },
  { name: "Crossbow", icon: "⊹", type: "weapon", ranged: "crossbow", damage: 48, durability: 100, price: 120, category: "WEAPON" },
  { name: "Sword", icon: "⚔", type: "weapon", damage: 65, durability: 120, price: 90, category: "WEAPON" },
  { name: "Explosive", icon: "✹", type: "explosive", damage: 100, durability: 1, price: 75, category: "WEAPON" },
  { name: "Bear Trap", icon: "⌑", type: "utility", durability: 1, price: 35, category: "TOOL" },
  { name: "Hook", icon: "↗", type: "utility", durability: 30, price: 55, category: "TOOL" },
  { name: "Cloth", icon: "▧", type: "material", price: 5, category: "MATERIAL" },
  { name: "Scrap Metal", icon: "⬡", type: "material", price: 8, category: "MATERIAL" },
  { name: "Copper", icon: "◈", type: "material", price: 12, category: "MATERIAL" },
  { name: "Wood", icon: "▤", type: "material", price: 4, category: "MATERIAL" },
  { name: "Cash", icon: "$", type: "cash", value: 50, category: "CURRENCY" },
  { name: "Cloth Cap", icon: "⌃", type: "armor", armorSlot: "head", defense: 5, durability: 60, price: 25, category: "ARMOR" },
  { name: "Cloth Tunic", icon: "▥", type: "armor", armorSlot: "body", defense: 8, durability: 80, price: 35, category: "ARMOR" },
  { name: "Cloth Leggings", icon: "▥", type: "armor", armorSlot: "legs", defense: 5, durability: 65, price: 30, category: "ARMOR" },
  { name: "Cloth Boots", icon: "▱", type: "armor", armorSlot: "feet", defense: 3, durability: 50, price: 20, category: "ARMOR" },
  { name: "Copper Helmet", icon: "⌂", type: "armor", armorSlot: "head", defense: 14, durability: 110, price: 90, category: "ARMOR" },
  { name: "Copper Chestplate", icon: "▣", type: "armor", armorSlot: "body", defense: 22, durability: 160, price: 130, category: "ARMOR" },
  { name: "Copper Leggings", icon: "▥", type: "armor", armorSlot: "legs", defense: 15, durability: 120, price: 110, category: "ARMOR" },
  { name: "Copper Boots", icon: "▱", type: "armor", armorSlot: "feet", defense: 9, durability: 95, price: 80, category: "ARMOR" },
  { name: "Small Backpack", icon: "▣", type: "backpack", capacity: 9, price: 50, category: "GEAR" },
  { name: "Backpack", icon: "▣", type: "backpack", capacity: 18, price: 100, category: "GEAR" },
  { name: "Large Backpack", icon: "▣", type: "backpack", capacity: 27, price: 180, category: "GEAR" },
  { name: "Bag of Holding", icon: "▣", type: "holding", capacity: 27, price: 0, category: "RARE" },
  { name: "Anvil", icon: "⌑", type: "anvil", durability: 1, price: 180, category: "RARE" },
  { name: "Safe Key", icon: "⚿", type: "key", price: 65, category: "KEY" },
  { name: "Vault Key", icon: "⚿", type: "key", price: 240, category: "RARE KEY" },
];

const keys = new Set();
const interactables = [];
const enemies = [];
const extractionPoints = [];
const worldContainers = [];
const extractionGroups = [];
const colliders = [];
const placedTraps = [];
const projectiles = [];
const containerLabelTextures = new Map();
let currentContainer = null;
let searchTimer = 0;
let searchOrigin = null;
let raidTime = 20 * 60;
let extractTime = 0;
let extracting = false;
let hudRefreshTimer = 0;
let toastTimeout = 0;
let gameOver = false;
let raidActive = false;
let raidMode = "normal";
let raidCash = 0;
let accountMode = "create";
let currentUsername = "";
let profile = null;
let sellSelection = null;
let activeBagPath = [];
let holdingOpen = false;
let raidQuestClaims = new Set();

const recipes = [
  { name: "Bandage", level: 1, cost: { Cloth: 2 }, output: "Bandage" },
  { name: "Ration", level: 1, cost: { Cloth: 1, Wood: 1 }, output: "Ration" },
  { name: "Hatchet", level: 1, cost: { Wood: 2, "Scrap Metal": 2 }, output: "Hatchet" },
  { name: "Cloth Cap", level: 1, cost: { Cloth: 3 }, output: "Cloth Cap" },
  { name: "Cloth Tunic", level: 1, cost: { Cloth: 5 }, output: "Cloth Tunic" },
  { name: "Cloth Leggings", level: 1, cost: { Cloth: 4 }, output: "Cloth Leggings" },
  { name: "Cloth Boots", level: 1, cost: { Cloth: 3 }, output: "Cloth Boots" },
  { name: "Bear Trap", level: 2, cost: { "Scrap Metal": 3, Copper: 1 }, output: "Bear Trap" },
  { name: "Hook", level: 2, cost: { Copper: 2, "Scrap Metal": 2 }, output: "Hook" },
  { name: "Health Potion", level: 2, cost: { Cloth: 2, Copper: 2 }, output: "Health Potion" },
  { name: "Sword", level: 2, cost: { Copper: 4, "Scrap Metal": 3 }, output: "Sword" },
  { name: "Short Bow", level: 2, cost: { Wood: 4, Cloth: 2 }, output: "Short Bow" },
  { name: "Backpack", level: 3, cost: { Cloth: 6, "Scrap Metal": 3 }, output: "Backpack" },
  { name: "Copper Helmet", level: 3, cost: { Copper: 5, "Scrap Metal": 2 }, output: "Copper Helmet" },
  { name: "Crossbow", level: 3, cost: { Wood: 5, Copper: 4, "Scrap Metal": 4 }, output: "Crossbow" },
  { name: "Explosive", level: 3, cost: { Copper: 3, "Scrap Metal": 4 }, output: "Explosive" },
  { name: "Copper Chestplate", level: 3, cost: { Copper: 9, "Scrap Metal": 5 }, output: "Copper Chestplate" },
  { name: "Copper Leggings", level: 3, cost: { Copper: 6, "Scrap Metal": 3 }, output: "Copper Leggings" },
  { name: "Copper Boots", level: 3, cost: { Copper: 4, "Scrap Metal": 2 }, output: "Copper Boots" },
  { name: "Damage Potion", level: 4, cost: { Cloth: 3, Copper: 4 }, output: "Damage Potion" },
  { name: "Small Backpack", level: 2, cost: { Cloth: 4, "Scrap Metal": 1 }, output: "Small Backpack" },
  { name: "Large Backpack", level: 5, cost: { Cloth: 8, "Scrap Metal": 6 }, output: "Large Backpack" },
];
const questDefinitions = [
  { id: "scavenge", name: "Scavenger's Due", description: "Search 3 containers.", target: 3, reward: 90 },
  { id: "extract", name: "Make It Back", description: "Successfully extract once.", target: 1, reward: 120 },
  { id: "hostile", name: "Among the Husks", description: "Defeat 2 hostiles.", target: 2, reward: 100 },
];
const shopItems = ["Bandage", "Ration", "Hatchet", "Small Backpack", "Backpack", "Safe Key"];

function makeItem(name, count = 1) {
  const template = itemCatalog.find((item) => item.name === name);
  if (!template) throw new Error(`Unknown item: ${name}`);
  const item = { ...template, count };
  if (item.durability !== undefined) item.currentDurability ??= item.durability;
  return item;
}

function createProfile(username) {
  const starterKit = [
    makeItem("Hatchet"), makeItem("Short Bow"), makeItem("Bear Trap"),
    makeItem("Ration", 5), makeItem("Bandage", 3),
    makeItem("Cloth Cap"), makeItem("Cloth Tunic"), makeItem("Cloth Leggings"), makeItem("Cloth Boots"),
    makeItem("Copper", 2), makeItem("Cloth", 4), makeItem("Wood", 3), makeItem("Scrap Metal", 2),
    makeItem("Small Backpack"),
  ];
  return {
    username,
    cash: 0,
    stash: starterKit,
    loadout: [],
    slotKinds: [...defaultSlotKinds],
    workbenchLevel: 1,
    hasAnvil: false,
    ownsHolding: false,
    holdingInventory: [],
    quests: Object.fromEntries(questDefinitions.map((quest) => [quest.id, { progress: 0, claimed: false }])),
    stats: { searches: 0, extracts: 0, kills: 0 },
    lastHostileDeployment: 0,
    upgrades: {},
  };
}

function normalizeProfile(saved, username) {
  const defaults = createProfile(username);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw new Error("Saved profile is invalid.");
  return {
    ...defaults,
    ...saved,
    username,
    cash: Number.isFinite(saved.cash) ? Math.max(0, saved.cash) : 0,
    stash: Array.isArray(saved.stash) ? saved.stash : defaults.stash,
    loadout: Array.isArray(saved.loadout) ? saved.loadout : [],
    slotKinds: Array.isArray(saved.slotKinds) && saved.slotKinds.length === 9
      ? saved.slotKinds.map((kind, index) => slotKindOptions.includes(kind) ? kind : defaults.slotKinds[index])
      : defaults.slotKinds,
    quests: { ...defaults.quests, ...(saved.quests ?? {}) },
    stats: { ...defaults.stats, ...(saved.stats ?? {}) },
    holdingInventory: Array.isArray(saved.holdingInventory) ? saved.holdingInventory : [],
    workbenchLevel: Number.isInteger(saved.workbenchLevel) ? Math.min(5, Math.max(1, saved.workbenchLevel)) : 1,
  };
}

function readUserIndex() {
  const raw = localStorage.getItem(usersKey);
  if (!raw) return Object.create(null);
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Local account index is invalid.");
  return Object.assign(Object.create(null), parsed);
}

function saveProfile() {
  if (!profile || !currentUsername) return;
  try {
    localStorage.setItem(`${saveKeyPrefix}${currentUsername}`, JSON.stringify(profile));
  } catch (reason) {
    console.error("Could not save the local profile.", reason);
    showToast("SAVE FAILED · CHECK BROWSER STORAGE");
    return false;
  }
  renderHideout();
  return true;
}

async function passwordHash(password, saltBytes) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: 210000 }, material, 256);
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) throw new Error("Stored account credentials are invalid.");
  return new Uint8Array(hex.match(/.{2}/g).map((part) => Number.parseInt(part, 16)));
}

function openHideout() {
  $("#account-screen").classList.add("hidden");
  $("#hideout-screen").classList.remove("hidden");
  $("#cave-button").classList.add("hidden");
  renderHideout();
}

async function authenticate(event) {
  event.preventDefault();
  const username = $("#account-username").value.trim();
  const normalized = username.toLocaleLowerCase();
  const password = $("#account-password").value;
  const error = $("#account-error");
  error.textContent = "";
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    error.textContent = "Use 3–24 letters, numbers, or underscores.";
    return;
  }
  if (password.length < 8) {
    error.textContent = "Password must be at least 8 characters.";
    return;
  }
  try {
    const users = readUserIndex();
    if (accountMode === "create") {
      if (Object.hasOwn(users, normalized)) {
        error.textContent = "That username already exists in this browser.";
        return;
      }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      users[normalized] = { salt: bytesToHex(salt), hash: await passwordHash(password, salt) };
      localStorage.setItem(usersKey, JSON.stringify(users));
      profile = createProfile(username);
      currentUsername = normalized;
      saveProfile();
    } else {
      const credentials = users[normalized];
      if (!credentials) {
        error.textContent = "No local profile found for that username.";
        return;
      }
      const hash = await passwordHash(password, hexToBytes(credentials.salt));
      if (hash !== credentials.hash) {
        error.textContent = "Incorrect username or password.";
        return;
      }
      const saved = localStorage.getItem(`${saveKeyPrefix}${normalized}`);
      if (!saved) {
        error.textContent = "The local save is missing and cannot be recovered in this browser.";
        return;
      }
      profile = normalizeProfile(JSON.parse(saved), username);
      currentUsername = normalized;
      profile.username = username;
      saveProfile();
    }
    $("#account-password").value = "";
    openHideout();
  } catch (reason) {
    error.textContent = reason instanceof Error ? reason.message : "Could not read the local profile.";
  }
}

function setAccountMode(mode) {
  accountMode = mode;
  const create = mode === "create";
  $("#account-title").textContent = create ? "Create your account" : "Welcome back";
  $("#account-submit").textContent = create ? "CREATE PROFILE" : "SIGN IN";
  $("#account-mode-button").textContent = create ? "Already have a profile? Sign in" : "Need a profile? Create one";
  $("#account-password").autocomplete = create ? "new-password" : "current-password";
  $("#account-error").textContent = "";
}

function selectBaseTab(tabId) {
  document.querySelectorAll(".base-tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === tabId));
  document.querySelectorAll(".base-panel").forEach((panel) => panel.classList.toggle("hidden", panel.id !== tabId));
  if (tabId !== "trader-panel") $("#sell-prompt").classList.add("hidden");
}

function stackLimit(item) { return item.type === "food" ? 100 : 10; }
function canStack(item) {
  return ["food", "healing", "potion", "material", "cash", "key"].includes(item.type)
    || (item.type === "utility" && item.name === "Bear Trap");
}
function sameStack(a, b) { return a.name === b.name && canStack(a) && canStack(b); }
function loadoutCapacity() {
  const backpack = profile.loadout.find((item) => item.type === "backpack" || item.type === "holding");
  return 7 + (backpack?.capacity ?? (profile.ownsHolding ? 27 : 9));
}
function isPack(item) { return item.type === "backpack" || item.type === "holding"; }
function canAddToLoadout(item) {
  const canMerge = canStack(item)
    && profile.loadout.some((entry) => sameStack(entry, item) && entry.count < stackLimit(item));
  return canMerge || profile.loadout.length < loadoutCapacity();
}
function addToLoadout(item) {
  const existing = canStack(item) && profile.loadout.find((entry) => sameStack(entry, item) && entry.count < stackLimit(item));
  if (existing) existing.count += item.count;
  else profile.loadout.push({ ...item });
}

function addToHolding(item) {
  const pockets = ensureHoldingInventory(player.holdingItems);
  for (const pocket of pockets) {
    const stack = pocket.find((entry) => sameStack(entry, item) && entry.count < stackLimit(item));
    if (stack) {
      stack.count += item.count;
      profile.holdingInventory = pockets;
      return true;
    }
    if (pocket.length < 27) {
      pocket.push({ ...item });
      profile.holdingInventory = pockets;
      return true;
    }
  }
  return false;
}

function canAddToHolding(item) {
  return ensureHoldingInventory(player.holdingItems).some((pocket) => pocket.some((entry) => sameStack(entry, item) && entry.count < stackLimit(item)) || pocket.length < 27);
}

function ensureHoldingInventory(source = profile?.holdingInventory) {
  const saved = Array.isArray(source) ? source : [];
  const pockets = Array.from({ length: 27 }, (_, index) => Array.isArray(saved[index]) ? saved[index] : []);
  player.holdingItems = pockets;
  if (profile) profile.holdingInventory = pockets;
  return pockets;
}

function transferFromHolding(pocket, index) {
  const item = pocket[index];
  if (!item) return false;
  let remaining = item.count ?? 1;
  const total = remaining;
  if (canStack(item)) {
    for (const existing of player.items.filter((entry) => sameStack(entry, item) && entry.count < stackLimit(item))) {
      const amount = Math.min(remaining, stackLimit(item) - existing.count);
      existing.count += amount;
      remaining -= amount;
      if (remaining === 0) break;
    }
    while (remaining > 0 && player.items.length < backpackCapacity()) {
      const amount = Math.min(remaining, stackLimit(item));
      player.items.push({ ...item, count: amount });
      remaining -= amount;
    }
  } else if (player.items.length < backpackCapacity()) {
    player.items.push({ ...item, count: 1 });
    remaining = 0;
  }
  if (remaining === total) return false;
  if (remaining === 0) pocket.splice(index, 1);
  else item.count = remaining;
  profile.holdingInventory = player.holdingItems;
  return true;
}

function takeOne(collection, index) {
  const item = collection[index];
  if (!item) return null;
  const one = { ...item, count: 1 };
  if (item.count > 1) item.count -= 1;
  else collection.splice(index, 1);
  return one;
}

function storeInStash(item) {
  let remaining = item.count;
  if (canStack(item)) {
    for (const existing of profile.stash.filter((entry) => sameStack(entry, item) && entry.count < stackLimit(item))) {
      const amount = Math.min(remaining, stackLimit(item) - existing.count);
      existing.count += amount;
      remaining -= amount;
      if (remaining === 0) return;
    }
    while (remaining > 0) {
      const amount = Math.min(remaining, stackLimit(item));
      profile.stash.push({ ...item, count: amount });
      remaining -= amount;
    }
    return;
  }
  profile.stash.push({ ...item });
}

function renderBaseItem(item, actions) {
  const row = document.createElement("div");
  row.className = "base-item";
  const main = document.createElement("div");
  main.className = "base-item-main";
  const title = document.createElement("strong");
  title.textContent = `${item.icon ?? "·"} ${item.name}${item.count > 1 ? ` ×${item.count}` : ""}`;
  const details = document.createElement("small");
  details.textContent = [item.category, item.currentDurability !== undefined ? `${item.currentDurability}/${item.durability} DUR` : "", item.upgrades?.length ? item.upgrades.join(", ") : ""].filter(Boolean).join(" · ");
  main.append(title, details);
  const actionBox = document.createElement("div");
  actionBox.className = "base-item-actions";
  for (const action of actions) {
    const button = document.createElement("button");
    button.textContent = action.label;
    button.disabled = Boolean(action.disabled);
    button.addEventListener("click", action.onClick);
    actionBox.append(button);
  }
  row.append(main, actionBox);
  return row;
}

function renderHideout() {
  if (!profile) return;
  $("#profile-name").textContent = profile.username;
  $("#wallet-value").textContent = `$${Math.floor(profile.cash).toLocaleString()}`;
  $("#stash-count").textContent = `${profile.stash.reduce((sum, item) => sum + item.count, 0)} ITEMS`;
  $("#loadout-count").textContent = `${profile.loadout.length} SLOTS · ${loadoutCapacity()} MAX`;

  const stashList = $("#stash-list");
  stashList.innerHTML = "";
  if (!profile.stash.length) stashList.innerHTML = '<div class="empty-state">Your stash is empty. Bring something home.</div>';
  profile.stash.forEach((item, index) => {
    const packButton = {
      label: "PACK",
      disabled: !canAddToLoadout(item)
        || (isPack(item) && profile.loadout.some((entry) => isPack(entry))),
      onClick: () => {
        if (isPack(item) && profile.loadout.some((entry) => isPack(entry))) return showToast("ONLY ONE BACKPACK CAN BE PACKED");
        if (!canAddToLoadout(item)) return showToast("LOADOUT FULL");
        const one = takeOne(profile.stash, index);
        if (one) addToLoadout(one);
        saveProfile();
        renderHideout();
      },
    };
    stashList.append(renderBaseItem(item, [packButton]));
  });

  const loadoutList = $("#loadout-list");
  loadoutList.innerHTML = "";
  if (!profile.loadout.length) loadoutList.innerHTML = '<div class="empty-state">Select gear from your stash. Starter equipment is waiting in storage.</div>';
  profile.loadout.forEach((item, index) => {
    loadoutList.append(renderBaseItem(item, [{
      label: "UNPACK",
      disabled: isPack(item)
        && profile.loadout.length - 1 > 7 + (profile.ownsHolding ? 27 : 9),
      onClick: () => {
        if (isPack(item)
          && profile.loadout.length - 1 > 7 + (profile.ownsHolding ? 27 : 9)) return;
        storeInStash(item);
        profile.loadout.splice(index, 1);
        saveProfile();
        renderHideout();
      },
    }]));
  });
  updateHostileControl();
  renderWorkbench();
  renderTrader();
  renderQuests();
  renderSlotSettings();
}

function updateHostileControl() {
  if (!profile) return;
  const cooldown = Math.max(0, profile.lastHostileDeployment + 7.5 * 60 * 1000 - Date.now());
  const remainingSeconds = Math.ceil(cooldown / 1000);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const button = document.querySelector('[data-mode="hostile"]');
  button.disabled = cooldown > 0;
  $("#hostile-cooldown").textContent = cooldown
    ? `Hostile deployment available in ${minutes}m ${seconds}s`
    : "Hostile deployment is ready.";
}

window.setInterval(updateHostileControl, 1000);

function renderWorkbench() {
  $("#workbench-level").textContent = `LEVEL ${profile.workbenchLevel}`;
  const nextLevel = profile.workbenchLevel + 1;
  const cost = nextLevel === 2 ? { "Scrap Metal": 4, Copper: 2 }
    : nextLevel === 3 ? { "Scrap Metal": 8, Copper: 6 }
      : nextLevel === 4 ? { "Scrap Metal": 12, Copper: 10 }
        : { "Scrap Metal": 20, Copper: 15 };
  const costText = Object.entries(cost).map(([name, count]) => `${count} ${name}`).join(" + ");
  $("#bench-upgrade-copy").textContent = profile.workbenchLevel >= 5 ? "Maximum level reached." : `Donate ${costText} to unlock more recipes.`;
  $("#upgrade-bench-button").textContent = profile.workbenchLevel >= 5 ? "MAX LEVEL" : `UPGRADE · ${costText}`;
  $("#upgrade-bench-button").disabled = profile.workbenchLevel >= 5 || !hasMaterials(profile.stash, cost);
  $("#upgrade-bench-button").onclick = upgradeWorkbench;

  const list = $("#recipe-list");
  list.innerHTML = "";
  for (const recipe of recipes) {
    const unlocked = recipe.level <= profile.workbenchLevel;
    const ingredientText = Object.entries(recipe.cost).map(([name, count]) => `${count} ${name}`).join(" + ");
    const ready = unlocked && hasMaterials(profile.stash, recipe.cost);
    const card = document.createElement("div");
    card.className = "recipe-card";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = unlocked ? recipe.name : `LOCKED · ${recipe.name}`;
    const ingredients = document.createElement("small");
    ingredients.textContent = unlocked ? ingredientText : `Requires workbench level ${recipe.level}`;
    info.append(title, ingredients);
    const button = document.createElement("button");
    button.textContent = unlocked ? "CRAFT" : "LOCKED";
    button.disabled = !ready;
    button.addEventListener("click", () => craftRecipe(recipe));
    card.append(info, button);
    list.append(card);
  }
  $("#anvil-button").textContent = profile.hasAnvil ? "INSTALLED" : "INSTALL ANVIL";
  $("#anvil-button").disabled = profile.hasAnvil || !profile.stash.some((item) => item.type === "anvil");
  $("#anvil-button").onclick = installAnvil;
  $("#anvil-copy").textContent = profile.hasAnvil ? "Installed. Merge durability and combine rare upgrades." : "Find and extract an actual anvil to unlock durable repairs and item upgrades.";
  $("#anvil-list").classList.toggle("hidden", !profile.hasAnvil);
  if (profile.hasAnvil) renderAnvilRecipes();
}

function hasMaterials(items, requirements) {
  return Object.entries(requirements).every(([name, count]) => items.filter((item) => item.name === name).reduce((sum, item) => sum + item.count, 0) >= count);
}

function consumeMaterials(items, requirements) {
  for (const [name, amount] of Object.entries(requirements)) {
    let remaining = amount;
    for (let index = items.length - 1; index >= 0 && remaining > 0; index -= 1) {
      if (items[index].name !== name) continue;
      const taken = Math.min(remaining, items[index].count);
      items[index].count -= taken;
      remaining -= taken;
      if (items[index].count === 0) items.splice(index, 1);
    }
  }
}

function upgradeWorkbench() {
  if (profile.workbenchLevel >= 5) return;
  const next = profile.workbenchLevel + 1;
  const cost = next === 2 ? { "Scrap Metal": 4, Copper: 2 }
    : next === 3 ? { "Scrap Metal": 8, Copper: 6 }
      : next === 4 ? { "Scrap Metal": 12, Copper: 10 }
        : { "Scrap Metal": 20, Copper: 15 };
  if (!hasMaterials(profile.stash, cost)) return;
  consumeMaterials(profile.stash, cost);
  profile.workbenchLevel = next;
  showToast(`WORKBENCH LEVEL ${next}`);
  saveProfile();
  renderHideout();
}

function craftRecipe(recipe) {
  if (recipe.level > profile.workbenchLevel || !hasMaterials(profile.stash, recipe.cost)) return;
  consumeMaterials(profile.stash, recipe.cost);
  storeInStash(makeItem(recipe.output));
  showToast(`${recipe.output.toUpperCase()} CRAFTED`);
  saveProfile();
  renderHideout();
}

function installAnvil() {
  if (profile.hasAnvil) return;
  const index = profile.stash.findIndex((item) => item.type === "anvil");
  if (index < 0) return;
  takeOne(profile.stash, index);
  profile.hasAnvil = true;
  showToast("ANVIL INSTALLED");
  saveProfile();
  renderHideout();
}

function renderAnvilRecipes() {
  const list = $("#anvil-list");
  list.innerHTML = "";
  const used = new Set();
  profile.stash.forEach((item, index) => {
    const mergeable = item.type === "weapon" || item.type === "armor" || item.name === "Hook";
    if (!mergeable || item.currentDurability === undefined || used.has(index)) return;
    const duplicateIndex = profile.stash.findIndex((other, otherIndex) =>
      otherIndex !== index && other.name === item.name && other.currentDurability !== undefined);
    if (duplicateIndex < 0) return;
    used.add(index);
    used.add(duplicateIndex);
    const duplicate = profile.stash[duplicateIndex];
    list.append(renderBaseItem(item, [{
      label: "MERGE",
      onClick: () => {
        const target = profile.stash[index];
        const source = profile.stash[duplicateIndex];
        target.currentDurability = Math.min(target.durability, target.currentDurability + source.currentDurability);
        target.upgrades = [...new Set([...(target.upgrades ?? []), ...(source.upgrades ?? [])])];
        profile.stash.splice(duplicateIndex, 1);
        saveProfile();
        renderHideout();
      },
    }]));
  });
  if (!list.children.length) list.innerHTML = '<div class="empty-state">Extract duplicate weapons or armor with low durability to merge them here.</div>';
}

function renderTrader() {
  const shop = $("#shop-list");
  shop.innerHTML = "";
  for (const name of shopItems) {
    const item = makeItem(name);
    shop.append(renderBaseItem(item, [{
      label: `BUY $${item.price}`,
      disabled: profile.cash < item.price,
      onClick: () => {
        if (profile.cash < item.price) return;
        profile.cash -= item.price;
        storeInStash(makeItem(name));
        saveProfile();
        renderHideout();
      },
    }]));
  }
  const scrappy = $("#scrappy-list");
  scrappy.innerHTML = "";
  if (!profile.stash.length) scrappy.innerHTML = '<div class="empty-state">Nothing to sell. Bring loot back from a raid.</div>';
  profile.stash.forEach((item, index) => {
    scrappy.append(renderBaseItem(item, [{
      label: "ASK PRICE",
      onClick: () => offerToScrappy(index),
    }]));
  });
}

function offerToScrappy(index) {
  const item = profile.stash[index];
  if (!item) return;
  sellSelection = { item, index };
  const offer = Math.floor((item.price ?? 0) * item.count);
  const prompt = $("#sell-prompt");
  prompt.classList.remove("hidden");
  prompt.replaceChildren();
  const message = document.createElement("div");
  message.textContent = item.type === "holding" ? "Scrappy won't buy a Bag of Holding. It stays yours." : `Scrappy offers $${offer} for ${item.count > 1 ? `${item.count}× ` : ""}${item.name}. Sell or keep it?`;
  prompt.append(message);
  const actions = document.createElement("div");
  actions.className = "base-item-actions";
  if (item.type !== "holding") {
    const sell = document.createElement("button");
    sell.textContent = `SELL · $${offer}`;
    sell.addEventListener("click", () => {
      if (profile.stash[index] !== item) return;
      profile.cash += offer;
      profile.stash.splice(index, 1);
      sellSelection = null;
      prompt.classList.add("hidden");
      saveProfile();
      renderHideout();
    });
    actions.append(sell);
  }
  const keep = document.createElement("button");
  keep.textContent = "KEEP";
  keep.addEventListener("click", () => {
    sellSelection = null;
    prompt.classList.add("hidden");
  });
  actions.append(keep);
  prompt.append(actions);
}

function renderQuests() {
  const list = $("#quest-list");
  list.innerHTML = "";
  for (const quest of questDefinitions) {
    const state = profile.quests[quest.id] ?? { progress: 0, claimed: false };
    const item = { name: quest.name, icon: "⚑", category: quest.description, count: 1 };
    const claimed = state.claimed;
    const complete = state.progress >= quest.target;
    list.append(renderBaseItem(item, [{
      label: claimed ? "CLAIMED" : complete ? `CLAIM $${quest.reward}` : `${Math.min(state.progress, quest.target)}/${quest.target}`,
      disabled: !complete || claimed,
      onClick: () => {
        if (state.claimed || state.progress < quest.target) return;
        state.claimed = true;
        profile.cash += quest.reward;
        saveProfile();
        showToast(`QUEST REWARD · $${quest.reward}`);
        renderHideout();
      },
    }]));
  }
}

function progressQuest(id, amount = 1) {
  const quest = questDefinitions.find((entry) => entry.id === id);
  if (!quest || !profile) return;
  const state = profile.quests[id] ??= { progress: 0, claimed: false };
  state.progress = Math.min(quest.target, state.progress + amount);
  if (raidActive && !$("#field-quest-screen").classList.contains("hidden")) renderFieldQuests();
}

function claimQuest(quest) {
  const state = profile.quests[quest.id];
  if (!state || state.claimed || raidQuestClaims.has(quest.id) || state.progress < quest.target) return;
  if (raidActive) {
    raidQuestClaims.add(quest.id);
    raidCash += quest.reward;
    $("#raid-cash").textContent = `+$${raidCash}`;
  } else {
    state.claimed = true;
    profile.cash += quest.reward;
  }
  showToast(`QUEST REWARD · $${quest.reward}`);
  saveProfile();
  if (raidActive) renderFieldQuests();
}

function renderFieldQuests() {
  const list = $("#field-quest-list");
  list.innerHTML = "";
  for (const quest of questDefinitions) {
    const state = profile.quests[quest.id] ?? { progress: 0, claimed: false };
    const item = { name: quest.name, icon: "⚑", category: quest.description, count: 1 };
    const complete = state.progress >= quest.target;
    const claimedInRaid = raidQuestClaims.has(quest.id);
    list.append(renderBaseItem(item, [{
      label: state.claimed || claimedInRaid ? "CLAIMED · EXTRACT" : complete ? `CLAIM $${quest.reward}` : `${state.progress}/${quest.target}`,
      disabled: !complete || state.claimed || claimedInRaid,
      onClick: () => claimQuest(quest),
    }]));
  }
}

function renderSlotSettings() {
  const host = $("#slot-settings");
  host.innerHTML = "";
  for (let index = 0; index < 9; index += 1) {
    const row = document.createElement("label");
    row.className = "slot-setting";
    const title = document.createElement("span");
    title.textContent = `SLOT ${index + 1}`;
    const select = document.createElement("select");
    select.dataset.slot = `${index}`;
    for (const kind of slotKindOptions) {
      const option = document.createElement("option");
      option.value = kind;
      option.textContent = kind.toUpperCase();
      option.selected = (profile.slotKinds?.[index] ?? defaultSlotKinds[index]) === kind;
      select.append(option);
    }
    row.append(title, select);
    host.append(row);
  }
}

$("#save-settings-button").addEventListener("click", () => {
  profile.slotKinds = [...document.querySelectorAll(".slot-setting select")].map((select) => select.value);
  saveProfile();
  showToast("QUICK-SLOT LAYOUT SAVED");
});

$("#account-form").addEventListener("submit", authenticate);
$("#account-mode-button").addEventListener("click", () => setAccountMode(accountMode === "create" ? "login" : "create"));
$("#signout-button").addEventListener("click", () => {
  profile = null;
  currentUsername = "";
  $("#hideout-screen").classList.add("hidden");
  $("#account-screen").classList.remove("hidden");
  $("#cave-button").classList.add("hidden");
  setAccountMode("login");
});
$("#cave-button").addEventListener("click", openHideout);
document.querySelectorAll(".base-tab").forEach((button) => {
  button.addEventListener("click", () => selectBaseTab(button.dataset.tab));
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

scene.add(new THREE.HemisphereLight("#dce4c9", "#343b2d", 1.55));
const sun = new THREE.DirectionalLight("#fff1d2", 2.5);
sun.position.set(-25, 45, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -55;
sun.shadow.camera.right = 55;
sun.shadow.camera.top = 55;
sun.shadow.camera.bottom = -55;
scene.add(sun);

function createSurfaceTexture(kind, repeatX, repeatY) {
  const palettes = {
    ground: { base: "#637054", dark: "#354331", light: "#929570" },
    wood: { base: "#d0b38b", dark: "#5e432d", light: "#f0d7a8" },
    metal: { base: "#c5cabb", dark: "#566057", light: "#edf0de" },
    fabric: { base: "#c4bba3", dark: "#635a49", light: "#e9dfc8" },
    concrete: { base: "#d2d0c0", dark: "#6d7365", light: "#f2edde" },
  };
  const palette = palettes[kind];
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create procedural surface texture.");
  context.fillStyle = palette.base;
  context.fillRect(0, 0, canvas.width, canvas.height);

  let seed = kind.length * 7919;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const markCount = kind === "ground" ? 1100 : 520;
  for (let index = 0; index < markCount; index += 1) {
    const size = kind === "wood" ? 1 + random() * 18 : 1 + random() * 4;
    context.globalAlpha = 0.08 + random() * 0.22;
    context.fillStyle = random() < 0.55 ? palette.dark : palette.light;
    if (kind === "concrete" && index % 4 === 0) {
      context.beginPath();
      context.ellipse(random() * 256, random() * 256, 2 + random() * 12, 1 + random() * 7, random(), 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillRect(random() * 256, random() * 256, size, kind === "wood" ? 1 + random() * 2 : size);
    }
  }
  if (kind === "metal") {
    for (let index = 0; index < 36; index += 1) {
      const x = random() * 256;
      const y = random() * 256;
      context.globalAlpha = 0.28;
      context.strokeStyle = palette.dark;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + 3 + random() * 16, y - 2 - random() * 5);
      context.stroke();
    }
  } else if (kind === "fabric") {
    context.globalAlpha = 0.12;
    context.strokeStyle = palette.dark;
    context.lineWidth = 1;
    for (let offset = 0; offset < 256; offset += 8) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset, 256);
      context.moveTo(0, offset);
      context.lineTo(256, offset);
      context.stroke();
    }
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}

const surfaceTextures = {
  ground: createSurfaceTexture("ground", 10, 10),
  wood: createSurfaceTexture("wood", 1.5, 1.5),
  metal: createSurfaceTexture("metal", 1.5, 1.5),
  fabric: createSurfaceTexture("fabric", 2, 2),
  concrete: createSurfaceTexture("concrete", 2, 2),
};

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(world.size, world.size),
  new THREE.MeshStandardMaterial({ map: surfaceTextures.ground, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const playerAvatar = new THREE.Group();
scene.add(playerAvatar);
playerAvatar.visible = false;
const avatarSkin = new THREE.MeshStandardMaterial({ color: "#b28c6b", roughness: 1 });
const avatarCloth = new THREE.MeshStandardMaterial({ color: "#536347", roughness: 0.95 });
const avatarDark = new THREE.MeshStandardMaterial({ color: "#34372d", roughness: 0.95 });
const avatarGear = new THREE.Group();
const mainHandModel = new THREE.Group();
const offHandModel = new THREE.Group();
playerAvatar.add(avatarGear);
camera.add(mainHandModel, offHandModel);
for (const [geometry, material, x, y, z] of [
  [new THREE.BoxGeometry(0.58, 0.84, 0.34), avatarCloth, 0, 1.18, 0],
  [new THREE.BoxGeometry(0.34, 0.37, 0.34), avatarSkin, 0, 1.84, 0],
  [new THREE.BoxGeometry(0.2, 0.65, 0.25), avatarCloth, -0.39, 1.17, 0],
  [new THREE.BoxGeometry(0.2, 0.65, 0.25), avatarCloth, 0.39, 1.17, 0],
  [new THREE.BoxGeometry(0.23, 0.66, 0.27), avatarDark, -0.16, 0.45, 0],
  [new THREE.BoxGeometry(0.23, 0.66, 0.27), avatarDark, 0.16, 0.45, 0],
]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  playerAvatar.add(mesh);
}

function refreshPlayerAppearance() {
  for (const child of [...avatarGear.children]) {
    avatarGear.remove(child);
    child.geometry.dispose();
    child.material.dispose();
  }
  const gearSpecs = [
    ["head", 0.42, 0.28, 0.4, 0, 1.89, 0],
    ["body", 0.65, 0.86, 0.4, 0, 1.2, -0.015],
    ["legs", 0.25, 0.66, 0.3, -0.16, 0.46, 0],
    ["legs", 0.25, 0.66, 0.3, 0.16, 0.46, 0],
    ["feet", 0.3, 0.2, 0.42, -0.16, 0.1, -0.04],
    ["feet", 0.3, 0.2, 0.42, 0.16, 0.1, -0.04],
  ];
  for (const [slot, width, height, depth, x, y, z] of gearSpecs) {
    const item = player.armor[slot];
    if (!item || item.currentDurability <= 0) continue;
    const metal = item.name.toLowerCase().includes("copper");
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color: metal ? "#9b7955" : "#899175", metalness: metal ? 0.4 : 0.02, roughness: 0.75 }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    avatarGear.add(mesh);
  }
  refreshHeldItems();
}

function refreshHeldItems() {
  for (const group of [mainHandModel, offHandModel]) {
    for (const child of [...group.children]) {
      group.remove(child);
      child.geometry.dispose();
      child.material.dispose();
    }
  }
  const mainItem = slots[player.activeSlot]?.item;
  const addHeld = (group, item) => {
    if (!item) return;
    if (item.ranged === "bow") {
      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.42, -0.18),
        new THREE.Vector3(0.12, -0.27, -0.14),
        new THREE.Vector3(0.16, 0, -0.11),
        new THREE.Vector3(0.12, 0.27, -0.14),
        new THREE.Vector3(0, 0.42, -0.18),
      ]);
      const bow = new THREE.Mesh(
        new THREE.TubeGeometry(bowCurve, 20, 0.022, 7, false),
        new THREE.MeshStandardMaterial({ color: "#76502f", roughness: 0.78 }),
      );
      const bowStringGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.4, -0.18),
        new THREE.Vector3(0, 0.4, -0.18),
      ]);
      const bowString = new THREE.Line(bowStringGeometry, new THREE.LineBasicMaterial({ color: "#d0c8a9" }));
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 0.17, 8),
        new THREE.MeshStandardMaterial({ color: "#493828", roughness: 0.82 }),
      );
      group.add(bow, bowString, grip);
      grip.position.set(0.02, 0, -0.1);
    } else if (item.ranged === "crossbow") {
      const stock = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.13, 0.5),
        new THREE.MeshStandardMaterial({ color: "#55432e", roughness: 0.8 }),
      );
      const limbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.4, 0.13, -0.18),
        new THREE.Vector3(-0.2, 0.23, -0.18),
        new THREE.Vector3(0, 0.25, -0.18),
        new THREE.Vector3(0.2, 0.23, -0.18),
        new THREE.Vector3(0.4, 0.13, -0.18),
      ]);
      const limbs = new THREE.Mesh(
        new THREE.TubeGeometry(limbCurve, 16, 0.035, 6, false),
        new THREE.MeshStandardMaterial({ color: "#6d7774", metalness: 0.45, roughness: 0.58 }),
      );
      const stringGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.39, 0.13, -0.18),
        new THREE.Vector3(0.39, 0.13, -0.18),
      ]);
      const string = new THREE.Line(stringGeometry, new THREE.LineBasicMaterial({ color: "#d0c8a9" }));
      stock.position.set(0, 0.04, -0.12);
      group.add(stock, limbs, string);
    } else if (item.type === "weapon") {
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.07, 0.45),
        new THREE.MeshStandardMaterial({ color: "#493828", roughness: 0.82 }),
      );
      handle.position.set(0, -0.07, 0);
      group.add(handle);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, item.name === "Hatchet" ? 0.34 : 0.82, 0.06), new THREE.MeshStandardMaterial({ color: "#9b9d8c", metalness: 0.55, roughness: 0.45 }));
      blade.position.set(0.03, 0.32, -0.15);
      group.add(blade);
    } else {
      const held = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: "#c0ad7b" }));
      held.position.set(0, 0.13, -0.1);
      group.add(held);
    }
  };
  mainHandModel.position.set(mainItem?.ranged ? 0.36 : 0.42, mainItem?.ranged ? -0.3 : -0.34, mainItem?.ranged ? -0.9 : -0.72);
  offHandModel.position.set(player.offhand?.ranged ? -0.36 : -0.42, player.offhand?.ranged ? -0.3 : -0.34, player.offhand?.ranged ? -0.9 : -0.72);
  mainHandModel.scale.setScalar(mainItem?.ranged ? 0.72 : 1);
  offHandModel.scale.setScalar(player.offhand?.ranged ? 0.72 : 1);
  mainHandModel.visible = raidActive && Boolean(mainItem);
  offHandModel.visible = raidActive && Boolean(player.offhand);
  addHeld(mainHandModel, mainItem);
  addHeld(offHandModel, player.offhand);
}

function box(x, y, z, width, height, depth, color, options = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.92,
    ...(options.texture ? { map: surfaceTextures[options.texture] } : {}),
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material,
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (options.rotation) mesh.rotation.y = options.rotation;
  scene.add(mesh);
  if (options.collidable) colliders.push({ x, z, halfWidth: width / 2, halfDepth: depth / 2, mesh });
  return mesh;
}

function cylinder(x, y, z, radiusTop, radiusBottom, height, color, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 7),
    new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 1,
      ...(options.texture ? { map: surfaceTextures[options.texture] } : {}),
    }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addTree(x, z, scale = 1) {
  const trunk = cylinder(x, 1.3 * scale, z, 0.2 * scale, 0.34 * scale, 2.6 * scale, "#76593d", { texture: "wood" });
  colliders.push({ x, z, halfWidth: 0.28 * scale, halfDepth: 0.28 * scale, mesh: trunk });
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.5 * scale, 3.4 * scale, 7),
    new THREE.MeshStandardMaterial({ color: "#354435", roughness: 1 }),
  );
  canopy.position.set(x, 3 * scale, z);
  canopy.castShadow = true;
  scene.add(canopy);
}

function addBuilding(x, z, width, depth, color) {
  const wall = 0.36;
  const doorWidth = 1.8;
  box(x, 0.12, z, width, 0.24, depth, "#484b3d", { texture: "concrete" });
  box(x, 1.8, z - depth / 2, width, 3.6, wall, color, { collidable: true, texture: "concrete" });
  box(x - width / 2 + wall / 2, 1.8, z, wall, 3.6, depth, color, { collidable: true, texture: "concrete" });
  box(x + width / 2 - wall / 2, 1.8, z, wall, 3.6, depth, color, { collidable: true, texture: "concrete" });
  const frontZ = z + depth / 2;
  const frontPiece = (width - doorWidth) / 2;
  box(x - (doorWidth + frontPiece) / 2, 1.8, frontZ, frontPiece, 3.6, wall, color, { collidable: true, texture: "concrete" });
  box(x + (doorWidth + frontPiece) / 2, 1.8, frontZ, frontPiece, 3.6, wall, color, { collidable: true, texture: "concrete" });
  box(x, 3.25, frontZ, doorWidth, 0.7, wall, color, { collidable: true, texture: "concrete" });
  box(x, 3.75, z, width + 0.8, 0.35, depth + 0.8, "#393d31", { texture: "wood" });
  const windowMaterial = new THREE.MeshStandardMaterial({ color: "#555640", roughness: 0.4 });
  for (const side of [-1, 1]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.07), windowMaterial);
    window.position.set(x + side * width * 0.32, 2.2, frontZ + 0.03);
    scene.add(window);
  }
}

function containerPart(group, geometry, material, x, y, z, castShadow = false) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  group.add(mesh);
  return mesh;
}

function containerLabelTexture(text, background) {
  const cacheKey = `${text}:${background}`;
  if (containerLabelTextures.has(cacheKey)) return containerLabelTextures.get(cacheKey);
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create container label texture.");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#182019";
  context.lineWidth = 10;
  context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  context.fillStyle = "#182019";
  context.font = "800 54px monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  containerLabelTextures.set(cacheKey, texture);
  return texture;
}

function addContainer(x, z, name, duration, color, lootCount) {
  const lowerName = name.toLowerCase();
  const isBarrel = lowerName.includes("barrel");
  const isDuffel = lowerName.includes("duffel");
  const isSafe = lowerName.includes("safe");
  const isMedical = lowerName.includes("med");
  const isMilitary = lowerName.includes("military");
  const isToolbox = lowerName.includes("tool");
  const textureKind = isDuffel ? "fabric" : isBarrel || (!isSafe && !isMilitary && !isToolbox) ? "wood" : "metal";
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    map: surfaceTextures[textureKind],
    metalness: textureKind === "metal" ? 0.42 : 0.02,
    roughness: textureKind === "metal" ? 0.68 : 0.9,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: isMedical ? "#b9bca9" : "#353d35",
    map: surfaceTextures.metal,
    metalness: 0.55,
    roughness: 0.58,
  });
  const lidMaterial = new THREE.MeshStandardMaterial({
    color: isBarrel || isDuffel ? color : "#626a58",
    map: surfaceTextures[textureKind],
    roughness: 0.8,
  });
  const labelText = isSafe ? (lowerName.includes("vault") ? "VAULT" : "SAFE")
    : isMedical ? "MED" : isMilitary ? "MIL" : isToolbox ? "TOOLS" : isDuffel ? "GEAR" : isBarrel ? "SUPPLY" : "CRATE";
  const labelMaterial = new THREE.MeshStandardMaterial({
    map: containerLabelTexture(labelText, isMedical ? "#efb3a5" : "#c5d0ac"),
    roughness: 0.85,
  });
  let lid;
  let halfWidth;
  let halfDepth;
  let labelZ;

  if (isBarrel) {
    containerPart(root, new THREE.CylinderGeometry(0.54, 0.61, 0.96, 14), bodyMaterial, 0, 0.56, 0, true);
    lid = containerPart(root, new THREE.CylinderGeometry(0.55, 0.55, 0.1, 14), lidMaterial, 0, 1.08, 0, true);
    for (const y of [0.3, 0.78]) {
      const band = containerPart(root, new THREE.TorusGeometry(y < 0.5 ? 0.585 : 0.55, 0.035, 6, 18), trimMaterial, 0, y, 0);
      band.rotation.x = Math.PI / 2;
    }
    halfWidth = 0.62;
    halfDepth = 0.62;
    labelZ = 0.59;
  } else if (isDuffel) {
    const body = containerPart(root, new THREE.CapsuleGeometry(0.34, 0.72, 4, 10), bodyMaterial, 0, 0.48, 0, true);
    body.rotation.z = Math.PI / 2;
    lid = containerPart(root, new THREE.BoxGeometry(0.78, 0.075, 0.08), trimMaterial, 0, 0.75, 0);
    for (const xOffset of [-0.3, 0.3]) {
      containerPart(root, new THREE.BoxGeometry(0.08, 0.55, 0.72), trimMaterial, xOffset, 0.49, 0);
    }
    halfWidth = 0.8;
    halfDepth = 0.4;
    labelZ = 0.37;
  } else if (isSafe) {
    containerPart(root, new THREE.BoxGeometry(1.25, 1.12, 0.98), bodyMaterial, 0, 0.59, 0, true);
    lid = containerPart(root, new THREE.BoxGeometry(1.04, 0.9, 0.065), lidMaterial, 0, 0.59, 0.525, true);
    const dial = containerPart(root, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), trimMaterial, 0.2, 0.62, 0.59);
    dial.rotation.x = Math.PI / 2;
    containerPart(root, new THREE.BoxGeometry(0.24, 0.045, 0.035), trimMaterial, -0.12, 0.62, 0.59);
    for (const xOffset of [-0.42, 0.42]) {
      for (const yOffset of [-0.34, 0.34]) {
        containerPart(root, new THREE.SphereGeometry(0.035, 8, 6), trimMaterial, xOffset, 0.59 + yOffset, 0.57);
      }
    }
    halfWidth = 0.65;
    halfDepth = 0.52;
    labelZ = 0.57;
  } else {
    const width = isToolbox ? 1.45 : 1.35;
    const height = isToolbox ? 0.68 : 1.02;
    const depth = isToolbox ? 0.8 : 0.9;
    containerPart(root, new THREE.BoxGeometry(width, height, depth), bodyMaterial, 0, height / 2 + 0.04, 0, true);
    lid = containerPart(root, new THREE.BoxGeometry(width + 0.08, 0.13, depth + 0.08), lidMaterial, 0, height + 0.12, 0, true);
    for (const xOffset of [-width * 0.36, width * 0.36]) {
      containerPart(root, new THREE.BoxGeometry(0.08, height + 0.1, depth + 0.06), trimMaterial, xOffset, height / 2 + 0.04, 0);
    }
    if (isToolbox) {
      for (const xOffset of [-0.22, 0.22]) {
        containerPart(root, new THREE.BoxGeometry(0.07, 0.18, 0.07), trimMaterial, xOffset, height + 0.25, 0);
      }
      containerPart(root, new THREE.BoxGeometry(0.5, 0.07, 0.07), trimMaterial, 0, height + 0.34, 0);
    } else {
      containerPart(root, new THREE.BoxGeometry(0.16, height * 0.7, 0.06), trimMaterial, 0, height / 2 + 0.04, depth / 2 + 0.04);
    }
    halfWidth = width / 2 + 0.04;
    halfDepth = depth / 2 + 0.04;
    labelZ = depth / 2 + 0.045;
  }

  const label = containerPart(root, new THREE.BoxGeometry(0.56, 0.23, 0.035), labelMaterial, 0, 0.62, labelZ);
  if (isMedical) {
    const crossMaterial = new THREE.MeshStandardMaterial({ color: "#b63330", roughness: 0.62 });
    containerPart(root, new THREE.BoxGeometry(0.09, 0.36, 0.035), crossMaterial, -0.43, 0.62, labelZ);
    containerPart(root, new THREE.BoxGeometry(0.3, 0.09, 0.035), crossMaterial, -0.43, 0.62, labelZ);
  }

  const container = {
    mesh: root,
    name,
    duration,
    loot: Array.from({ length: lootCount }, () => ({ ...itemCatalog[Math.floor(Math.random() * itemCatalog.length)] })),
    searched: false,
    revealed: false,
    label,
    lid,
    requiresKey: isSafe,
    keyRequired: lowerName.includes("vault") ? "Vault Key" : "Safe Key",
    spawnChance: lowerName.includes("vault") ? 0.35 : isSafe ? 0.82 : 0.72,
  };
  root.userData.container = true;
  root.userData.data = container;
  scene.add(root);
  colliders.push({ x, z, halfWidth, halfDepth, mesh: root });
  interactables.push(root);
  worldContainers.push(container);
}

function addExtraction(x, z, side, vertical = false) {
  const gate = new THREE.Group();
  const makeGateBox = (width, height, depth, color, y, offsetZ = 0) => {
    const piece = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
    piece.position.set(0, y, offsetZ);
    piece.castShadow = true;
    piece.receiveShadow = true;
    gate.add(piece);
  };
  makeGateBox(6, 4, 0.55, "#62644d", 2);
  makeGateBox(6, 0.22, 0.16, "#c47665", 0.3, -side * 0.36);
  makeGateBox(6.4, 0.3, 0.9, "#3d4236", 3.7);
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.3, 0.15),
    new THREE.MeshStandardMaterial({ color: "#b7d77a", emissive: "#30401a", emissiveIntensity: 0.7 }),
  );
  marker.position.set(0, 2.4, -side * 0.4);
  gate.add(marker);
  gate.position.set(x, 0, z);
  if (vertical) gate.rotation.y = Math.PI / 2;
  scene.add(gate);
  extractionGroups.push(gate);
  extractionPoints.push(vertical
    ? new THREE.Vector3(x - Math.sign(x) * 4, 0, z)
    : new THREE.Vector3(x, 0, z - Math.sign(z) * 4));
}

function disposeObject3D(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material) materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

// Boundary walls and the two extraction gates are fixed for this prototype raid.
box(0, 2, -world.half, world.size, 4, 1, "#555c49", { texture: "concrete" });
box(0, 2, world.half, world.size, 4, 1, "#555c49", { texture: "concrete" });
box(-world.half, 2, 0, 1, 4, world.size, "#555c49", { texture: "concrete" });
box(world.half, 2, 0, 1, 4, world.size, "#555c49", { texture: "concrete" });
addExtraction(-37, -world.half + 0.5, 1);
addExtraction(37, -world.half + 0.5, 1);

addBuilding(-21, -11, 12, 10, "#60634f");
addBuilding(13, -20, 13, 9, "#6a654f");
addBuilding(22, 14, 11, 12, "#595e4d");
addBuilding(-14, 18, 14, 10, "#655c48");
addContainer(-27, 4, "Medical Crate", 4, "#536347", 3);
addContainer(-5, -2, "Supply Barrel", 2.5, "#765a3e", 2);
addContainer(8, 10, "Toolbox", 3, "#687050", 3);
addContainer(29, -7, "Military Crate", 5, "#4c5745", 4);
addContainer(1, 29, "Duffel Bag", 3, "#625845", 2);
addContainer(-17, -11, "Medcrate", 4, "#536347", 3);
addContainer(11, -18, "Locked Safe", 8, "#646052", 3);
addContainer(16, -18, "Vault Safe", 10, "#56564c", 4);
addContainer(25, 16, "Military Crate", 5, "#4c5745", 4);
addContainer(-12, 17, "Toolbox", 3, "#687050", 3);

for (const [x, z, scale] of [
  [-39,-36,1.2],[-29,-34,.9],[-17,-40,1.1],[-3,-37,1],[9,-42,1.2],[25,-38,1],[39,-31,1.1],
  [-39,-20,1],[-34,-3,.9],[-40,14,1.2],[-36,33,1],[-25,39,1.2],[-7,39,.9],[10,40,1.1],
  [34,37,1.3],[40,22,1],[38,4,1.2],[40,-18,.9],[-31,23,.9],[4,20,.8],[30,25,.9],
]) addTree(x, z, scale);

function createEnemy(x, z, ranged = false, options = {}) {
  const group = new THREE.Group();
  const outfit = new THREE.MeshStandardMaterial({ color: options.fakePlayer ? "#9e5e43" : ranged ? "#58483d" : "#4b5143", roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: "#b28c6b", roughness: 1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.82, 0.35), outfit);
  body.position.y = 1.2;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.38), skin);
  head.position.y = 1.84;
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.3), outfit);
  legs.position.y = 0.48;
  group.add(body, head, legs);
  if (options.armored) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.75, 0.43), new THREE.MeshStandardMaterial({ color: "#8a7453", metalness: 0.45, roughness: 0.65 }));
    plate.position.y = 1.22;
    group.add(plate);
  }
  if (ranged) {
    if (options.crossbow) {
      const crossbow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: "#34271d" }));
      crossbow.position.set(0.42, 1.3, 0.05);
      group.add(crossbow);
    } else {
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: "#34271d" }));
      bow.position.set(0.42, 1.3, 0.05);
      group.add(bow);
    }
  } else if (options.sword) {
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: "#b9b8a6", metalness: 0.7, roughness: 0.35 }));
    sword.position.set(0.42, 1.36, 0.05);
    group.add(sword);
  }
  group.position.set(x, 0, z);
  group.userData = {
    health: options.armored ? 160 : options.fakePlayer ? 130 : 100,
    maxHealth: options.armored ? 160 : options.fakePlayer ? 130 : 100,
    ranged, armored: Boolean(options.armored), fakePlayer: Boolean(options.fakePlayer),
    crossbow: Boolean(options.crossbow),
    attackCooldown: Math.random() * 1.3, speed: options.fakePlayer ? 3.2 : ranged ? 1.7 : 2.35,
    damage: options.sword ? 100 : ranged ? 50 : options.fakePlayer ? 26 : options.armored ? 40 : 18,
    sword: Boolean(options.sword),
    lootDelay: 25 + Math.random() * 25,
    inventory: [],
  };
  scene.add(group);
  enemies.push(group);
}
function generateContainerLoot(container) {
  const table = container.requiresKey
    ? container.keyRequired === "Vault Key"
      ? ["Large Backpack", "Health Potion", "Copper Chestplate", "Copper Leggings", "Crossbow", "Explosive", "Cash", "Anvil"]
      : ["Crossbow", "Health Potion", "Copper Chestplate", "Copper", "Cash", "Safe Key"]
    : container.name.toLowerCase().includes("med")
      ? ["Bandage", "Bandage", "Health Potion", "Ration", "Cloth", "Cash"]
      : container.name.toLowerCase().includes("military")
        ? ["Sword", "Crossbow", "Copper Helmet", "Copper Chestplate", "Explosive", "Safe Key", "Cash", "Bandage"]
        : container.name.toLowerCase().includes("tool")
          ? ["Hatchet", "Hook", "Scrap Metal", "Copper", "Wood", "Cloth"]
          : ["Ration", "Bandage", "Cloth", "Scrap Metal", "Copper", "Wood", "Cash", "Hatchet", "Short Bow"];
  const count = 1 + Math.floor(Math.random() * (container.requiresKey ? 3 : 4));
  return Array.from({ length: count }, () => {
    const military = container.name.toLowerCase().includes("military");
    const name = military && Math.random() < 0.01 ? "Vault Key"
      : military && Math.random() < 0.02 ? "Anvil"
        : table[Math.floor(Math.random() * table.length)];
    const item = makeItem(name);
    if (item.type === "cash") item.value = 20 + Math.floor(Math.random() * 6) * 10;
    if (item.currentDurability !== undefined && Math.random() < 0.1) {
      const upgrade = item.type === "armor" ? "Reinforced"
        : item.type === "weapon" && item.ranged ? "Deadeye"
          : item.type === "weapon" || item.name === "Hook" ? "Sharpened"
            : null;
      if (upgrade) item.upgrades = [upgrade];
    }
    return item;
  });
}

function resetRaidWorld(mode) {
  for (const group of extractionGroups) {
    scene.remove(group);
    disposeObject3D(group);
  }
  extractionGroups.length = 0;
  extractionPoints.length = 0;
  for (const trap of placedTraps) {
    scene.remove(trap.mesh);
    disposeObject3D(trap.mesh);
  }
  placedTraps.length = 0;
  clearProjectiles();
  const sideName = ["north", "south", "east", "west"][Math.floor(Math.random() * 4)];
  const sideData = {
    north: { vertical: false, sign: -1, fixed: -world.half + 0.5, locations: [-37, 37] },
    south: { vertical: false, sign: 1, fixed: world.half - 0.5, locations: [-37, 37] },
    east: { vertical: true, sign: 1, fixed: world.half - 0.5, locations: [-37, 37] },
    west: { vertical: true, sign: -1, fixed: -world.half + 0.5, locations: [-37, 37] },
  }[sideName];
  for (const offset of sideData.locations) {
    const x = sideData.vertical ? sideData.fixed : offset;
    const z = sideData.vertical ? offset : sideData.fixed;
    addExtraction(x, z, sideData.sign, sideData.vertical);
  }
  const oppositeSide = { north: "south", south: "north", east: "west", west: "east" }[sideName];
  if (oppositeSide === "south") {
    player.position.set((Math.random() - 0.5) * 12, 1.7, 46);
    player.yaw = 0;
  } else if (oppositeSide === "north") {
    player.position.set((Math.random() - 0.5) * 12, 1.7, -46);
    player.yaw = Math.PI;
  } else if (oppositeSide === "west") {
    player.position.set(-46, 1.7, (Math.random() - 0.5) * 12);
    player.yaw = -Math.PI / 2;
  } else {
    player.position.set(46, 1.7, (Math.random() - 0.5) * 12);
    player.yaw = Math.PI / 2;
  }
  player.pitch = 0;
  camera.position.copy(player.position);
  camera.rotation.set(player.pitch, player.yaw, 0);

  for (const container of worldContainers) {
    const spawned = Math.random() < container.spawnChance;
    container.mesh.visible = spawned;
    container.lid.visible = spawned;
    container.label.visible = spawned;
    container.searched = false;
    container.revealed = false;
    container.unlocked = false;
    container.loot = generateContainerLoot(container);
  }

  for (const enemy of enemies) {
    scene.remove(enemy);
    disposeObject3D(enemy);
  }
  enemies.length = 0;
  const camps = [
    [
      [-13.5, -14, true, { armored: true }],
      [-13.5, -11, false, { sword: true }],
      [-13.5, -8, true, {}],
    ],
    [
      [21.5, -24, false, { armored: true }],
      [21.5, -19, true, { crossbow: true }],
    ],
    [
      [14.5, 9, true, {}],
      [14.5, 17, false, { armored: true, sword: true }],
    ],
    [
      [-5.5, 14, false, {}],
      [-5.5, 20, true, { armored: true }],
    ],
  ];
  for (const camp of camps) {
    if (camp.some(([x, z]) => Math.hypot(x - player.position.x, z - player.position.z) < 26)) continue;
    for (const [x, z, ranged, options] of camp) createEnemy(x, z, ranged, options);
  }
  if (mode === "hostile") {
    createEnemy(-1, -9, true, { fakePlayer: true });
    createEnemy(2, 4, false, { fakePlayer: true, armored: true });
  }
}

function randomLoot() {
  const available = itemCatalog.filter((item) => item.type !== "holding" && item.name !== "Vault Key");
  return makeItem(available[Math.floor(Math.random() * available.length)].name);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 1900);
}

function itemFitsSlot(item, slot) {
  if (!canBeQuickSlotted(item)) return false;
  return slot.kind === "any" || slot.kind === item.type || (slot.kind === "healing" && item.type === "potion");
}

function canBeQuickSlotted(item) {
  return !["armor", "backpack", "holding"].includes(item.type);
}

function addItem(item) {
  if (!raidActive || !player.alive || gameOver) return false;
  if (item.type === "cash") {
    const value = item.value * (item.count ?? 1);
    if (raidActive) {
      raidCash += value;
      $("#raid-cash").textContent = `+$${raidCash}`;
      $("#raid-cash").classList.remove("hidden");
    } else {
      profile.cash += value;
      saveProfile();
    }
    showToast(`+$${value}`);
    return true;
  }
  if (item.type === "holding") {
    if (profile.ownsHolding) {
      showToast("BAG OF HOLDING ALREADY OWNED");
      return true;
    }
    return equipBackpack(item, () => item, false, true);
  }
  const quickStack = slots.find((slot, index) => index < 7
    && slot.item && sameStack(slot.item, item)
    && slot.item.count < (item.type === "food" ? 100 : 10));
  if (quickStack) {
    quickStack.item.count += 1;
    renderQuickbar();
    renderInventory();
    return true;
  }
  const existing = player.items.find((entry) => sameStack(entry, item) && entry.count < stackLimit(item));
  if (existing) {
    existing.count += 1;
    renderInventory();
    return true;
  }
  const itemWithCount = { ...item, count: 1 };
  let quickIndex = canBeQuickSlotted(item)
    ? slots.findIndex((slot, index) => index < 7 && !slot.item && slot.kind === item.type)
    : -1;
  if (quickIndex === -1) quickIndex = slots.findIndex((slot, index) => index < 7 && !slot.item && itemFitsSlot(item, slot));
  if ((item.type === "armor" || item.type === "backpack") && player.items.length < backpackCapacity()) player.items.push(itemWithCount);
  else if (quickIndex !== -1) slots[quickIndex].item = itemWithCount;
  else if (player.items.length < backpackCapacity()) player.items.push(itemWithCount);
  else if (profile.ownsHolding && addToHolding(itemWithCount)) {
    showToast("STORED IN BAG OF HOLDING");
    saveProfile();
    renderInventory();
    return true;
  }
  else {
    showToast("BACKPACK FULL");
    return false;
  }
  renderQuickbar();
  renderInventory();
  return true;
}

function backpackCapacity() { return player.backpack?.capacity ?? 9; }

function equipBackpack(item, consume, sourceInInventory = false, foundInRaid = false) {
  const oldPack = player.backpack;
  const oldPackNeedsStorage = oldPack && oldPack.type !== "holding";
  const resultingItemCount = player.items.length - (sourceInInventory ? 1 : 0) + (oldPackNeedsStorage ? 1 : 0);
  const canStoreOldPackInMain = resultingItemCount <= item.capacity;
  const canStoreOldPackInHolding = oldPackNeedsStorage && item.type === "holding" && canAddToHolding(oldPack);
  if (resultingItemCount > item.capacity && !canStoreOldPackInHolding) {
    showToast("EMPTY THE MAIN PACK FIRST");
    return false;
  }
  if (item.type === "holding") ensureHoldingInventory();
  const equipped = consume();
  if (!equipped) return false;
  if (oldPackNeedsStorage) {
    if (canStoreOldPackInMain) player.items.push(oldPack);
    else if (!addToHolding(oldPack)) throw new Error("Could not preserve the replaced backpack.");
  }
  player.backpack = equipped;
  if (equipped.type === "holding") {
    profile.ownsHolding = true;
    ensureHoldingInventory();
  }
  renderQuickbar();
  renderInventory();
  saveProfile();
  showToast(foundInRaid ? "BAG OF HOLDING · KEPT ON DEATH" : `${equipped.name.toUpperCase()} EQUIPPED`);
  return true;
}

function initializeRaidLoadout(loadout) {
  activeBagPath = [];
  holdingOpen = false;
  for (let index = 0; index < slots.length; index += 1) {
    slots[index].kind = profile.slotKinds?.[index] ?? defaultSlotKinds[index];
    slots[index].item = null;
  }
  player.items = [];
  player.armor = { head: null, body: null, legs: null, feet: null };
  player.offhand = null;
  const packedBackpack = loadout.some((item) => item.type === "backpack" || item.type === "holding");
  player.backpack = profile.ownsHolding && !packedBackpack ? makeItem("Bag of Holding") : null;
  ensureHoldingInventory();
  player.activeSlot = 0;
  player.damageMultiplier = 1;
  player.potionTime = 0;
  player.weaponReadyAt = 0;
  const orderedLoadout = [...loadout].sort((a, b) => {
    const rank = (item) => item.type === "holding" ? 0 : item.type === "backpack" ? 1 : item.type === "armor" ? 2 : 3;
    return rank(a) - rank(b);
  });
  for (const item of orderedLoadout) {
    if (item.type === "armor") {
      if (Object.hasOwn(player.armor, item.armorSlot) && !player.armor[item.armorSlot]) player.armor[item.armorSlot] = item;
      else if (player.items.length < backpackCapacity()) player.items.push(item);
      else storeInStash(item);
      continue;
    }
    if (isPack(item)) {
      if (item.type === "holding") profile.ownsHolding = true;
      if (!player.backpack) player.backpack = item;
      else if (player.items.length < backpackCapacity()) player.items.push(item);
      else storeInStash(item);
      continue;
    }
    const suitable = slots.findIndex((slot, index) => index < 7 && !slot.item && slot.kind === item.type);
    const flexible = slots.findIndex((slot, index) => index < 7 && !slot.item && itemFitsSlot(item, slot));
    if (suitable !== -1) slots[suitable].item = item;
    else if (flexible !== -1) slots[flexible].item = item;
    else if (player.items.length < backpackCapacity()) player.items.push(item);
    else storeInStash(item);
  }
  if (player.backpack?.type === "holding") {
    profile.ownsHolding = true;
    ensureHoldingInventory();
  }
  player.health = 100;
  player.hunger = 100;
  player.alive = true;
  renderQuickbar();
  renderInventory();
  updateVitals();
}

function deployRaid(mode) {
  if (!profile || raidActive) return;
  if (mode === "hostile" && Date.now() < profile.lastHostileDeployment + 7.5 * 60 * 1000) {
    showToast("HOSTILE DEPLOYMENT IS ON COOLDOWN");
    renderHideout();
    return;
  }
  raidMode = mode;
  raidCash = 0;
  raidQuestClaims = new Set();
  if (mode === "hostile") profile.lastHostileDeployment = Date.now();
  const loadout = profile.loadout.map((item) => ({ ...item }));
  profile.loadout = [];
  initializeRaidLoadout(loadout);
  resetRaidWorld(mode);
  playerAvatar.visible = true;
  playerAvatar.position.set(player.position.x, 0, player.position.z);
  playerAvatar.rotation.y = player.yaw;
  raidTime = (mode === "hostile" ? 10 : 20) * 60;
  searchTimer = 0;
  searchOrigin = null;
  currentContainer = null;
  extracting = false;
  gameOver = false;
  raidActive = true;
  renderQuickbar();
  $("#raid-label").textContent = mode === "hostile" ? "HOSTILE RUN · SURVIVORS ACTIVE" : "RAID IN PROGRESS";
  $("#raid-clock").textContent = mode === "hostile" ? "10:00" : "20:00";
  $("#raid-cash").textContent = "+$0";
  $("#raid-cash").classList.remove("hidden");
  $("#search-fill").style.width = "0%";
  $("#search-seconds").textContent = "0%";
  $("#extract-fill").style.width = "0%";
  $("#hideout-screen").classList.add("hidden");
  $("#result-screen").classList.add("hidden");
  $("#cave-button").classList.add("hidden");
  saveProfile();
  sceneCanvas.requestPointerLock?.();
}

function inventoryToStash() {
  const carried = [...player.items];
  for (let index = 0; index < 7; index += 1) if (slots[index].item) carried.push(slots[index].item);
  for (const item of Object.values(player.armor)) if (item) carried.push(item);
  if (player.offhand) carried.push(player.offhand);
  if (player.backpack && player.backpack.type !== "holding") carried.push(player.backpack);
  for (const item of carried) storeInStash(item);
  profile.cash += raidCash;
  raidCash = 0;
  profile.holdingInventory = player.holdingItems;
  if (profile.ownsHolding && !profile.stash.some((item) => item.type === "holding")) storeInStash(makeItem("Bag of Holding"));
}

function returnToHideout(extracted, message) {
  if (extracted) {
    for (const questId of raidQuestClaims) profile.quests[questId].claimed = true;
    raidQuestClaims.clear();
    inventoryToStash();
    profile.stats.extracts += 1;
    progressQuest("extract");
    showToast("LOOT SECURED IN YOUR STASH");
  } else {
    raidQuestClaims.clear();
    raidCash = 0;
    profile.holdingInventory = player.holdingItems;
    if (profile.ownsHolding && !profile.stash.some((item) => item.type === "holding")) storeInStash(makeItem("Bag of Holding"));
  }
  raidActive = false;
  clearProjectiles();
  refreshHeldItems();
  for (const id of ["inventory-screen", "container-screen", "map-screen", "field-quest-screen"]) {
    $(`#${id}`).classList.add("hidden");
  }
  $("#search-progress-wrap").classList.add("hidden");
  $("#search-button").classList.remove("hidden");
  $("#collect-all-button").classList.add("hidden");
  $("#extract-progress").classList.add("hidden");
  $("#extract-fill").style.width = "0%";
  currentContainer = null;
  searchTimer = 0;
  searchOrigin = null;
  extracting = false;
  playerAvatar.visible = false;
  saveProfile();
  $("#cave-button").classList.add("hidden");
  $("#raid-cash").classList.add("hidden");
  $("#result-eyebrow").textContent = extracted ? "RAID COMPLETE" : "RAID FAILED";
  $("#result-title").textContent = extracted ? "Extracted" : "Lost in the field";
  $("#result-copy").textContent = message;
  $("#restart-button").textContent = "RETURN TO THE CAVE";
  $("#result-screen").classList.remove("hidden");
  player.alive = false;
  document.exitPointerLock?.();
}

document.querySelectorAll(".deploy-button").forEach((button) => {
  button.addEventListener("click", () => deployRaid(button.dataset.mode));
});

function removeFromSlot(index) {
  const item = slots[index].item;
  if (!item) return null;
  const removed = item.count > 1 ? { ...item, count: 1 } : item;
  if (item.count > 1) item.count -= 1;
  else slots[index].item = null;
  renderQuickbar();
  return removed;
}

function renderQuickbar() {
  const bar = $("#quickbar");
  bar.innerHTML = "";
  slots.forEach((slot, index) => {
    const element = document.createElement("div");
    element.className = `quick-slot${player.activeSlot === index ? " active" : ""}`;
    element.dataset.slot = `${index + 1}`;
    element.dataset.kind = slot.kind;
    const defaultName = slot.kind === "map" ? "Field Map" : slot.kind === "quest" ? "Quest Log" : slot.kind.toUpperCase();
    const defaultIcon = slot.kind === "utility" ? "⌑" : slot.kind === "food" ? "◒" : slot.kind === "healing" ? "✚" : slot.kind === "map" ? "⌖" : slot.kind === "quest" ? "≡" : "·";
    const number = document.createElement("span");
    number.className = "slot-number";
    number.textContent = `${index + 1}`;
    const icon = document.createElement("span");
    icon.className = "slot-icon";
    icon.textContent = slot.item?.icon ?? defaultIcon;
    const name = document.createElement("span");
    name.className = "slot-name";
    name.textContent = slot.item?.name ?? defaultName;
    element.append(number, icon, name);
    if (slot.item?.count > 1) {
      const count = document.createElement("span");
      count.className = "slot-count";
      count.textContent = `${slot.item.count}`;
      element.append(count);
    }
    element.addEventListener("click", (event) => {
      if (event.shiftKey && slot.item) {
        if (player.offhand && player.items.length >= backpackCapacity()) return showToast("BACKPACK FULL");
        if (player.offhand) player.items.push(player.offhand);
        player.offhand = slot.item;
        slot.item = null;
        renderQuickbar();
        renderInventory();
        return;
      }
      selectSlot(index);
    });
    bar.append(element);
  });
  refreshHeldItems();
}

function renderInventory() {
  $("#pack-count").textContent = `${player.items.length} / ${backpackCapacity()}`;
  const gearValues = {
    "weapon-slot": slots[player.activeSlot]?.item?.name ?? "EMPTY",
    "offhand-slot": player.offhand?.name ?? "EMPTY",
    "head-slot": player.armor.head?.name ?? "EMPTY",
    "body-slot": player.armor.body?.name ?? "EMPTY",
    "legs-slot": player.armor.legs?.name ?? "EMPTY",
    "feet-slot": player.armor.feet?.name ?? "EMPTY",
    "backpack-slot": `${player.backpack?.name ?? "NO BACKPACK"} · ${backpackCapacity()}`,
  };
  for (const [id, value] of Object.entries(gearValues)) $(`#${id}`).querySelector("b").textContent = value;
  $("#offhand-slot").title = "Click to return the offhand item to your backpack";
  $("#offhand-slot").onclick = () => {
    if (!player.offhand) return;
    if (player.items.length >= backpackCapacity()) return showToast("BACKPACK FULL");
    player.items.push(player.offhand);
    player.offhand = null;
    renderInventory();
  };
  const grid = $("#backpack-grid");
  grid.innerHTML = "";
  grid.classList.toggle("hidden", holdingOpen);
  for (let index = 0; index < Math.min(backpackCapacity(), 27); index += 1) {
    const item = player.items[index];
    const cell = document.createElement("div");
    cell.className = "backpack-slot";
    const text = document.createElement("span");
    text.textContent = item ? `${item.icon} ${item.name}${item.count > 1 ? ` ×${item.count}` : ""}` : `${String(index + 1).padStart(2, "0")} · EMPTY`;
    cell.append(text);
    if (item) {
      const actions = document.createElement("div");
      actions.className = "backpack-actions";
      const actionButton = (label, callback) => {
        const button = document.createElement("button");
        button.textContent = label;
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          callback();
        });
        actions.append(button);
      };
      if (canBeQuickSlotted(item)) actionButton("QUICK SLOT", () => {
        const target = slots.findIndex((slot, slotIndex) => slotIndex < 7 && !slot.item && itemFitsSlot(item, slot));
        if (target === -1) return showToast("NO COMPATIBLE QUICK SLOT");
        slots[target].item = takeOne(player.items, index);
        renderQuickbar();
        renderInventory();
      });
      actionButton("OFFHAND", () => {
        if (player.offhand && player.items.length >= backpackCapacity()) return showToast("BACKPACK FULL");
        if (player.offhand) player.items.push(player.offhand);
        player.offhand = takeOne(player.items, index);
        renderInventory();
      });
      if (item.type === "armor") actionButton("EQUIP", () => {
        const old = player.armor[item.armorSlot];
        const freedSlot = item.count === 1 ? 1 : 0;
        if (old && player.items.length - freedSlot >= backpackCapacity()) return showToast("BACKPACK FULL");
        if (old) player.items.push(old);
        player.armor[item.armorSlot] = takeOne(player.items, index);
        renderInventory();
      });
      if (item.type === "backpack" || item.type === "holding") actionButton("EQUIP", () => {
        equipBackpack(item, () => takeOne(player.items, index), true);
      });
      if (profile?.ownsHolding) actionButton("STOW", () => {
        if (!canAddToHolding(item)) return showToast("BAG OF HOLDING FULL");
        if (!addToHolding(takeOne(player.items, index))) return showToast("BAG OF HOLDING FULL");
        saveProfile();
        renderInventory();
      });
      cell.append(actions);
    }
    grid.append(cell);
  }
  $("#open-holding-button").classList.toggle("hidden", !profile?.ownsHolding);
  $("#holding-panel").classList.toggle("hidden", !profile?.ownsHolding || !holdingOpen);
  const holdingGrid = $("#holding-grid");
  holdingGrid.innerHTML = "";
  const holdingPanelTitle = $("#holding-title");
  if (profile?.ownsHolding) {
    ensureHoldingInventory(player.holdingItems);
    const pocketIndex = activeBagPath.length ? activeBagPath[0] : null;
    holdingPanelTitle.textContent = pocketIndex === null ? "PRO BACKPACK POCKETS" : `POCKET ${String(pocketIndex + 1).padStart(2, "0")}`;
    if (pocketIndex === null) {
      for (let index = 0; index < 27; index += 1) {
        const pocket = player.holdingItems[index];
        const button = document.createElement("button");
        button.className = "backpack-slot holding-pocket";
        button.innerHTML = `▣ PRO BAG ${String(index + 1).padStart(2, "0")}<span>${pocket.length}/27 ITEMS · OPEN</span>`;
        button.addEventListener("click", () => {
          activeBagPath = [index];
          renderInventory();
        });
        holdingGrid.append(button);
      }
      $("#holding-back").classList.remove("hidden");
      $("#holding-back").textContent = "← MAIN PACK";
    } else {
      $("#holding-back").classList.remove("hidden");
      $("#holding-back").textContent = "← BAG POCKETS";
      const pocket = player.holdingItems[pocketIndex];
      for (let index = 0; index < 27; index += 1) {
        const item = pocket[index];
        const cell = document.createElement("div");
        cell.className = "backpack-slot";
        const label = document.createElement("span");
        label.textContent = item ? `${item.icon} ${item.name}${item.count > 1 ? ` ×${item.count}` : ""}` : `${String(index + 1).padStart(2, "0")} · EMPTY`;
        cell.append(label);
        if (item) {
          const button = document.createElement("button");
          button.textContent = "TAKE";
          button.addEventListener("click", () => {
            if (!transferFromHolding(pocket, index)) return showToast("MAIN BACKPACK FULL");
            saveProfile();
            renderInventory();
          });
          cell.append(button);
        }
        holdingGrid.append(cell);
      }
    }
  }
  refreshPlayerAppearance();
}

$("#open-holding-button").addEventListener("click", () => {
  holdingOpen = true;
  activeBagPath = [];
  renderInventory();
});
$("#holding-back").addEventListener("click", () => {
  if (activeBagPath.length) activeBagPath = [];
  else holdingOpen = false;
  renderInventory();
});

function selectSlot(index) {
  const changing = player.activeSlot !== index;
  player.activeSlot = index;
  const item = slots[index]?.item;
  if (changing && item?.type === "weapon") {
    const cooldown = item.ranged === "crossbow" ? 2200 : item.ranged === "bow" ? 1200 : item.name.toLowerCase().includes("axe") || item.name.toLowerCase().includes("hatchet") ? 800 : 0;
    player.weaponReadyAt = performance.now() + cooldown;
    if (cooldown) showToast(`${item.name.toUpperCase()} READYING`);
  }
  renderQuickbar();
  if (slots[index].kind === "map") showToast("FIELD MAP · RIGHT-CLICK TO OPEN");
  else if (slots[index].kind === "quest") showToast("QUEST LOG · RIGHT-CLICK TO OPEN");
}

function useSelectedItem() {
  const item = slots[player.activeSlot]?.item;
  const kind = slots[player.activeSlot]?.kind;
  if (kind === "map") {
    drawMap($("#large-map"), true);
    openModal("map-screen");
    return;
  }
  if (kind === "quest") {
    renderFieldQuests();
    openModal("field-quest-screen");
    return;
  }
  if (!item) return;
  useItem(item, () => removeFromSlot(player.activeSlot));
}

function useItem(item, consume) {
  if (!raidActive || !player.alive || gameOver) return;
  if (item.currentDurability !== undefined && item.currentDurability <= 0) {
    showToast(`${item.name.toUpperCase()} BROKEN`);
    return;
  }
  if (item.type === "food") {
    player.hunger = Math.min(100, player.hunger + item.value);
    consume();
    showToast("RATION EATEN");
  } else if (item.type === "healing") {
    player.health = Math.min(100, player.health + item.value);
    consume();
    showToast(`${item.name.toUpperCase()} USED`);
  } else if (item.type === "potion") {
    player.damageMultiplier = item.value;
    player.potionTime = 30;
    consume();
    showToast("DAMAGE POTION · 30 SECONDS");
  } else if (item.type === "explosive") {
    const direction = camera.getWorldDirection(new THREE.Vector3());
    const velocity = direction.multiplyScalar(13);
    velocity.y += 4.5;
    launchProjectile({
      origin: camera.position.clone().addScaledVector(direction.clone().normalize(), 0.55),
      direction,
      initialVelocity: velocity,
      damage: item.damage * player.damageMultiplier,
      playerOwned: true,
      type: "explosive",
    });
    consume();
    showToast("EXPLOSIVE THROWN");
  } else if (item.type === "weapon") {
    showToast(`${item.name.toUpperCase()} READY`);
  } else if (item.type === "armor") {
    const old = player.armor[item.armorSlot];
    if (old && player.items.length >= backpackCapacity()) return showToast("BACKPACK FULL · MAKE ROOM TO EQUIP");
    if (old) player.items.push(old);
    player.armor[item.armorSlot] = item;
    consume();
    renderInventory();
    showToast(`${item.name.toUpperCase()} EQUIPPED`);
  } else if (item.type === "backpack" || item.type === "holding") {
    equipBackpack(item, consume);
  } else if (item.type === "utility" && item.name === "Bear Trap") {
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const position = player.position.clone().addScaledVector(forward, 1.4);
    const mesh = box(position.x, 0.12, position.z, 0.8, 0.16, 0.8, "#6d6550");
    placedTraps.push({ mesh, position, damage: 85 * player.damageMultiplier });
    consume();
    showToast("BEAR TRAP SET");
  } else if (item.type === "utility" && item.name === "Hook") {
    const target = getTarget(20);
    if (target?.type !== "enemy") return showToast("HOOK NEEDS A TARGET");
    if (!hasLineOfSight(player.position, target.object.position)) return showToast("NO LINE OF SIGHT");
    const pullDirection = player.position.clone().sub(target.object.position);
    pullDirection.y = 0;
    const pullDistance = Math.min(3, Math.max(0, pullDirection.length() - 1.5));
    const destination = target.object.position.clone().addScaledVector(pullDirection.normalize(), pullDistance);
    if (pullDistance > 0 && !collidesAt(destination.x, destination.z)) target.object.position.copy(destination);
    const hookDamage = 15 * player.damageMultiplier * (item.upgrades?.includes("Sharpened") ? 1.25 : 1);
    target.object.userData.health -= hookDamage;
    if (item.currentDurability !== undefined) {
      item.currentDurability = Math.max(0, item.currentDurability - 1);
      if (item.currentDurability === 0) consume();
    } else consume();
    renderQuickbar();
    renderInventory();
    if (target.object.userData.health <= 0) killEnemy(target.object);
    showToast("HOOK PULL");
  }
  updateVitals();
}

function updateVitals() {
  $("#health-fill").style.width = `${player.health}%`;
  $("#hunger-fill").style.width = `${player.hunger}%`;
  $("#health-value").textContent = Math.ceil(player.health);
  $("#hunger-value").textContent = Math.ceil(player.hunger);
}

function openModal(id) {
  if (id === "inventory-screen") renderInventory();
  document.getElementById(id).classList.remove("hidden");
  document.exitPointerLock?.();
}
function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
  if (player.alive && !gameOver) sceneCanvas.requestPointerLock?.();
}
document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

function getTarget(maxDistance = 4.5) {
  raycaster.setFromCamera(center, camera);
  const targets = [...interactables.filter((object) => object.visible), ...enemies];
  const intersections = raycaster.intersectObjects(targets, true);
  if (!intersections.length || intersections[0].distance > maxDistance) return null;
  let object = intersections[0].object;
  while (object && !object.userData.container && !enemies.includes(object)) object = object.parent;
  if (object?.userData.container) {
    const data = object.userData.data;
    return hasLineOfSight(player.position, data.mesh.position, data.mesh) ? { type: "container", object, data } : null;
  }
  const enemy = enemies.find((candidate) => object === candidate || candidate.children.includes(object));
  return enemy && hasLineOfSight(player.position, enemy.position) ? { type: "enemy", object: enemy } : null;
}

function updateInteractionHint() {
  const hint = $("#interaction-hint");
  if (!player.alive || gameOver || !document.pointerLockElement) {
    hint.textContent = "";
    return;
  }
  if (extracting) {
    hint.innerHTML = "<kbd>F</kbd> CANCEL EXTRACTION";
    return;
  }
  const target = getTarget();
  if (target?.type === "container") hint.innerHTML = `<kbd>F</kbd> ${target.data.name.toUpperCase()} · ${target.data.searched ? "EMPTY" : "SEARCH"}`;
  else if (target?.type === "enemy") hint.innerHTML = `HOSTILE · ${Math.ceil(target.object.userData.health)} HP`;
  else if (nearExtraction()) hint.innerHTML = `<kbd>F</kbd> ${extracting ? "CANCEL EXTRACTION" : "BEGIN EXTRACTION"}`;
  else hint.textContent = "";
}

function nearExtraction() {
  return extractionPoints.some((point) => point.distanceTo(player.position) < 4.5);
}

function interact() {
  if (extracting) {
    extracting = false;
    $("#extract-progress").classList.add("hidden");
    $("#extract-fill").style.width = "0%";
    showToast("EXTRACTION CANCELLED");
    return;
  }
  const target = getTarget();
  if (target?.type === "container") {
    openContainer(target.data);
    return;
  }
  if (target?.type === "enemy") return;
  if (nearExtraction()) {
    extracting = true;
    extractTime = 10;
    $("#extract-fill").style.width = "0%";
    $("#extract-progress").classList.remove("hidden");
    showToast("EXTRACTION STARTED");
  }
}

function openContainer(container) {
  if (!raidActive || !player.alive || gameOver) return;
  if (!hasLineOfSight(player.position, container.mesh.position, container.mesh)) {
    showToast("NO LINE OF SIGHT");
    return;
  }
  if (searchTimer > 0 && currentContainer !== container) {
    showToast("FINISH OR ABANDON YOUR CURRENT SEARCH");
    return;
  }
  if (container.requiresKey && !container.unlocked) {
    const hasRequiredKey = (item) => item?.type === "key" && item.name === container.keyRequired;
    const keySlot = slots.findIndex((slot, index) => index < 7 && hasRequiredKey(slot.item));
    const keyBag = player.items.findIndex(hasRequiredKey);
    const keyOffhand = hasRequiredKey(player.offhand);
    if (keySlot === -1 && keyBag === -1 && !keyOffhand) {
      showToast(`LOCKED SAFE · FIND A ${container.keyRequired.toUpperCase()}`);
      return;
    }
    if (keySlot !== -1) removeFromSlot(keySlot);
    else if (keyBag !== -1) takeOne(player.items, keyBag);
    else {
      if (player.offhand.count > 1) player.offhand.count -= 1;
      else player.offhand = null;
      renderInventory();
    }
    container.unlocked = true;
    showToast("SAFE KEY USED");
  }
  const isSearching = searchTimer > 0 && currentContainer === container;
  currentContainer = container;
  $("#container-title").textContent = container.name;
  $("#container-items").innerHTML = "";
  $("#search-description").textContent = container.searched ? "This container has already been searched." : isSearching ? "Stay close to finish the search." : `Search takes ${container.duration} seconds. Stay close to inspect your finds.`;
  $("#search-button").classList.toggle("hidden", container.searched || isSearching);
  $("#collect-all-button").classList.add("hidden");
  $("#search-progress-wrap").classList.toggle("hidden", !isSearching);
  openModal("container-screen");
  renderContainerItems();
}

function renderContainerItems() {
  const list = $("#container-items");
  const container = currentContainer;
  list.innerHTML = "";
  if (!container?.revealed && !container?.searched) {
    list.innerHTML = '<p class="inventory-note">Contents are hidden until the search is complete.</p>';
    $("#collect-all-button").classList.add("hidden");
    return;
  }
  for (const item of container?.loot ?? []) {
    const row = document.createElement("div");
    row.className = "loot-item";
    const name = document.createElement("strong");
    name.textContent = `${item.icon}  ${item.name}`;
    const category = document.createElement("small");
    category.textContent = item.category;
    const take = document.createElement("button");
    take.textContent = "TAKE";
    take.addEventListener("click", () => {
      if (!raidActive || !player.alive || gameOver || currentContainer !== container || !container.loot.includes(item)) return;
      if (!addItem(item)) return;
      container.loot.splice(container.loot.indexOf(item), 1);
      if (!container.loot.length) container.searched = true;
      renderContainerItems();
    });
    row.append(name, category, take);
    list.append(row);
  }
  if (container?.searched && !container.loot.length) {
    list.innerHTML = '<p class="inventory-note">Nothing left here.</p>';
  }
  $("#collect-all-button").classList.toggle("hidden", container?.loot.length === 0);
}

function beginSearch() {
  if (!raidActive || !player.alive || gameOver || !currentContainer || currentContainer.searched || searchTimer > 0) return;
  searchTimer = currentContainer.duration;
  searchOrigin = player.position.clone();
  $("#search-button").classList.add("hidden");
  $("#search-progress-wrap").classList.remove("hidden");
  $("#search-fill").style.width = "0%";
  $("#search-seconds").textContent = "0%";
  $("#search-description").textContent = "Keep your eyes open. Searching leaves you exposed.";
}

$("#search-button").addEventListener("click", beginSearch);
$("#collect-all-button").addEventListener("click", () => {
  if (!raidActive || !player.alive || gameOver || !currentContainer) return;
  const remaining = [];
  for (const item of currentContainer.loot) if (!addItem(item)) remaining.push(item);
  currentContainer.loot = remaining;
  if (!remaining.length) currentContainer.searched = true;
  renderContainerItems();
});

function drawMap(canvas, large = false) {
  const context = canvas.getContext("2d");
  const size = canvas.width;
  context.clearRect(0, 0, size, size);
  context.fillStyle = "#29372c";
  context.fillRect(0, 0, size, size);
  context.strokeStyle = "rgba(204,214,185,.14)";
  context.lineWidth = 1;
  for (let i = 1; i < 5; i += 1) {
    context.beginPath();
    context.moveTo((size * i) / 5, 0);
    context.lineTo((size * i) / 5, size);
    context.moveTo(0, (size * i) / 5);
    context.lineTo(size, (size * i) / 5);
    context.stroke();
  }
  const mapPoint = (x, z) => ({ x: ((x + world.half) / world.size) * size, y: ((z + world.half) / world.size) * size });
  context.fillStyle = "#66634f";
  for (const [x, z, width, depth] of [[-21,-11,12,10],[13,-20,13,9],[22,14,11,12],[-14,18,14,10]]) {
    const point = mapPoint(x, z);
    context.fillRect(point.x - (width / world.size) * size / 2, point.y - (depth / world.size) * size / 2, (width / world.size) * size, (depth / world.size) * size);
  }
  context.fillStyle = "#ca7869";
  for (const point of extractionPoints) {
    const pos = mapPoint(point.x, point.z);
    context.beginPath();
    context.arc(pos.x, pos.y, large ? 6 : 3.5, 0, Math.PI * 2);
    context.fill();
  }
  const playerPoint = mapPoint(player.position.x, player.position.z);
  const directionLength = size * 1.4;
  context.strokeStyle = "rgba(195,236,118,.8)";
  context.lineWidth = large ? 2 : 1;
  context.beginPath();
  context.moveTo(playerPoint.x, playerPoint.y);
  context.lineTo(playerPoint.x - Math.sin(player.yaw) * directionLength, playerPoint.y - Math.cos(player.yaw) * directionLength);
  context.stroke();
  context.fillStyle = "#c3ec76";
  context.beginPath();
  context.arc(playerPoint.x, playerPoint.y, large ? 5 : 3.5, 0, Math.PI * 2);
  context.fill();
}

function markContainerLooted(container) {
  container.searched = true;
  container.revealed = true;
  container.loot = [];
  if (currentContainer !== container || $("#container-screen").classList.contains("hidden")) return;
  if (searchTimer <= 0) {
    $("#search-button").classList.add("hidden");
    $("#search-description").textContent = "A survivor has already looted this container.";
  }
  renderContainerItems();
}

function killEnemy(enemy, killer = "player") {
  const index = enemies.indexOf(enemy);
  if (index < 0) return;
  const wasFake = enemy.userData.fakePlayer;
  scene.remove(enemy);
  disposeObject3D(enemy);
  enemies.splice(index, 1);
  if (!wasFake && killer === "player") {
    profile.stats.kills += 1;
    progressQuest("hostile");
    const loot = randomLoot();
    if (Math.random() < 0.65) addItem(loot);
  } else if (wasFake && killer === "player") {
    const droppedItems = enemy.userData.inventory.length ? enemy.userData.inventory.slice(0, 3) : [randomLoot()];
    for (const item of droppedItems) addItem(item);
    showToast("SURVIVOR ELIMINATED · GEAR RECOVERED");
  }
  if (killer === "player") {
    showToast(wasFake ? "SURVIVOR ELIMINATED" : "HOSTILE DOWN");
    saveProfile();
  }
}

function launchProjectile({
  origin,
  direction,
  damage,
  playerOwned = false,
  targetEnemy = null,
  targetPlayer = false,
  sourceEnemy = null,
  crossbow = false,
  initialVelocity = null,
  type = "arrow",
}) {
  const mesh = new THREE.Group();
  if (type === "explosive") {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshStandardMaterial({ color: "#806c42", roughness: 0.68, metalness: 0.28 }),
    );
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.025, 5, 12),
      new THREE.MeshStandardMaterial({ color: "#c0a04a", metalness: 0.65, roughness: 0.45 }),
    );
    band.rotation.x = Math.PI / 2;
    mesh.add(shell, band);
  } else {
    const shaftMaterial = new THREE.MeshStandardMaterial({ color: crossbow ? "#6d7774" : "#795331", roughness: 0.72, metalness: crossbow ? 0.55 : 0.05 });
    const tipMaterial = new THREE.MeshStandardMaterial({ color: "#c5c7b6", roughness: 0.4, metalness: 0.7 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.64, 6), shaftMaterial);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 6), tipMaterial);
    shaft.position.y = -0.02;
    tip.position.y = 0.38;
    mesh.add(shaft, tip);
  }
  const velocity = initialVelocity?.clone() ?? direction.clone().normalize().multiplyScalar(crossbow ? 42 : 34);
  mesh.position.copy(origin);
  if (type !== "explosive") mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), velocity.clone().normalize());
  scene.add(mesh);
  projectiles.push({
    mesh,
    type,
    velocity,
    damage,
    playerOwned,
    targetEnemy,
    targetPlayer,
    sourceEnemy,
    age: 0,
    fuse: type === "explosive" ? 1.8 : Infinity,
    gravity: type === "explosive" ? 14 : 0,
    traveled: 0,
    maxDistance: type === "explosive" ? 32 : 48,
  });
}

function segmentPointHit(start, end, point, radius) {
  const segment = end.clone().sub(start);
  const lengthSquared = segment.lengthSq();
  const progress = lengthSquared ? THREE.MathUtils.clamp(point.clone().sub(start).dot(segment) / lengthSquared, 0, 1) : 0;
  const closest = start.clone().addScaledVector(segment, progress);
  return closest.distanceToSquared(point) <= radius * radius ? progress : null;
}

function removeProjectile(index) {
  const [projectile] = projectiles.splice(index, 1);
  if (!projectile) return;
  scene.remove(projectile.mesh);
  disposeObject3D(projectile.mesh);
}

function clearProjectiles() {
  for (let index = projectiles.length - 1; index >= 0; index -= 1) removeProjectile(index);
}

function detonateExplosive(position, damage, playerOwned) {
  for (const enemy of [...enemies]) {
    const target = enemy.position.clone().add(new THREE.Vector3(0, 1, 0));
    if (target.distanceTo(position) > 8 || !hasLineOfSight(position, target)) continue;
    enemy.userData.health -= damage;
    if (enemy.userData.health <= 0) killEnemy(enemy, playerOwned ? "player" : "npc");
  }
}

function updateProjectiles(delta) {
  const blockers = colliders.filter(({ mesh }) => mesh.visible).map(({ mesh }) => mesh);
  for (let index = projectiles.length - 1; index >= 0; index -= 1) {
    const projectile = projectiles[index];
    if (projectile.targetEnemy && !enemies.includes(projectile.targetEnemy)) {
      removeProjectile(index);
      continue;
    }
    projectile.age += delta;
    if (projectile.type === "explosive" && projectile.age >= projectile.fuse) {
      detonateExplosive(projectile.mesh.position, projectile.damage, projectile.playerOwned);
      removeProjectile(index);
      continue;
    }
    if (projectile.gravity) projectile.velocity.y -= projectile.gravity * delta;
    const direction = projectile.velocity.clone().normalize();
    const stepLength = Math.min(projectile.velocity.length() * delta, projectile.maxDistance - projectile.traveled);
    const start = projectile.mesh.position.clone();
    const end = start.clone().addScaledVector(direction, stepLength);
    projectileRaycaster.set(start, direction);
    projectileRaycaster.far = stepLength;
    const obstruction = projectileRaycaster.intersectObjects(blockers, true)[0];
    let impactDistance = obstruction?.distance ?? stepLength;
    let groundHit = false;
    if (projectile.type === "explosive" && end.y <= 0.16 && start.y > 0.16) {
      const progress = (start.y - 0.16) / (start.y - end.y);
      const groundDistance = progress * stepLength;
      if (groundDistance < impactDistance) {
        impactDistance = groundDistance;
        groundHit = true;
      }
    }
    let hitEnemy = null;
    let hitProgress = Infinity;

    for (const enemy of enemies) {
      if (enemy === projectile.sourceEnemy) continue;
      const progress = segmentPointHit(start, end, enemy.position.clone().add(new THREE.Vector3(0, 1.05, 0)), 0.48);
      if (progress !== null && progress * stepLength <= impactDistance && progress < hitProgress) {
        hitEnemy = enemy;
        hitProgress = progress;
      }
    }

    const playerProgress = projectile.targetPlayer
      ? segmentPointHit(start, end, player.position, 0.52)
      : null;
    if (playerProgress !== null && playerProgress * stepLength <= impactDistance && playerProgress < hitProgress) {
      takeDamage(projectile.damage);
      showToast("HIT BY HOSTILE PROJECTILE");
      removeProjectile(index);
      if (gameOver) return;
      continue;
    }

    if (projectile.type === "explosive" && (obstruction || hitEnemy || projectile.traveled + stepLength >= projectile.maxDistance)) {
      const impact = start.clone().addScaledVector(direction, hitEnemy ? hitProgress * stepLength : impactDistance);
      detonateExplosive(impact, projectile.damage, projectile.playerOwned);
      removeProjectile(index);
      continue;
    }

    if (groundHit) {
      projectile.mesh.position.copy(start.clone().addScaledVector(direction, impactDistance));
      projectile.mesh.position.y = 0.16;
      projectile.traveled += impactDistance;
      projectile.velocity.y = Math.abs(projectile.velocity.y) * 0.28;
      projectile.velocity.x *= 0.62;
      projectile.velocity.z *= 0.62;
      continue;
    }

    if (hitEnemy) {
      hitEnemy.userData.health -= projectile.damage;
      if (hitEnemy.userData.health <= 0) killEnemy(hitEnemy, projectile.playerOwned ? "player" : "npc");
      removeProjectile(index);
      continue;
    }

    if (obstruction) {
      removeProjectile(index);
      continue;
    }

    projectile.mesh.position.copy(end);
    projectile.traveled += stepLength;
    if (projectile.type !== "explosive") {
      projectile.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    } else {
      projectile.mesh.rotation.x += delta * 7;
      projectile.mesh.rotation.z += delta * 9;
    }
    if (projectile.traveled >= projectile.maxDistance) removeProjectile(index);
  }
}

function attack(hand = "main") {
  if (!player.alive || gameOver) return;
  const quickItem = slots[player.activeSlot]?.item;
  const weapon = hand === "offhand" ? player.offhand : quickItem?.type === "weapon" ? quickItem : null;
  if (weapon && weapon.currentDurability !== undefined && weapon.currentDurability <= 0) {
    showToast("WEAPON BROKEN");
    return;
  }
  if (weapon?.ranged && performance.now() < player.weaponReadyAt) {
    showToast("WEAPON NOT READY");
    return;
  }
  const target = getTarget(weapon?.ranged ? 45 : 4.5);
  if (weapon?.ranged) {
    let direction;
    if (target?.type === "enemy") {
      direction = target.object.position.clone().add(new THREE.Vector3(0, 1.05, 0)).sub(camera.position).normalize();
    } else {
      raycaster.setFromCamera(center, camera);
      direction = raycaster.ray.direction.clone();
    }
    const upgradeDamage = weapon.upgrades?.includes("Sharpened") ? 1.25 : weapon.upgrades?.includes("Deadeye") ? 1.2 : 1;
    const damage = weapon.damage * player.damageMultiplier * upgradeDamage;
    launchProjectile({
      origin: camera.position.clone().addScaledVector(direction, 0.55),
      direction,
      damage,
      playerOwned: true,
      crossbow: weapon.ranged === "crossbow",
    });
    if (weapon.currentDurability !== undefined) weapon.currentDurability = Math.max(0, weapon.currentDurability - 1);
    player.weaponReadyAt = performance.now() + (weapon.ranged === "crossbow" ? 1600 : 650);
    renderQuickbar();
    showToast(weapon.ranged === "crossbow" ? "BOLT RELEASED" : "ARROW RELEASED");
    return;
  }
  if (target?.type === "enemy") {
    if (!hasLineOfSight(player.position, target.object.position)) {
      showToast("NO LINE OF SIGHT");
      return;
    }
    const upgradeDamage = weapon?.upgrades?.includes("Sharpened") ? 1.25 : weapon?.upgrades?.includes("Deadeye") ? 1.2 : 1;
    const damage = (weapon?.damage ?? 18) * player.damageMultiplier * upgradeDamage;
    target.object.userData.health -= damage;
    showToast(`${damage} DAMAGE`);
    if (weapon?.currentDurability !== undefined) {
      weapon.currentDurability = Math.max(0, weapon.currentDurability - 1);
      renderQuickbar();
    }
    if (target.object.userData.health <= 0) killEnemy(target.object);
  } else {
    showToast("NO TARGET");
  }
}

function takeDamage(amount) {
  if (extracting) return;
  const armorPieces = Object.values(player.armor).filter((item) => item?.currentDurability > 0);
  const protection = Math.min(0.65, armorPieces.reduce((sum, item) => sum + item.defense + (item.upgrades?.includes("Reinforced") ? 8 : 0), 0) / 100);
  const damage = Math.max(1, amount * (1 - protection));
  player.health = Math.max(0, player.health - damage);
  for (const piece of armorPieces) piece.currentDurability = Math.max(0, piece.currentDurability - Math.max(1, Math.round(amount / 15)));
  renderInventory();
  updateVitals();
  if (player.health === 0) endRaid(false, "You were killed. Everything carried in the raid is lost; your Bag of Holding contents stay with you.");
}

function endRaid(extracted, message) {
  gameOver = true;
  extracting = false;
  $("#extract-progress").classList.add("hidden");
  returnToHideout(extracted, message);
}

function playerMovement(delta) {
  if (!document.pointerLockElement || !player.alive || gameOver || document.querySelector(".modal:not(.hidden)")) return;
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const direction = new THREE.Vector3();
  if (keys.has("KeyW")) direction.add(forward);
  if (keys.has("KeyS")) direction.sub(forward);
  if (keys.has("KeyD")) direction.add(right);
  if (keys.has("KeyA")) direction.sub(right);
  if (direction.lengthSq()) {
    direction.normalize();
    const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 8 : 4.7;
    const step = speed * delta;
    const nextX = player.position.x + direction.x * step;
    const nextZ = player.position.z + direction.z * step;
    if (!collidesAt(nextX, player.position.z)) player.position.x = nextX;
    if (!collidesAt(player.position.x, nextZ)) player.position.z = nextZ;
    player.position.x = THREE.MathUtils.clamp(player.position.x, -47, 47);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -47, 47);
    player.hunger = Math.max(0, player.hunger - delta * (speed > 5 ? 0.075 : 0.035));
  }
  camera.position.copy(player.position);
  camera.rotation.set(player.pitch, player.yaw, 0);
  playerAvatar.position.set(player.position.x, 0, player.position.z);
  playerAvatar.rotation.y = player.yaw;
}

function collidesAt(x, z) {
  const radius = 0.4;
  return colliders.some((collider) => collider.mesh.visible
    && Math.abs(x - collider.x) < collider.halfWidth + radius
    && Math.abs(z - collider.z) < collider.halfDepth + radius);
}

function updateEnemies(delta) {
  for (const enemy of enemies) {
    if (!player.alive || gameOver) return;
    const trapIndex = placedTraps.findIndex((trap) => trap.position.distanceTo(enemy.position) < 1.1);
    if (trapIndex >= 0) {
      enemy.userData.health -= placedTraps[trapIndex].damage;
      scene.remove(placedTraps[trapIndex].mesh);
      disposeObject3D(placedTraps[trapIndex].mesh);
      placedTraps.splice(trapIndex, 1);
      if (enemy.userData.health <= 0) killEnemy(enemy);
      else showToast("BEAR TRAP TRIGGERED");
    }
    if (!enemies.includes(enemy)) continue;
    let targetPosition = player.position;
    let targetEnemy = null;
    let targetContainer = null;
    let targetPlayer = raidMode !== "hostile";
    if (raidMode === "hostile") {
      if (enemy.userData.fakePlayer) {
        targetPlayer = true;
        const hostiles = enemies
          .filter((candidate) => !candidate.userData.fakePlayer && candidate !== enemy)
        const nearbyHostiles = hostiles.filter((candidate) => candidate.position.distanceTo(enemy.position) < 12);
        const shouldFlee = nearbyHostiles.length >= 2
          || (nearbyHostiles.length > 0 && enemy.userData.health <= enemy.userData.maxHealth * 0.35);
        if (shouldFlee) {
          targetPlayer = false;
          const threatCenter = nearbyHostiles.reduce((centerPoint, candidate) => centerPoint.add(candidate.position), new THREE.Vector3())
            .divideScalar(nearbyHostiles.length);
          const escapeDirection = enemy.position.clone().sub(threatCenter);
          if (escapeDirection.lengthSq() === 0) escapeDirection.set(Math.random() - 0.5, 0, Math.random() - 0.5);
          targetPosition = enemy.position.clone().addScaledVector(escapeDirection.normalize(), 12);
        } else {
          targetEnemy = hostiles.sort((a, b) => a.position.distanceTo(enemy.position) - b.position.distanceTo(enemy.position))[0] ?? null;
          if (targetEnemy && targetEnemy.position.distanceTo(enemy.position) < 22) {
            targetPosition = targetEnemy.position;
            targetPlayer = false;
          }
          else {
            targetEnemy = null;
            enemy.userData.lootDelay -= delta;
            if (enemy.userData.lootDelay <= 0) {
              targetContainer = worldContainers
                .filter((container) => container.mesh.visible && !container.searched && !container.requiresKey)
                .sort((a, b) => a.mesh.position.distanceTo(enemy.position) - b.mesh.position.distanceTo(enemy.position))[0] ?? null;
              if (targetContainer) {
                targetPosition = targetContainer.mesh.position;
                targetPlayer = false;
              }
              else {
                targetPosition = player.position;
                targetPlayer = true;
              }
            }
          }
        }
      } else {
        targetPlayer = false;
        targetEnemy = enemies
          .filter((candidate) => candidate.userData.fakePlayer)
          .sort((a, b) => a.position.distanceTo(enemy.position) - b.position.distanceTo(enemy.position))[0] ?? null;
        if (!targetEnemy || targetEnemy.position.distanceTo(enemy.position) > 24) continue;
        targetPosition = targetEnemy.position;
      }
    }
    const distance = enemy.position.distanceTo(targetPosition);
    if (distance > 24) continue;
    enemy.lookAt(targetPosition.x, 0, targetPosition.z);
    if (distance > 1.6) {
      const step = Math.min(enemy.userData.speed * delta, distance - 1.35);
      const moveX = ((targetPosition.x - enemy.position.x) / distance) * step;
      const moveZ = ((targetPosition.z - enemy.position.z) / distance) * step;
      if (!collidesAt(enemy.position.x + moveX, enemy.position.z + moveZ)) {
        enemy.position.x += moveX;
        enemy.position.z += moveZ;
      } else if (!collidesAt(enemy.position.x + moveX, enemy.position.z)) enemy.position.x += moveX;
      else if (!collidesAt(enemy.position.x, enemy.position.z + moveZ)) enemy.position.z += moveZ;
    }
    enemy.userData.attackCooldown -= delta;
    const range = enemy.userData.ranged ? 18 : 1.8;
    if (distance < range && hasLineOfSight(enemy.position, targetPosition) && enemy.userData.attackCooldown <= 0) {
      enemy.userData.attackCooldown = enemy.userData.crossbow ? 3.5 : enemy.userData.ranged ? 2.6 : 1.5;
      if (enemy.userData.ranged && (targetPlayer || targetEnemy)) {
        const origin = enemy.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        const aimPoint = targetEnemy
          ? targetEnemy.position.clone().add(new THREE.Vector3(0, 1.05, 0))
          : targetPosition.clone();
        launchProjectile({
          origin,
          direction: aimPoint.sub(origin),
          damage: enemy.userData.damage,
          targetEnemy,
          targetPlayer: targetPlayer && !targetEnemy,
          sourceEnemy: enemy,
          crossbow: enemy.userData.crossbow,
        });
      } else if (targetEnemy) {
        targetEnemy.userData.health -= enemy.userData.damage;
        if (targetEnemy.userData.health <= 0) killEnemy(targetEnemy, "npc");
      } else if (targetPlayer) {
        takeDamage(enemy.userData.damage);
        showToast(raidMode === "hostile" ? "SURVIVOR ATTACKED" : enemy.userData.ranged ? "HIT BY HOSTILE BOW" : enemy.userData.sword ? "HUSK SWORD STRIKE" : "HOSTILE ATTACKED");
      }
    }
    if (targetContainer && targetContainer.mesh.position.distanceTo(enemy.position) < 2) {
      enemy.userData.inventory.push(...targetContainer.loot.map((item) => ({ ...item })));
      markContainerLooted(targetContainer);
      enemy.userData.lootDelay = 30 + Math.random() * 45;
      if (Math.random() < 0.3) enemy.userData.health = Math.min(enemy.userData.maxHealth, enemy.userData.health + 20);
    }
  }
}

function hasLineOfSight(from, to, ignoredCollider = null) {
  const distance = from.distanceTo(to);
  const steps = Math.ceil(distance / 0.5);
  for (let index = 1; index < steps; index += 1) {
    const progress = index / steps;
    const x = THREE.MathUtils.lerp(from.x, to.x, progress);
    const z = THREE.MathUtils.lerp(from.z, to.z, progress);
    if (colliders.some((collider) => collider.mesh !== ignoredCollider && collider.mesh.visible
      && Math.abs(x - collider.x) < collider.halfWidth
      && Math.abs(z - collider.z) < collider.halfDepth)) return false;
  }
  return true;
}

function update(delta) {
  hudRefreshTimer += delta;
  const refreshHud = hudRefreshTimer >= 0.1;
  if (refreshHud) hudRefreshTimer %= 0.1;
  if (!raidActive || gameOver) {
    if (refreshHud) drawMap($("#minimap"));
    return;
  }
  raidTime -= delta;
  if (refreshHud) {
    $("#raid-clock").textContent = `${Math.max(0, Math.floor(raidTime / 60)).toString().padStart(2, "0")}:${Math.max(0, Math.floor(raidTime % 60)).toString().padStart(2, "0")}`;
  }
  if (raidTime <= 0) {
    endRaid(false, "The raid timer ran out. You lost everything you were carrying.");
    return;
  }
  playerMovement(delta);
  updateEnemies(delta);
  updateProjectiles(delta);
  if (gameOver) return;
  if (searchTimer > 0 && searchOrigin && player.position.distanceTo(searchOrigin) > 1.5) {
    searchTimer = 0;
    searchOrigin = null;
    $("#search-progress-wrap").classList.add("hidden");
    $("#search-button").classList.remove("hidden");
    showToast("SEARCH ABANDONED");
  }
  if (extracting) {
    if (!nearExtraction()) {
      extracting = false;
      $("#extract-progress").classList.add("hidden");
      $("#extract-fill").style.width = "0%";
      showToast("EXTRACTION INTERRUPTED");
    } else {
      extractTime -= delta;
      $("#extract-fill").style.width = `${Math.max(0, 100 - (extractTime / 10) * 100)}%`;
      if (extractTime <= 0) endRaid(true, `You made it out with ${player.items.length + slots.filter((slot) => slot.item).length} carried items and $${raidCash}. Your gear and cash are safe.`);
    }
  }
  if (gameOver) return;
  if (searchTimer > 0) {
    searchTimer -= delta;
    const progress = Math.min(100, ((currentContainer.duration - searchTimer) / currentContainer.duration) * 100);
    $("#search-fill").style.width = `${progress}%`;
    $("#search-seconds").textContent = `${Math.floor(progress)}%`;
    if (searchTimer <= 0) {
      currentContainer.searched = true;
      currentContainer.revealed = true;
      searchOrigin = null;
      profile.stats.searches += 1;
      progressQuest("scavenge");
      if (Math.random() < 0.01 && currentContainer.name === "Military Crate") {
        currentContainer.loot.push(makeItem("Bag of Holding"));
      }
      $("#search-description").textContent = "Search complete. Take what you can carry.";
      $("#collect-all-button").classList.remove("hidden");
      renderContainerItems();
      saveProfile();
    }
  }
  if (player.potionTime > 0) {
    player.potionTime = Math.max(0, player.potionTime - delta);
    if (player.potionTime === 0) player.damageMultiplier = 1;
  }
  if (refreshHud) {
    updateVitals();
    drawMap($("#minimap"));
    if (!$("#map-screen").classList.contains("hidden")) drawMap($("#large-map"), true);
    updateInteractionHint();
  }
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  update(delta);
  renderer.render(scene, camera);
}

sceneCanvas.addEventListener("click", () => {
  if (raidActive && player.alive && !gameOver && !document.querySelector(".modal:not(.hidden)")) {
    const alreadyLocked = Boolean(document.pointerLockElement);
    sceneCanvas.requestPointerLock?.();
    if (alreadyLocked) attack();
  }
});
document.addEventListener("mousemove", (event) => {
  if (!document.pointerLockElement) return;
  player.yaw -= event.movementX * 0.0022;
  player.pitch = THREE.MathUtils.clamp(player.pitch - event.movementY * 0.0022, -1.35, 1.35);
});
document.addEventListener("keydown", (event) => {
  if (!raidActive) return;
  keys.add(event.code);
  const modalOpen = Boolean(document.querySelector(".modal:not(.hidden)"));
  if (!modalOpen && /^Digit[1-9]$/.test(event.code)) selectSlot(Number(event.code.slice(-1)) - 1);
  if (event.code === "KeyE" && !event.repeat) {
    if (!$("#inventory-screen").classList.contains("hidden")) closeModal("inventory-screen");
    else if (!modalOpen) openModal("inventory-screen");
  }
  if (event.code === "KeyF" && !event.repeat && !modalOpen) interact();
  if (event.code === "Escape") {
    if (!$("#container-screen").classList.contains("hidden")) closeModal("container-screen");
    else if (!$("#map-screen").classList.contains("hidden")) closeModal("map-screen");
    else if (!$("#field-quest-screen").classList.contains("hidden")) closeModal("field-quest-screen");
    else if (!$("#inventory-screen").classList.contains("hidden")) closeModal("inventory-screen");
  }
});
document.addEventListener("keyup", (event) => keys.delete(event.code));
document.addEventListener("mousedown", (event) => {
  if (event.button === 2 && raidActive && player.alive && !gameOver && !document.querySelector(".modal:not(.hidden)")) {
    event.preventDefault();
    const activeKind = slots[player.activeSlot]?.kind;
    if (activeKind === "map" || activeKind === "quest") useSelectedItem();
    else if (player.offhand?.type === "weapon") attack("offhand");
    else if (player.offhand && ["food", "healing", "potion", "explosive", "utility"].includes(player.offhand.type)) useItem(player.offhand, () => {
      if (player.offhand.count > 1) player.offhand.count -= 1;
      else player.offhand = null;
      renderInventory();
    });
    else useSelectedItem();
  }
});
document.addEventListener("contextmenu", (event) => event.preventDefault());
document.addEventListener("pointerlockchange", updateInteractionHint);
$("#restart-button").addEventListener("click", () => {
  $("#result-screen").classList.add("hidden");
  openHideout();
});

for (let index = 0; index < slots.length; index += 1) {
  slots[index].kind = defaultSlotKinds[index];
  slots[index].item = null;
}
renderQuickbar();
renderInventory();
updateVitals();
camera.position.copy(player.position);
camera.rotation.set(player.pitch, player.yaw, 0);
drawMap($("#minimap"));
animate();
