// Creates vocabulary hotspots from JSON, with a JS fallback for file:// usage.
(function () {
  const ROOM_JSON = "data/bedroom.json";
  const image = document.getElementById("room-image");
  const hotspotsEl = document.getElementById("hotspots");
  const popup = document.getElementById("vocab-popup");
  const pImage = document.getElementById("p-image");
  const pCategory = document.getElementById("p-category");
  const pWord = document.getElementById("p-word");
  const pIpa = document.getElementById("p-ipa");
  const pMeaning = document.getElementById("p-meaning");
  const pExample = document.getElementById("p-example");
  const pDesc = document.getElementById("p-desc");
  const pPlay = document.getElementById("p-play");
  const pPrev = document.getElementById("p-prev");
  const pNext = document.getElementById("p-next");
  const pMore = document.getElementById("p-more");
  const pLearned = document.getElementById("p-learned");
  const pClose = document.getElementById("popup-close");
  const statusEl = document.getElementById("room-status");

  if (!image || !hotspotsEl || !popup) return;

  let objects = [];
  let currentIndex = -1;
  let currentButton = null;
  let longHoverTimer = null;
  let hideTimer = null;
  let touchTimer = null;

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function fetchData() {
    return fetch(ROOM_JSON)
      .then((r) => {
        if (!r.ok) throw new Error("Could not load room JSON");
        return r.json();
      })
      .catch(() => {
        if (Array.isArray(window.roomData)) {
          setStatus("Using built-in data. Start a local server to load JSON files.");
          return window.roomData;
        }
        setStatus("No vocabulary data found.");
        return [];
      });
  }

  function createHotspots(data) {
    objects = data;
    hotspotsEl.innerHTML = "";

    if (!data.length) {
      setStatus("No objects available for this room.");
      return;
    }

    setStatus(data.length + " objects ready. Hover, tab, or tap a marker.");

    data.forEach((obj, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "hotspot";
      el.title = obj.word;
      el.textContent = i + 1;
      el.dataset.index = i;
      el.setAttribute("aria-label", `${obj.word}, ${obj.meaning}`);
      el.setAttribute("aria-describedby", "room-status");
      if (isLearned(obj.word)) el.classList.add("learned");

      positionElement(el, obj);
      el.addEventListener("mouseenter", openFromEvent);
      el.addEventListener("mouseleave", onLeave);
      el.addEventListener("focus", openFromEvent);
      el.addEventListener("blur", onLeave);
      el.addEventListener("click", onClick);
      el.addEventListener("keydown", onMarkerKeyDown);
      el.addEventListener("touchstart", onTouchStart, { passive: true });
      el.addEventListener("touchend", onTouchEnd);
      el.addEventListener("touchcancel", onTouchEnd);
      hotspotsEl.appendChild(el);
    });
  }

  function positionElement(el, obj) {
    const imgW = image.naturalWidth || image.width;
    const imgH = image.naturalHeight || image.height;

    if (!imgW || !imgH) {
      image.addEventListener("load", () => positionElement(el, obj), { once: true });
      return;
    }

    const rect = image.getBoundingClientRect();
    el.style.left = obj.position.x * (rect.width / imgW) + "px";
    el.style.top = obj.position.y * (rect.height / imgH) + "px";
  }

  function showPopup(index, targetEl) {
    const obj = objects[index];
    if (!obj) return;

    currentIndex = index;
    currentButton = targetEl || hotspotsEl.querySelector(`[data-index="${index}"]`);
    pLearned.textContent = isLearned(obj.word) ? "Learned" : "Mark learned";
    pLearned.classList.toggle("is-learned", isLearned(obj.word));
    pWord.textContent = obj.word;
    pIpa.textContent = obj.ipa || "";
    pMeaning.textContent = obj.meaning || "";
    pExample.textContent = obj.example || "";
    pDesc.textContent = obj.description || "";
    pDesc.hidden = true;

    if (pCategory) pCategory.textContent = obj.category || "Vocabulary";
    if (pImage) {
      pImage.src = obj.image || "images/bedroom.png";
      pImage.alt = obj.word + " illustration";
    }

    popup.style.visibility = "hidden";
    popup.hidden = false;
    positionPopup(currentButton);
    popup.style.visibility = "";
  }

  function openFromEvent(e) {
    clearHideTimer();
    const index = Number(e.currentTarget.dataset.index);
    showPopup(index, e.currentTarget);
    longHoverTimer = setTimeout(() => {
      pDesc.hidden = false;
    }, 650);
  }

  function onClick(e) {
    clearHideTimer();
    const index = Number(e.currentTarget.dataset.index);
    showPopup(index, e.currentTarget);
    playObject(objects[index]);
  }

  function onMarkerKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick(e);
    }
  }

  function onTouchStart(e) {
    const target = e.currentTarget;
    const index = Number(target.dataset.index);
    touchTimer = window.setTimeout(() => {
      clearHideTimer();
      showPopup(index, target);
    }, 520);
  }

  function onTouchEnd() {
    if (touchTimer) {
      clearTimeout(touchTimer);
      touchTimer = null;
    }
  }

  function showRelative(step) {
    if (!objects.length) return;
    const nextIndex = (currentIndex + step + objects.length) % objects.length;
    const target = hotspotsEl.querySelector(`[data-index="${nextIndex}"]`);
    showPopup(nextIndex, target);
    if (target) target.focus({ preventScroll: true });
  }

  function hidePopup() {
    popup.hidden = true;
    currentIndex = -1;
    currentButton = null;
    clearLongHover();
    clearHideTimer();
  }

  function onLeave() {
    clearLongHover();
    clearHideTimer();
    hideTimer = window.setTimeout(hidePopup, 140);
  }

  function clearLongHover() {
    if (longHoverTimer) {
      clearTimeout(longHoverTimer);
      longHoverTimer = null;
    }
  }

  function clearHideTimer() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  function positionPopup(targetEl) {
    if (!targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    const popupRect = popup.getBoundingClientRect();
    const margin = 12;
    let left = rect.left + rect.width / 2;
    let top = rect.top - margin;
    let translateY = "-100%";

    if (top - popupRect.height < margin) {
      top = rect.bottom + margin;
      translateY = "0";
    }

    left = Math.min(left, window.innerWidth - popupRect.width / 2 - margin);
    left = Math.max(left, popupRect.width / 2 + margin);

    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    popup.style.transform = `translate(-50%, ${translateY})`;
  }

  function playObject(obj) {
    if (!obj) return;
    const src = obj.audio ? (obj.audio.startsWith("audio/") ? obj.audio : "audio/" + obj.audio) : "";
    if (window.audioTools) {
      window.audioTools.playAudio(src, obj.word);
    }
    markLearned(obj.word);
  }

  function markLearned(word) {
    if (window.storage && typeof window.storage.addLearned === "function") {
      window.storage.addLearned(word);
    }

    hotspotsEl.querySelectorAll(".hotspot").forEach((el) => {
      const obj = objects[Number(el.dataset.index)];
      if (obj && obj.word === word) el.classList.add("learned");
    });

    if (window.updateProgressSummary) window.updateProgressSummary();
  }

  function isLearned(word) {
    return Boolean(window.storage && window.storage.hasLearned(word));
  }

  pPlay.addEventListener("click", () => playObject(objects[currentIndex]));
  pPrev.addEventListener("click", () => showRelative(-1));
  pNext.addEventListener("click", () => showRelative(1));
  pMore.addEventListener("click", () => {
    pDesc.hidden = !pDesc.hidden;
  });
  pLearned.addEventListener("click", () => {
    const obj = objects[currentIndex];
    if (!obj) return;
    markLearned(obj.word);
    pLearned.textContent = "Learned";
    pLearned.classList.add("is-learned");
  });
  pClose.addEventListener("click", hidePopup);
  popup.addEventListener("mouseenter", clearHideTimer);
  popup.addEventListener("mouseleave", onLeave);

  window.addEventListener("click", (event) => {
    if (!popup.hidden && !popup.contains(event.target) && !event.target.closest(".hotspot")) {
      hidePopup();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (popup.hidden) return;
    if (event.key === "Escape") hidePopup();
    if (event.key === "ArrowLeft") showRelative(-1);
    if (event.key === "ArrowRight") showRelative(1);
  });

  window.addEventListener("resize", () => {
    for (const el of hotspotsEl.children) {
      positionElement(el, objects[Number(el.dataset.index)]);
    }
    if (!popup.hidden && currentButton) positionPopup(currentButton);
  });

  if (image.complete) {
    fetchData().then(createHotspots);
  } else {
    image.addEventListener("load", () => fetchData().then(createHotspots), { once: true });
    image.addEventListener("error", () => setStatus("Image not found: images/bedroom.png"));
  }
})();
