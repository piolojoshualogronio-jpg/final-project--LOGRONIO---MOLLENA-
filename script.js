const CATEGORIES = ["ID / Card", "Wallet / Bag", "Phone / Gadget", "Keys", "USB / Storage", "School Supplies", "Clothing", "Other"];
const STORAGE_KEY = "nbscLostFoundItems";
const SEEN_KEY = "nbscSeenMatches";

// Sample items shown the first time the page is opened
const SAMPLE_ITEMS = [
  { id: 1, type: "lost", name: "Black Wallet", category: "Wallet / Bag", location: "NBSC Library",
    date: "2026-12-08", description: "Black leather wallet with a student ID inside.", contact: "sample@nbsc.edu", picture: "" },
  { id: 2, type: "found", name: "Blue Water Bottle", category: "Other", location: "Canteen",
    date: "2026-12-09", description: "Blue bottle with a sticker on the side.", contact: "Messenger: NBSC Found", picture: "" }
];

// Every item gets: status ("open" or "returned"), claims (responses), unread (new responses count)
function normalize(list) {
  return list.map(i => ({ status: "open", claims: [], unread: 0, ...i }));
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return normalize(Array.isArray(saved) ? saved : SAMPLE_ITEMS);
  } catch (e) {
    return normalize(SAMPLE_ITEMS);
  }
}

function loadSeen() {
  try {
    const s = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(s) ? s : [];
  } catch (e) {
    return [];
  }
}

let items = load();
let seenMatches = loadSeen();
let currentType = "lost";
let openId = null;

const feed = document.getElementById("feed");
const emptyMsg = document.getElementById("empty");
const searchInput = document.getElementById("search");
const filterCategory = document.getElementById("filterCategory");
const filterType = document.getElementById("filterType");
const formModal = document.getElementById("formModal");
const detailModal = document.getElementById("detailModal");
const respondModal = document.getElementById("respondModal");
const notifModal = document.getElementById("notifModal");
const form = document.getElementById("itemForm");
const respondForm = document.getElementById("respondForm");
const clearBtn = document.getElementById("clearBtn");
const countEl = document.getElementById("count");
const bellBtn = document.getElementById("bellBtn");
const bellCount = document.getElementById("bellCount");
const toast = document.getElementById("toast");

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    localStorage.setItem(SEEN_KEY, JSON.stringify(seenMatches));
  } catch (e) {
    alert("Storage is full. The item was added but may not be saved after refresh.");
  }
}

// Fill category dropdowns
CATEGORIES.forEach(c => {
  document.getElementById("category").add(new Option(c, c));
  filterCategory.add(new Option(c, c));
});

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(d) {
  const date = new Date(d + "T00:00:00");
  return isNaN(date) ? d : date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

function showToast(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 3500);
}

function closeAllModals() {
  document.querySelectorAll(".modal").forEach(m => { m.hidden = true; });
}

/* ---------- Matching: a LOST item and a FOUND item that look alike ---------- */
function words(s) {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
}

function isMatch(a, b) {
  if (a.type === b.type) return false;
  if (a.status !== "open" || b.status !== "open") return false;
  if (a.category !== b.category) return false;
  const wb = words(b.name);
  const sharedWord = words(a.name).some(w => wb.includes(w));
  const sameLocation = a.location.trim().toLowerCase() === b.location.trim().toLowerCase();
  return sharedWord || sameLocation;
}

function matchesFor(item) {
  return items.filter(o => o.id !== item.id && isMatch(item, o));
}

function allPairs() {
  const pairs = [];
  items.filter(i => i.type === "lost").forEach(l => {
    items.filter(i => i.type === "found").forEach(f => {
      if (isMatch(l, f)) pairs.push({ lost: l, found: f, key: l.id + "-" + f.id });
    });
  });
  return pairs;
}

/* ---------- Notification bell (red number) ---------- */
function getNotifCounts() {
  const newPairs = allPairs().filter(p => !seenMatches.includes(p.key)).length;
  const newReplies = items.filter(i => i.status === "open" && i.unread > 0).length;
  return { newPairs, newReplies, total: newPairs + newReplies };
}

function renderBell() {
  const { total } = getNotifCounts();
  bellCount.textContent = total > 9 ? "9+" : total;
  bellCount.hidden = total === 0;
  bellBtn.classList.toggle("has-new", total > 0);
}

