// ---------- Neighbourhood data (name -> [lat, lng]) ----------
const HOODS = {
  "Manhattan": {
    "Harlem": [40.8116, -73.9465], "Midtown": [40.7549, -73.984],
    "Hell's Kitchen": [40.7638, -73.9918], "East Village": [40.7265, -73.9815],
    "Upper West Side": [40.787, -73.9754], "Upper East Side": [40.7736, -73.9566],
    "Chelsea": [40.7465, -74.0014], "Lower East Side": [40.715, -73.9843],
    "West Village": [40.7358, -74.0036], "Financial District": [40.7075, -74.0089],
  },
  "Brooklyn": {
    "Williamsburg": [40.7081, -73.9571], "Bedford-Stuyvesant": [40.6872, -73.9418],
    "Bushwick": [40.6944, -73.9213], "Crown Heights": [40.6694, -73.9422],
    "Greenpoint": [40.7304, -73.9515], "Park Slope": [40.672, -73.9777],
    "Flatbush": [40.6414, -73.9593], "Sunset Park": [40.6451, -74.0124],
  },
  "Queens": {
    "Astoria": [40.7644, -73.9235], "Long Island City": [40.7447, -73.9485],
    "Flushing": [40.7675, -73.8331], "Ridgewood": [40.7043, -73.9018],
    "Jamaica": [40.7028, -73.789], "Sunnyside": [40.7432, -73.9196],
  },
  "Bronx": {
    "Fordham": [40.8615, -73.8901], "Mott Haven": [40.8089, -73.9229],
    "Kingsbridge": [40.8817, -73.9025], "Concourse": [40.8267, -73.9223],
    "Riverdale": [40.9006, -73.9063],
  },
  "Staten Island": {
    "St. George": [40.6437, -74.0745], "Tompkinsville": [40.6366, -74.0889],
    "Port Richmond": [40.6339, -74.1349], "Stapleton": [40.6265, -74.0777],
  },
};

const SAMPLES = [
  { neighbourhood_group: "Manhattan", neighbourhood: "Midtown", latitude: 40.7549, longitude: -73.984,
    price: 245, minimum_nights: 2, number_of_reviews: 48, reviews_per_month: 1.4,
    calculated_host_listings_count: 3, availability_365: 220 },
  { neighbourhood_group: "Brooklyn", neighbourhood: "Bedford-Stuyvesant", latitude: 40.6872, longitude: -73.9418,
    price: 65, minimum_nights: 3, number_of_reviews: 12, reviews_per_month: 0.6,
    calculated_host_listings_count: 1, availability_365: 120 },
  { neighbourhood_group: "Queens", neighbourhood: "Astoria", latitude: 40.7644, longitude: -73.9235,
    price: 38, minimum_nights: 1, number_of_reviews: 90, reviews_per_month: 2.8,
    calculated_host_listings_count: 6, availability_365: 330 },
];

// Order of the probabilities = model.classes_ (sorted alphabetically by scikit-learn).
// Edit this if your model was trained with different labels.
const CLASS_SETS = {
  3: ["Entire home/apt", "Private room", "Shared room"],
  4: ["Entire home/apt", "Hotel room", "Private room", "Shared room"],
};
const PALETTE = {
  "Entire home/apt": ["#22d3ee", "#3b82f6"],
  "Hotel room": ["#fbbf24", "#ff5d7d"],
  "Private room": ["#8b5cf6", "#ec4899"],
  "Shared room": ["#ff5d7d", "#fbbf24"],
};
const FALLBACK = [["#22d3ee", "#8b5cf6"], ["#8b5cf6", "#ff5d7d"], ["#ff5d7d", "#fbbf24"], ["#fbbf24", "#22d3ee"]];

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const form = $("form");
const apiUrl = $("apiUrl");
const group = $("neighbourhood_group");
const hood = $("neighbourhood");
const lat = $("latitude");
const lng = $("longitude");
const avail = $("availability_365");
const submitBtn = $("submitBtn");
const CIRC = 2 * Math.PI * 52;

const base = () => apiUrl.value.trim().replace(/\/+$/, "");

// ---------- Neighbourhood helpers ----------
function fillHoodList() {
  $("hoods").innerHTML = Object.keys(HOODS[group.value])
    .map((n) => `<option value="${n}"></option>`).join("");
}
function maybeFillCoords() {
  const c = HOODS[group.value]?.[hood.value];
  if (c) { lat.value = c[0]; lng.value = c[1]; }
}
group.addEventListener("change", () => { hood.value = ""; fillHoodList(); });
hood.addEventListener("input", maybeFillCoords);
fillHoodList();

// ---------- Slider ----------
function paintSlider() {
  $("availOut").textContent = `${avail.value} days`;
  avail.style.setProperty("--fill", `${(avail.value / 365) * 100}%`);
}
avail.addEventListener("input", paintSlider);
paintSlider();

// ---------- Samples / reset ----------
let sampleIdx = 0;
$("sampleBtn").addEventListener("click", () => {
  const s = SAMPLES[sampleIdx++ % SAMPLES.length];
  group.value = s.neighbourhood_group;
  fillHoodList();
  Object.entries(s).forEach(([k, v]) => { if (k !== "neighbourhood_group") form.elements[k].value = v; });
  paintSlider();
  clearInvalid();
});
$("resetBtn").addEventListener("click", () => {
  form.reset();
  fillHoodList();
  paintSlider();
  clearInvalid();
  show("empty");
});

