let ISS_API = "https://api.wheretheiss.at/v1/satellites/25544";
let YT_VIDEO_ID = "gvpXSDt5MbI";

function getHoursPassedSinceMidnightUTC() {
  let now = new Date();
  let midnightUTC = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    0, 0, 0
  ));
  return (now.getTime() - midnightUTC.getTime()) / 1000 / 3600;
}

async function updateISS() {
  try {
    let res = await fetch(ISS_API);
    if (!res.ok) throw new Error("ISS API error: " + res.status);

    let iss = await res.json();

    let velocity = Number(iss.velocity);
    let altitude = Number(iss.altitude);
    let footprint = Number(iss.footprint);

    if (!isFinite(velocity)) velocity = 0;
    if (!isFinite(altitude)) altitude = 0;
    if (!isFinite(footprint)) footprint = 0;

    let visibility = iss.visibility;
    if (!visibility) visibility = "—";

    let hoursPassed = getHoursPassedSinceMidnightUTC();
    let distanceToday = velocity * hoursPassed;

    let distanceEl = document.querySelector("#iss-distance-today");
    if (distanceEl) distanceEl.textContent = distanceToday.toFixed(2) + " km";

    let altEl = document.querySelector("#iss-altitude");
    if (altEl) altEl.textContent = altitude.toFixed(0) + " km";

    let speedEl = document.querySelector("#iss-speed");
    if (speedEl) speedEl.textContent = velocity.toFixed(0) + " km/h";

    let visEl = document.querySelector("#iss-visibility");
    if (visEl) visEl.textContent = visibility;

    let footEl = document.querySelector("#iss-footprint");
    if (footEl) {
      if (footprint > 0) footEl.textContent = footprint.toFixed(0) + " km";
      else footEl.textContent = "— km";
    }

    let coordsEl = document.querySelector("#iss-coords");
    if (coordsEl) {
      let lat = Number(iss.latitude);
      let lon = Number(iss.longitude);

      if (isFinite(lat) && isFinite(lon)) {
        coordsEl.textContent = lat.toFixed(2) + ", " + lon.toFixed(2);
      } else {
        coordsEl.textContent = "—";
      }
    }
  } catch (err) {
    console.error(err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  let modal = document.querySelector("#video-modal");
  let video = document.querySelector("#yt-video");
  let openBtn = document.querySelector("#open-stream");
  let closeBackdrop = document.querySelector("#close-stream");
  let closeBtn = document.querySelector("#close-stream-btn");

  function openStream() {
    if (!modal || !video) return;

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");

    video.src = "https://www.youtube.com/embed/" + YT_VIDEO_ID + "?autoplay=1&mute=1&rel=0";
    video.focus();
  }

  function closeStream() {
    if (!modal || !video) return;

    let active = document.activeElement;
    if (active && modal.contains(active)) active.blur();

    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");

    video.src = "";
  }

  if (openBtn) openBtn.addEventListener("click", openStream);
  if (closeBackdrop) closeBackdrop.addEventListener("click", closeStream);
  if (closeBtn) closeBtn.addEventListener("click", closeStream);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal && modal.classList.contains("show")) closeStream();
    }
  });

  updateISS();
  setInterval(updateISS, 5000);
});