function openNotifs() {
  const pairs = allPairs();
  const replies = items.filter(i => i.status === "open" && i.claims.length > 0);
  const list = document.getElementById("notifList");
  let html = "";

  pairs.forEach(p => {
    const isNew = !seenMatches.includes(p.key);
    html += `<div class="notif ${isNew ? "is-new" : ""}">
      <p>${isNew ? '<span class="new-tag">NEW</span> ' : ""}⚠ <strong>Possible match!</strong></p>
      <p>Lost: <strong>${escapeHTML(p.lost.name)}</strong> &nbsp;↔&nbsp; Found: <strong>${escapeHTML(p.found.name)}</strong></p>
      <div class="notif-btns">
        <button type="button" class="mini" data-open="${p.lost.id}">View lost item</button>
        <button type="button" class="mini" data-open="${p.found.id}">View found item</button>
      </div></div>`;
  });

  replies.forEach(i => {
    const verb = i.type === "lost" ? "said they found it" : "said it is theirs";
    html += `<div class="notif ${i.unread > 0 ? "is-new" : ""}">
      <p>${i.unread > 0 ? `<span class="new-tag">${i.unread} NEW</span> ` : ""}📩 <strong>${escapeHTML(i.name)}</strong></p>
      <p>${i.claims.length} ${i.claims.length === 1 ? "person" : "people"} ${verb}.</p>
      <div class="notif-btns"><button type="button" class="mini" data-open="${i.id}">View responses</button></div></div>`;
  });

  list.innerHTML = html || `<p class="empty">No notifications yet.</p>`;

  // Showing them counts as "seen" for matches
  pairs.forEach(p => { if (!seenMatches.includes(p.key)) seenMatches.push(p.key); });
  save();
  renderBell();
  notifModal.hidden = false;
}

/* ---------- Feed ---------- */
function render() {
  const q = searchInput.value.trim().toLowerCase();
  const cat = filterCategory.value;
  const type = filterType.value;

  const list = items
    .filter(i => cat === "All" || i.category === cat)
    .filter(i => {
      if (type === "All") return true;
      if (type === "returned") return i.status === "returned";
      return i.type === type;
    })
    .filter(i => !q || [i.name, i.location, i.description, i.category].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (a.status === "returned") - (b.status === "returned") || b.id - a.id);

  feed.innerHTML = list.map(i => {
    const returned = i.status === "returned";
    const hasMatch = !returned && matchesFor(i).length > 0;
    return `
    <article class="card ${returned ? "is-returned" : ""}" data-id="${i.id}" tabindex="0" role="button" aria-label="View details of ${escapeHTML(i.name)}">
      ${!returned && i.unread > 0 ? `<span class="dot" title="New responses">${i.unread}</span>` : ""}
      ${i.picture ? `<img src="${i.picture}" alt="${escapeHTML(i.name)}">` : `<div class="noimg">No picture</div>`}
      <div class="card-body">
        <span class="badge ${i.type}">${i.type}</span>
        ${returned ? `<span class="badge returned">Returned</span>` : ""}
        ${hasMatch ? `<span class="flag">⚠ Possible match</span>` : ""}
        <h4>${escapeHTML(i.name)}</h4>
        <p>📍 ${escapeHTML(i.location)}</p>
        <p>📅 ${formatDate(i.date)}</p>
      </div>
    </article>`;
  }).join("");
  emptyMsg.hidden = list.length > 0;
  countEl.textContent = "Showing " + list.length + " of " + items.length + " items";
}

function refreshAll() {
  render();
  renderBell();
}

/* ---------- Forms and details ---------- */
function openForm(type) {
  currentType = type;
  document.getElementById("formTitle").textContent = type === "lost" ? "Report a Lost Item" : "Report a Found Item";
  form.reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
  formModal.hidden = false;
  document.getElementById("name").focus();
}

function openDetails(id) {
  const i = items.find(x => x.id === id);
  if (!i) return;
  openId = id;

  document.getElementById("dName").textContent = i.name;
  const img = document.getElementById("dImg");
  img.hidden = !i.picture;
  img.src = i.picture || "";
  const badge = document.getElementById("dBadge");
  badge.textContent = i.type;
  badge.className = "badge " + i.type;
  document.getElementById("dStatus").hidden = i.status !== "returned";
  document.getElementById("dCat").textContent = i.category;
  document.getElementById("dLoc").textContent = i.location;
  document.getElementById("dDate").textContent = formatDate(i.date);
  document.getElementById("dDesc").textContent = i.description;
  document.getElementById("dContact").textContent = i.contact;

  // Action buttons
  const open = i.status === "open";
  document.getElementById("dActions").hidden = !open;
  document.getElementById("respondBtn").textContent =
    i.type === "lost" ? "🙋 I Found This Item" : "✋ This Is Mine";
  document.getElementById("resolveBtn").textContent =
    i.type === "lost" ? "✅ Mark as Found / Returned" : "✅ Mark as Returned to Owner";

  // Possible matches
  const matches = open ? matchesFor(i) : [];
  document.getElementById("dMatchesBox").hidden = matches.length === 0;
  document.getElementById("dMatches").innerHTML = matches.map(m =>
    `<button type="button" class="match-link" data-open="${m.id}">
       <span class="badge ${m.type}">${m.type}</span> ${escapeHTML(m.name)} · 📍 ${escapeHTML(m.location)}
     </button>`).join("");

  // Responses
  document.getElementById("dClaimsBox").hidden = i.claims.length === 0;
  document.getElementById("dClaims").innerHTML = i.claims.map(c =>
    `<div class="claim">
       <p><strong>${escapeHTML(c.name)}</strong> · ${formatDate(c.date)}</p>
       <p>${escapeHTML(c.message)}</p>
       <p>📞 ${escapeHTML(c.contact)}</p>
     </div>`).join("");

  // Opening the item clears its red mark
  if (i.unread > 0) {
    i.unread = 0;
    save();
    refreshAll();
  }
  detailModal.hidden = false;
}

