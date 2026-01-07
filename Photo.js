let HERO_BG_URL = "./images/nasa50.png";
let SEARCH_ICON_URL = "./images/search1.svg";

let API_BASE = "https://images-api.nasa.gov";
let PAGE_SIZE = 100;

let MIN_W = 300;
let MIN_H = 230;

let BATCH_RENDER = 15;

let defaultQuery = "mars";

let LS_KEY_SAVED_MAP = "nasa_saved_map_v1";
let viewMode = "all";


let page = 1;
let isLoading = false;

let activeQuery = "";

let models = [];
let rendered = 0;


let hero = document.querySelector(".hero");
let container = document.querySelector(".news-container");
let loadMoreBtn = document.querySelector(".load-more");


let uiSearchInput = null;
let uiSearchBtn = null;
let uiSavedToggle = null;
let uiSavedCount = null;


function buildHero() {
    hero.style.backgroundImage = "url('" + HERO_BG_URL + "')";

    let inner = document.createElement("div");
    inner.className = "hero-inner";

    let title = document.createElement("div");
    title.className = "hero-title";
    title.append(document.createTextNode("NASA "));
    let accent = document.createElement("span");
    accent.className = "accent";
    accent.append(document.createTextNode("Archive"));
    title.append(accent);

    let sub = document.createElement("div");
    sub.className = "hero-sub";
    sub.append(document.createTextNode("Browse NASA’s image library by keyword"));

    let row = document.createElement("div");
    row.className = "search-row";

    let box = document.createElement("div");
    box.className = "search-box";


    let input = document.createElement("input");
    input.className = "search-input";
    input.type = "text";
    input.placeholder = "Search (e.g. Mars, Hubble, Earth...)";

    let btn = document.createElement("button");
    btn.type = "button";
    btn.className = "search-btn";

    let btnIcon = document.createElement("img");
    btnIcon.className = "icon-img";
    btnIcon.src = SEARCH_ICON_URL;
    btnIcon.alt = "Search";
    btnIcon.loading = "lazy";
    btnIcon.referrerPolicy = "no-referrer";

    let btnText = document.createElement("span");
    btnText.append(document.createTextNode("Search"));

    btn.append(btnIcon);
    btn.append(btnText);

    box.append(input);

    row.append(box);
    row.append(btn);

    let savedRow = document.createElement("div");
    savedRow.className = "saved-row";

    let savedBtn = document.createElement("button");
    savedBtn.type = "button";
    savedBtn.className = "saved-toggle";
    savedBtn.setAttribute("aria-pressed", "false");

    let savedLabel = document.createElement("span");
    savedLabel.className = "label";
    savedLabel.textContent = "Saved";

    let savedMeta = document.createElement("span");
    savedMeta.className = "meta";
    savedMeta.textContent = "(0)";
    uiSavedCount = savedMeta;

    let caret = document.createElement("span");
    caret.className = "caret";

    savedBtn.append(savedLabel, savedMeta, caret);
    savedRow.append(savedBtn);

    inner.append(title);
    inner.append(sub);
    inner.append(row);
    inner.append(savedRow);

    hero.append(inner);

    uiSearchInput = input;
    uiSearchBtn = btn;
    uiSavedToggle = savedBtn;

    uiSearchBtn.addEventListener("click", () => {

        setViewMode("all");
        runSearch(uiSearchInput.value);
    });

    uiSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            setViewMode("all");
            runSearch(uiSearchInput.value);
        }
    });


    uiSavedToggle.addEventListener("click", () => {
        if (viewMode === "saved") {

            setViewMode("all");
            runSearch(uiSearchInput.value);
        } else {
            setViewMode("saved");
            renderSavedOnly();
        }
    });


    updateSavedCountUI();
}

function setViewMode(mode) {
    viewMode = mode === "saved" ? "saved" : "all";

    if (uiSavedToggle) {
        let isSaved = viewMode === "saved";
        uiSavedToggle.classList.toggle("active", isSaved);
        uiSavedToggle.setAttribute("aria-pressed", String(isSaved));
    }


    if (viewMode === "saved") {
        setLoadMoreState("Load More", true);
    }
}


function setLoadMoreState(text, disabled) {
    loadMoreBtn.textContent = text;
    loadMoreBtn.disabled = !!disabled;
}

