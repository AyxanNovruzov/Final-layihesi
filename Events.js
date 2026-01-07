

let api_key = "0UrpvnbxsEZQmXT6A4x9T84cdPL4LlcfgzI4WP24";

/* HELPERS */
let el = (id) => document.getElementById(id);

let clip_text = (text, max_len) => {
  let s = String(text || "");
  return s.length > max_len ? s.slice(0, max_len) + "…" : s;
};

let format_date = (d) => {
  let y = d.getFullYear();
  let m = String(d.getMonth() + 1).padStart(2, "0");
  let day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
};

function set_loading(id, msg = "Loading…") {
  let node = el(id);
  if (node) node.textContent = msg;
}

function set_error(id, msg = "Failed to load") {
  let node = el(id);
  if (node) node.textContent = msg;
}

async function fetch_json(url, { timeout_ms = 12000 } = {}) {
  let ctrl = new AbortController();
  let t = setTimeout(() => ctrl.abort(), timeout_ms);

  try {
    let res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) {
      // try to read text for debugging (optional)
      let text = "";
      try { text = await res.text(); } catch (_) {}
      throw new Error(`HTTP ${res.status} ${res.statusText} | ${text.slice(0, 120)}`);
    }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/* MAP */
let map = null;
let map_layer = null;

function init_map() {
  // Leaflet not loaded?
  if (typeof L === "undefined") {
    console.warn("Leaflet (L) is not loaded. Map disabled.");
    return;
  }

  let map_el = el("nasa-map");
  if (!map_el) {
    console.warn("#nasa-map not found. Map disabled.");
    return;
  }

  map = L.map("nasa-map").setView([20, 0], 2);

  // NOTE: OSM tiles are fine, but keep maxZoom reasonable
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 8,
    attribution: "© OpenStreetMap",
  }).addTo(map);

  map_layer = L.layerGroup().addTo(map);
}

/* ITEMS */
function build_item(title, time, note) {
  let box = document.createElement("div");
  box.className = "nasa-item";

  let top = document.createElement("div");
  top.className = "nasa-item-top";

  let name = document.createElement("div");
  name.className = "nasa-item-name";
  name.textContent = title;

  let t = document.createElement("div");
  t.className = "nasa-item-time";
  t.textContent = time;

  top.append(name, t);

  let desc = document.createElement("div");
  desc.className = "nasa-item-note";
  desc.textContent = clip_text(note, 180);

  box.append(top, desc);
  return box;
}

/* DONKI */
async function load_donki() {
  try {
    let end = new Date();
    let start = new Date();
    start.setDate(end.getDate() - 14);

    let start_str = format_date(start);
    let end_str = format_date(end);

    el("nasa-donki-range").textContent = start_str + " → " + end_str;

    let cme_url =
      "https://api.nasa.gov/DONKI/CME?startDate=" +
      start_str + "&endDate=" + end_str + "&api_key=" + api_key;

    let flr_url =
      "https://api.nasa.gov/DONKI/FLR?startDate=" +
      start_str + "&endDate=" + end_str + "&api_key=" + api_key;

    set_loading("nasa-cme-list");
    set_loading("nasa-flr-list");

    let [cme_data, flr_data] = await Promise.all([
      fetch_json(cme_url),
      fetch_json(flr_url),
    ]);

    let cme_list = Array.isArray(cme_data) ? cme_data : [];
    let flr_list = Array.isArray(flr_data) ? flr_data : [];

    el("nasa-cme-count").textContent = cme_list.length + " found";
    el("nasa-flr-count").textContent = flr_list.length + " found";

    let cme_box = el("nasa-cme-list");
    cme_box.textContent = "";
    if (!cme_list.length) {
      cme_box.append(build_item("No CME", "—", "No CME in selected range."));
    } else {
      cme_list.slice(0, 3).forEach((item) => {
        let id = item.activityID || "CME";
        let time = item.startTime || "";
        let note = item.note || "";
        cme_box.append(build_item(id, time, note));
      });
    }

    let flr_box = el("nasa-flr-list");
    flr_box.textContent = "";
    if (!flr_list.length) {
      flr_box.append(build_item("No FLR", "—", "No solar flares in selected range."));
    } else {
      flr_list.slice(0, 4).forEach((item) => {
        let name = item.classType ? "Flare " + item.classType : "Flare";
        let time = item.peakTime || "";
        let note = item.sourceLocation ? "Source: " + item.sourceLocation : "";
        flr_box.append(build_item(name, time, note));
      });
    }
  } catch (err) {
    console.error("DONKI error:", err);

    el("nasa-cme-count").textContent = "—";
    el("nasa-flr-count").textContent = "—";

    let cme_box = el("nasa-cme-list");
    let flr_box = el("nasa-flr-list");
    if (cme_box) {
      cme_box.textContent = "";
      cme_box.append(build_item("CME load failed", "—", String(err.message || err)));
    }
    if (flr_box) {
      flr_box.textContent = "";
      flr_box.append(build_item("FLR load failed", "—", String(err.message || err)));
    }
  }
}

/* EONET */
function extract_point_from_geometry(geometry_arr) {
  // pick last geometry entry (latest)
  let geo = geometry_arr?.slice(-1)[0];
  if (!geo) return null;

  // Most common: Point
  if (geo.type === "Point" && Array.isArray(geo.coordinates)) {
    let lon = geo.coordinates[0];
    let lat = geo.coordinates[1];
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  // If Polygon / MultiPolygon: try to approximate by first coordinate
  // (simple fallback; not precise centroid)
  if (geo.type === "Polygon") {
    let p = geo.coordinates?.[0]?.[0];
    if (p && Number.isFinite(p[1]) && Number.isFinite(p[0])) {
      return { lat: p[1], lon: p[0] };
    }
  }

  if (geo.type === "MultiPolygon") {
    let p = geo.coordinates?.[0]?.[0]?.[0];
    if (p && Number.isFinite(p[1]) && Number.isFinite(p[0])) {
      return { lat: p[1], lon: p[0] };
    }
  }

  return null;
}

async function load_eonet() {
  try {
    // status=open & limit=20
    let url = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=20";

    set_loading("nasa-eonet-count");
    set_loading("nasa-eonet-list");

    let data = await fetch_json(url);
    let events = data?.events || [];
    el("nasa-eonet-count").textContent = events.length + " open events";

    let list_box = el("nasa-eonet-list");
    list_box.textContent = "";

    events.slice(0, 5).forEach((ev) => {
      let title = ev.title || "Event";
      let category = ev.categories?.[0]?.title || "Unknown";
      list_box.append(build_item(title, category, "Source available"));
    });

    // Map is optional
    if (map_layer) map_layer.clearLayers();

    events.forEach((ev) => {
      if (!map_layer) return;

      let point = extract_point_from_geometry(ev.geometry);
      if (!point) return;

      let marker = L.marker([point.lat, point.lon]).addTo(map_layer);
      marker.bindPopup(ev.title || "Event");
    });
  } catch (err) {
    console.error("EONET error:", err);

    el("nasa-eonet-count").textContent = "Failed";
    let list_box = el("nasa-eonet-list");
    if (list_box) {
      list_box.textContent = "";
      list_box.append(build_item("EONET load failed", "—", String(err.message || err)));
    }
  }
}

/* INIT */
function init() {
  init_map();
  load_donki();
  load_eonet();
}

init();