// ---------- API health ----------
let healthTimer;
async function checkApi() {
  const dot = $("apiDot"), txt = $("apiText");
  dot.className = "dot"; txt.textContent = "Checking connection…";
  try {
    const r = await fetch(`${base()}/`, { cache: "no-store" });
    if (!r.ok) throw new Error();
    dot.classList.add("ok"); txt.textContent = "Connected to the API";
  } catch {
    dot.classList.add("bad");
    txt.textContent = "Can't reach the API. Start it with: uvicorn main:app --reload";
  }
}
apiUrl.addEventListener("input", () => { clearTimeout(healthTimer); healthTimer = setTimeout(checkApi, 600); });
checkApi();

// ---------- View switching ----------
function show(which) {
  $("empty").hidden = which !== "empty";
  $("error").hidden = which !== "error";
  $("outcome").hidden = which !== "outcome";
  $("outcome").classList.remove("show");
  if (which === "outcome") { void $("outcome").offsetWidth; $("outcome").classList.add("show"); }
}
function clearInvalid() { form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid")); }

// ---------- Submit ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearInvalid();

  // client-side check first, so the person sees which field to fix
  const bad = [...form.querySelectorAll("input:not([type=range]), select")].filter((el) => !el.checkValidity());
  if (bad.length) {
    bad.forEach((el) => el.classList.add("invalid"));
    showError("Some fields need attention.", bad.map((el) => `${labelFor(el)}: ${el.validationMessage}`));
    bad[0].focus();
    return;
  }

  const num = (id) => Number($(id).value);
  const payload = {
    latitude: num("latitude"),
    longitude: num("longitude"),
    price: num("price"),
    minimum_nights: parseInt($("minimum_nights").value, 10),
    number_of_reviews: parseInt($("number_of_reviews").value, 10),
    reviews_per_month: num("reviews_per_month"),
    calculated_host_listings_count: parseInt($("calculated_host_listings_count").value, 10),
    availability_365: parseInt(avail.value, 10),
    neighbourhood_group: group.value,
    neighbourhood: hood.value.trim(),
  };

  submitBtn.classList.add("loading");
  try {
    const res = await fetch(`${base()}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const details = Array.isArray(data.detail)
        ? data.detail.map((d) => {
            const field = d.loc?.[d.loc.length - 1];
            if (field && $(field)) $(field).classList.add("invalid");
            return `${field}: ${d.msg}`;
          })
        : [typeof data.detail === "string" ? data.detail : `Server returned ${res.status}`];
      showError("The API rejected this listing.", details);
      return;
    }
    renderResult(data);
  } catch {
    showError("Couldn't reach the API.", [`Check that it is running at ${base()} and try again.`]);
    checkApi();
  } finally {
    submitBtn.classList.remove("loading");
  }
});

function labelFor(el) {
  return document.querySelector(`label[for="${el.id}"]`)?.textContent || el.name;
}
function showError(msg, list = []) {
  $("errorMsg").textContent = msg;
  $("errorList").innerHTML = list.map((t) => `<li>${t.replace(/</g, "&lt;")}</li>`).join("");
  show("error");
}
const DISPLAY_LABELS = {
    "Entire home/apt": "Entire Apartment",
    "Private room": "Private Room",
    "Shared room": "Shared Room",
    "Hotel room": "Hotel Room"
};

function displayName(name) {
    return DISPLAY_LABELS[name] || name;
}

// ---------- Render result ----------
function renderResult(data) {
  const probs = data.Probability || [];
  const labels = CLASS_SETS[probs.length] || probs.map((_, i) => `Class ${i + 1}`);
  const top = probs.indexOf(Math.max(...probs));
  const predicted = data.Predicted_room_type ?? labels[top];

  const [a, b] = PALETTE[predicted] || FALLBACK[0];
  const root = document.documentElement.style;
  root.setProperty("--accent-a", a);
  root.setProperty("--accent-b", b);

  show("outcome");
  $("verdict").textContent = displayName(predicted);
  $("note").textContent = CLASS_SETS[probs.length]
    ? "Bars show how likely each room type is, from the model's probabilities."
    : "Labels are generic because the number of classes is not one this page knows. Edit CLASS_SETS in script.js.";

  // bars
  $("bars").innerHTML = probs.map((p, i) => {
    const [c] = PALETTE[labels[i]] || FALLBACK[i % FALLBACK.length];
    return `<div class="bar ${i === top ? "top" : ""}" style="--c:${c}">
      <div class="bar-top"><b>${displayName(labels[i])}</b><span data-count="${(p * 100).toFixed(1)}">0.0%</span></div>
      <div class="bar-track"><div class="bar-fill" data-w="${(p * 100).toFixed(2)}"></div></div>
    </div>`;
  }).join("");

  // animate on next frames so transitions run
  const ring = $("ringFg");
  ring.style.transition = "none";
  ring.style.strokeDashoffset = CIRC;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ring.style.transition = "";
    ring.style.strokeDashoffset = CIRC * (1 - probs[top]);
    document.querySelectorAll(".bar-fill").forEach((el, i) => {
      setTimeout(() => (el.style.width = el.dataset.w + "%"), i * 120);
    });
  }));

  countUp($("confidence"), probs[top] * 100, 0, 1200);
  document.querySelectorAll("[data-count]").forEach((el) => countUp(el, parseFloat(el.dataset.count), 1, 1200, "%"));

  if (window.innerWidth <= 920) $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

function countUp(el, to, decimals, ms, suffix = "") {
  const start = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  (function tick(now) {
    const t = Math.min((now - start) / ms, 1);
    el.textContent = (to * ease(t)).toFixed(decimals) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}