function openRespond() {
  const i = items.find(x => x.id === openId);
  if (!i) return;
  document.getElementById("respondTitle").textContent =
    i.type === "lost" ? "I found this item" : "This item is mine";
  respondForm.reset();
  respondModal.hidden = false;
  document.getElementById("rName").focus();
}

// Shrink uploaded pictures so they fit in localStorage
function readImage(file) {
  return new Promise(resolve => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 500 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = () => resolve("");
      img.src = reader.result;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/* ---------- Events ---------- */
document.querySelectorAll(".actions .btn").forEach(btn =>
  btn.addEventListener("click", () => openForm(btn.dataset.type)));

document.querySelectorAll("[data-close]").forEach(btn =>
  btn.addEventListener("click", () => { btn.closest(".modal").hidden = true; }));

document.querySelectorAll(".modal").forEach(m =>
  m.addEventListener("click", e => { if (e.target === m) m.hidden = true; }));

feed.addEventListener("click", e => {
  const card = e.target.closest(".card");
  if (card) openDetails(Number(card.dataset.id));
});

// Any button with data-open (notifications, matches) opens that item
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-open]");
  if (!btn) return;
  notifModal.hidden = true;
  openDetails(Number(btn.dataset.open));
});

bellBtn.addEventListener("click", openNotifs);
document.getElementById("respondBtn").addEventListener("click", openRespond);

document.getElementById("resolveBtn").addEventListener("click", () => {
  const i = items.find(x => x.id === openId);
  if (!i) return;
  i.status = "returned";
  i.unread = 0;
  save();
  refreshAll();
  detailModal.hidden = true;
  showToast("Marked as returned. Great job!");
});

// Someone says "I found this" or "This is mine"
respondForm.addEventListener("submit", e => {
  e.preventDefault();
  const i = items.find(x => x.id === openId);
  if (!i) return;
  i.claims.push({
    name: document.getElementById("rName").value.trim(),
    contact: document.getElementById("rContact").value.trim(),
    message: document.getElementById("rMsg").value.trim(),
    date: new Date().toISOString().slice(0, 10)
  });
  i.unread = (i.unread || 0) + 1;   // red mark on the post
  save();
  refreshAll();
  closeAllModals();
  showToast("Response sent! The poster will see a red mark.");
});

// Post a new item
form.addEventListener("submit", async e => {
  e.preventDefault();
  const picture = await readImage(document.getElementById("picture").files[0]);
  const item = {
    id: Date.now(),
    type: currentType,
    name: document.getElementById("name").value.trim(),
    category: document.getElementById("category").value,
    location: document.getElementById("location").value.trim(),
    date: document.getElementById("date").value,
    description: document.getElementById("description").value.trim(),
    contact: document.getElementById("contact").value.trim(),
    picture,
    status: "open",
    claims: [],
    unread: 0
  };
  items.push(item);
  save();
  refreshAll();
  formModal.hidden = true;

  // Automatic match alert
  if (matchesFor(item).length > 0) {
    showToast("⚠ Possible match found!");
    openNotifs();
  } else {
    showToast("Item posted.");
  }
});

[searchInput, filterCategory, filterType].forEach(el => el.addEventListener("input", render));

// Clear Filters button
clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  filterCategory.value = "All";
  filterType.value = "All";
  render();
});

// Home button and logo scroll back to the top
["navHome", "navLogo"].forEach(id =>
  document.getElementById(id).addEventListener("click", e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));

// Press Enter on a focused card to open it
feed.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") {
    const card = e.target.closest(".card");
    if (card) { e.preventDefault(); openDetails(Number(card.dataset.id)); }
  }
});

// Press Escape to close any popup
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeAllModals();
});

refreshAll();