function clearGrid() {
    while (container.firstChild) container.removeChild(container.firstChild);
}

function normalizeUrl(u) {
    if (!u) return "";
    return String(u).trim().replace(/^http:\/\//i, "https://");
}


function isoFromNasaDate(dateCreated) {
    return String(dateCreated || "").trim().slice(0, 10);
}

function formatDate(dateCreated) {

    let iso = isoFromNasaDate(dateCreated);
    if (!iso) return "";
    let dt = new Date(iso + "T00:00:00");
    if (isNaN(dt.getTime())) return iso;
    return dt.toLocaleDateString();
}

function pickThumb(item) {
    let links = Array.isArray(item && item.links) ? item.links : [];
    let preview = links.find(l => l && l.rel === "preview" && typeof l.href === "string");
    let firstAny = links.find(l => l && typeof l.href === "string");
    let href = (preview && preview.href) || (firstAny && firstAny.href) || "";
    return normalizeUrl(href);
}

function getData(item) {
    return (item && item.data && item.data[0]) ? item.data[0] : null;
}

function buildItemUrl(nasaId) {
    if (!nasaId) return "https://images.nasa.gov/";
    return "https://images.nasa.gov/details/" + encodeURIComponent(nasaId);
}

function checkImageSize(imgUrl) {
    return new Promise((resolve) => {
        if (!imgUrl) return resolve(false);
        let img = new Image();
        img.referrerPolicy = "no-referrer";
        img.onload = () => resolve((img.naturalWidth || 0) >= MIN_W && (img.naturalHeight || 0) >= MIN_H);
        img.onerror = () => resolve(false);
        img.src = imgUrl;
    });
}


function safeJsonParse(s, fallback) {
    try { return JSON.parse(s); } catch { return fallback; }
}

function loadSavedMap() {
    let raw = localStorage.getItem(LS_KEY_SAVED_MAP);
    let obj = safeJsonParse(raw, {});
    if (!obj || typeof obj !== "object") return {};
    return obj;
}

function saveSavedMap(mapObj) {
    localStorage.setItem(LS_KEY_SAVED_MAP, JSON.stringify(mapObj || {}));
}

function isSaved(id) {
    if (!id) return false;
    let m = loadSavedMap();
    return !!m[id];
}

function toggleSaved(model) {
    if (!model || !model.id) return { saved: false };

    let mapObj = loadSavedMap();

    if (mapObj[model.id]) {
        delete mapObj[model.id];
        saveSavedMap(mapObj);
        updateSavedCountUI();
        return { saved: false };
    } else {

        mapObj[model.id] = model;
        saveSavedMap(mapObj);
        updateSavedCountUI();
        return { saved: true };
    }
}

function updateSavedCountUI() {
    if (!uiSavedCount) return;
    let mapObj = loadSavedMap();
    let count = Object.keys(mapObj).length;
    uiSavedCount.textContent = "(" + count + ")";
}

function renderSavedOnly() {
    clearGrid();

    let mapObj = loadSavedMap();
    let savedModels = Object.values(mapObj || {});

    if (!savedModels.length) {
        setLoadMoreState("No saved items", true);
        return;
    }


    setLoadMoreState("Load More", true);


    for (let m of savedModels) {
        container.append(createCard(m));
    }
}


function starSvg(saved) {

    let path = "M12 2.2l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.8 6.1 20.4l1.2-6.6L2.4 9.2l6.7-.9L12 2.2z";
    if (saved) {
        return `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path class="star-filled" d="${path}"></path>
      </svg>
    `;
    }
    return `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path class="star-outline" d="${path}"></path>
    </svg>
  `;
}


function createCard(model) {
    let card = document.createElement("div");
    card.className = "card";

    let cardImage = document.createElement("div");
    cardImage.className = "card-image";

    let img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.src = model.img;

    img.addEventListener("error", () => card.remove());
    cardImage.append(img);

    let star = document.createElement("button");
    star.type = "button";
    star.className = "star-btn";
    star.setAttribute("aria-label", "Save");
    star.setAttribute("title", "Save");

    let savedNow = isSaved(model.id);
    star.innerHTML = starSvg(savedNow);

    star.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        let res = toggleSaved(model);
        star.innerHTML = starSvg(res.saved);


        if (viewMode === "saved" && !res.saved) {
            card.remove();


            if (!container.children.length) {
                setLoadMoreState("No saved items", true);
            }
        }
    });

    cardImage.append(star);

    let content = document.createElement("div");
    content.className = "card-content";

    let dateEl = document.createElement("div");
    dateEl.className = "card-date";
    dateEl.append(document.createTextNode(model.dateHuman));

    let titleEl = document.createElement("div");
    titleEl.className = "card-title";
    titleEl.append(document.createTextNode(model.title));

    let descEl = document.createElement("div");
    descEl.className = "card-description";
    descEl.append(document.createTextNode(model.desc));

    let link = document.createElement("a");
    link.className = "learn-more";
    link.href = model.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.append(document.createTextNode("Learn More →"));

    content.append(dateEl, titleEl, descEl, link);
    card.append(cardImage, content);
    return card;
}


