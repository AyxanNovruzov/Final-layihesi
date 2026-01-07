let url = "https://api.rss2json.com/v1/api.json?rss_url=https://www.nasa.gov/rss/dyn/breaking_news.rss";

let newsItems = [];

let fallbackImageUrl = "https://via.placeholder.com/600x400?text=NASA";

let minImageHeight = 230;
let minImageWidth = 300;

let showCount = 3;

function normalizeUrl(imageUrl) {
    if (!imageUrl) return "";
    return imageUrl.trim().replace(/^http:\/\//i, "https://");
}

function fromSrcset(srcsetValue) {
    if (!srcsetValue) return "";
    return srcsetValue.split(",")[0].trim().split(" ")[0].trim();
}

function extractImage(item) {
    if (item.thumbnail) return normalizeUrl(item.thumbnail);

    if (item.enclosure && item.enclosure.link) {
        return normalizeUrl(item.enclosure.link);
    }

    let html = item.content || item.description || "";

    let match = html.match(/<img[^>]+(?:src|data-src)=['"]([^'">]+)['"]/i);
    if (match && match[1]) return normalizeUrl(match[1]);

    return "";
}

function checkImageSize(imageUrl) {
    return new Promise(function (resolve) {
        if (!imageUrl) return resolve(false);

        let imageElement = new Image();
        imageElement.loading = "eager";
        imageElement.referrerPolicy = "no-referrer";

        imageElement.onload = function () {
            let naturalWidth = imageElement.naturalWidth || 0;
            let naturalHeight = imageElement.naturalHeight || 0;
            resolve(naturalWidth >= minImageWidth && naturalHeight >= minImageHeight);
        };

        imageElement.onerror = function () {
            resolve(false);
        };

        imageElement.src = imageUrl;
    });
}

function buildValidNewsItems(items) {
    let validItems = [];

    let maxCheck = 80;
    let itemsToCheck = (items || []).slice(0, maxCheck);

    let chain = Promise.resolve();

    itemsToCheck.forEach(function (item) {
        chain = chain.then(function () {
            if (validItems.length >= showCount) return;

            let imageUrl = extractImage(item);

            return checkImageSize(imageUrl).then(function (isValid) {
                if (isValid) {
                    item._img = imageUrl;
                    validItems.push(item);
                }
            });
        });
    });

    return chain.then(function () {
        return validItems;
    });
}

function renderCards() {
    let containerElement = document.getElementById("news-container");

    containerElement.textContent = "";

    newsItems.slice(0, showCount).forEach(function (item, index) {
  let imageUrl = item._img || fallbackImageUrl;

  let cardElement = document.createElement("div");
  cardElement.className = "card";

  let cardImageWrapper = document.createElement("div");
  cardImageWrapper.className = "card-image";

  let cardImage = document.createElement("img");
  cardImage.src = imageUrl;
  cardImage.alt = "";

  cardImage.decoding = "async";
  cardImage.loading = index < 6 ? "eager" : "lazy"; 
  cardImage.referrerPolicy = "no-referrer";

  cardImage.width = 600;
  cardImage.height = 230;

  cardImage.onerror = function () {
    cardImage.onerror = null;
    cardImage.src = fallbackImageUrl;
  };

  cardImageWrapper.append(cardImage);

  let cardContent = document.createElement("div");
  cardContent.className = "card-content";

  let cardDate = document.createElement("div");
  cardDate.className = "card-date";
  cardDate.textContent = new Date(item.pubDate).toLocaleDateString();

  let cardTitle = document.createElement("div");
  cardTitle.className = "card-title";
  cardTitle.textContent = item.title || "";

  let cardDescription = document.createElement("div");
  cardDescription.className = "card-description";
  cardDescription.innerHTML = item.description || "";

  let learnMoreLink = document.createElement("a");
  learnMoreLink.className = "learn-more";
  learnMoreLink.href = item.link;
  learnMoreLink.target = "_blank";
  learnMoreLink.rel = "noopener noreferrer";
  learnMoreLink.textContent = "Learn More →";

  cardContent.append(cardDate, cardTitle, cardDescription, learnMoreLink);

  cardElement.append(cardImageWrapper, cardContent);

  containerElement.append(cardElement);
});

}

fetch(url)
    .then(function (response) {
        return response.json();
    })
    .then(function (data) {
        return buildValidNewsItems(data.items);
    })
    .then(function (validItems) {
        newsItems = validItems;
        renderCards();
    })
    .catch(function (error) {
        console.error("API error:", error);
    });