function matchesFilters(model) {
    let q = (activeQuery || "").toLowerCase();
    if (!q) return true;

    let text = (model.title + " " + model.desc).toLowerCase();
    return text.includes(q);
}

function getFetchQuery() {
    let q = String(activeQuery || "").trim();
    return q ? q : defaultQuery;
}


async function fetchPage() {
    let url = new URL(API_BASE + "/search");
    url.searchParams.set("q", getFetchQuery());
    url.searchParams.set("media_type", "image");
    url.searchParams.set("page", String(page));
    url.searchParams.set("page_size", String(PAGE_SIZE));

    let res = await fetch(url.toString());
    if (!res.ok) throw new Error("HTTP " + res.status);

    let json = await res.json();
    let items = (json && json.collection && Array.isArray(json.collection.items)) ? json.collection.items : [];
    page += 1;
    return items;
}

async function itemToModel(item) {
    let d = getData(item);
    if (!d) return null;

    let imgUrl = pickThumb(item);
    if (!imgUrl) return null;


    let ok = await checkImageSize(imgUrl);
    if (!ok) return null;

    let dateISO = isoFromNasaDate(d.date_created);
    if (!dateISO) return null;

    let nasaId = (d.nasa_id || "").trim();
    if (!nasaId) return null;

    let model = {
        id: nasaId,
        img: imgUrl,
        dateISO: dateISO,
        dateHuman: formatDate(d.date_created),
        title: d.title || "Untitled",
        desc: (d.description_508 || d.description || "").trim(),
        url: buildItemUrl(nasaId)
    };

    if (!model.desc) model.desc = model.title;
    return model;
}


async function fillModelsUntil(targetCount) {
    let safety = 0;

    while (models.length < targetCount) {
        safety += 1;
        if (safety > 35) break;

        let items = await fetchPage();
        if (!items.length) break;

        for (let it of items) {
            let m = await itemToModel(it);
            if (!m) continue;
            if (matchesFilters(m)) models.push(m);
            if (models.length >= targetCount) break;
        }
    }
}

function renderNextBatch() {
    let end = Math.min(rendered + BATCH_RENDER, models.length);
    while (rendered < end) {
        container.append(createCard(models[rendered]));
        rendered += 1;
    }
}


async function runSearch(queryText) {

    if (viewMode === "saved") return;

    activeQuery = String(queryText || "").trim();

    page = 1;
    models = [];
    rendered = 0;

    clearGrid();
    setLoadMoreState("Loading...", true);

    try {
        await fillModelsUntil(BATCH_RENDER);
        renderNextBatch();

        if (models.length === 0) {
            setLoadMoreState("No Results", true);
            return;
        }

        setLoadMoreState("Load More", false);
    } catch (e) {
        console.error(e);
        setLoadMoreState("Load More", false);
    }
}

// LOAD MORE
async function loadMore() {
    if (viewMode === "saved") return;
    if (isLoading) return;

    isLoading = true;
    setLoadMoreState("Loading...", true);

    try {
        let target = rendered + BATCH_RENDER;

        if (models.length < target) {
            await fillModelsUntil(target);
        }

        let before = rendered;
        renderNextBatch();
        let added = rendered - before;

        if (added === 0) {
            setLoadMoreState("No more results", true);
            return;
        }

        setLoadMoreState("Load More", false);
    } catch (e) {
        console.error(e);
        setLoadMoreState("Load More", false);
    } finally {
        isLoading = false;
    }
}

loadMoreBtn.addEventListener("click", loadMore);


buildHero();
setViewMode("all");
runSearch(defaultQuery);