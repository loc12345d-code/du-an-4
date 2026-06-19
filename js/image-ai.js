(function () {
  const imageInput = document.getElementById("image-upload");
  const detectBtn = document.getElementById("detect-btn");
  const saveBtn = document.getElementById("save-lesson-btn");
  const image = document.getElementById("ai-image");
  const overlay = document.getElementById("ai-overlay");
  const emptyState = document.getElementById("ai-empty");
  const statusEl = document.getElementById("ai-status");
  const detectedList = document.getElementById("detected-list");
  const wordGrid = document.getElementById("ai-word-grid");
  const manualWord = document.getElementById("manual-word");
  const manualMeaning = document.getElementById("manual-meaning");
  const manualAdd = document.getElementById("manual-add");
  const clearBtn = document.getElementById("clear-ai-words");

  if (!imageInput || !detectBtn || !image || !overlay || !wordGrid) return;

  let model = null;
  let currentWords = [];
  let objectUrl = "";

  const dictionary = {
    bed: ["Cai giuong", "A bed is used for sleeping.", "I sleep in my bed every night."],
    laptop: ["May tinh xach tay", "A laptop is a portable computer used for studying or working.", "I use my laptop to study English."],
    book: ["Quyen sach", "A book has pages that you read.", "The book is on the desk."],
    chair: ["Cai ghe", "A chair is used for sitting.", "She sits on the chair."],
    couch: ["Ghe sofa", "A couch is a comfortable seat for several people.", "The couch is in the living room."],
    "dining table": ["Ban an", "A dining table is used for meals.", "Dinner is on the dining table."],
    tv: ["Ti vi", "A TV shows movies, news, and programs.", "The TV is on the wall."],
    keyboard: ["Ban phim", "A keyboard is used for typing.", "The keyboard is beside the mouse."],
    mouse: ["Chuot may tinh", "A mouse controls the pointer on a computer.", "Click the mouse to open the file."],
    clock: ["Dong ho", "A clock shows the time.", "The clock is above the door."],
    vase: ["Binh hoa", "A vase holds flowers.", "The vase is on the table."],
    "potted plant": ["Cay canh", "A potted plant grows in a container.", "The plant makes the room fresh."],
    backpack: ["Ba lo", "A backpack is a bag carried on your back.", "My backpack is next to the chair."],
    cup: ["Cai coc", "A cup is used for drinking.", "The cup is on the desk."],
    bottle: ["Chai", "A bottle holds water or other drinks.", "The bottle is in my bag."],
    phone: ["Dien thoai", "A phone is used for calls and messages.", "My phone is on the table."],
    "cell phone": ["Dien thoai", "A cell phone is used for calls, messages, and apps.", "My cell phone is charging."],
  };

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function titleCase(value) {
    return value
      .split(" ")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  function ipaFor(word) {
    return "/" + word.toLowerCase().replace(/\s+/g, " ") + "/";
  }

  function makeWordFromDetection(prediction, index) {
    const className = prediction.class;
    const word = titleCase(className);
    const entry = dictionary[className] || [
      "Do vat",
      `A ${className} is an object detected in your image.`,
      `I can see a ${className} in the picture.`,
    ];
    const bbox = prediction.bbox || [40 + index * 30, 40 + index * 30, 80, 80];

    return {
      id: className.replace(/\s+/g, "-") + "-" + index,
      object: className,
      word,
      ipa: ipaFor(className),
      meaning: entry[0],
      category: "AI Image",
      description: entry[1],
      example: entry[2],
      image: image.src,
      confidence: prediction.score || 1,
      bbox: {
        x: bbox[0],
        y: bbox[1],
        width: bbox[2],
        height: bbox[3],
      },
    };
  }

  function mergeDetections(predictions) {
    const seen = new Set();
    return predictions
      .filter((item) => item.score >= 0.42)
      .filter((item) => {
        const key = item.class.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 12);
  }

  async function loadModel() {
    if (model) return model;
    if (!window.cocoSsd) {
      throw new Error("AI model is not available");
    }
    setStatus("Loading image recognition model...");
    model = await window.cocoSsd.load();
    return model;
  }

  async function detectObjects() {
    if (!image.src) return;

    try {
      detectBtn.disabled = true;
      setStatus("Analyzing image...");
      const detector = await loadModel();
      const predictions = await detector.detect(image);
      const detected = mergeDetections(predictions);
      currentWords = detected.map(makeWordFromDetection);

      if (!currentWords.length) {
        setStatus("No confident objects found. Add words manually or try another image.");
      } else {
        setStatus(`${currentWords.length} objects detected. Review and save the lesson.`);
      }

      renderLesson();
    } catch (error) {
      setStatus("AI model could not load. You can still add objects manually.");
    } finally {
      detectBtn.disabled = false;
      saveBtn.disabled = currentWords.length === 0;
    }
  }

  function renderLesson() {
    renderMarkers();
    renderDetectedList();
    renderWordCards();
  }

  function renderMarkers() {
    overlay.innerHTML = "";
    const naturalWidth = image.naturalWidth || image.width || 1;
    const naturalHeight = image.naturalHeight || image.height || 1;

    currentWords.forEach((item, index) => {
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "ai-marker";
      marker.textContent = index + 1;
      marker.style.left = ((item.bbox.x + item.bbox.width / 2) / naturalWidth) * 100 + "%";
      marker.style.top = ((item.bbox.y + item.bbox.height / 2) / naturalHeight) * 100 + "%";
      marker.setAttribute("aria-label", `${item.word}, ${item.meaning}`);
      marker.addEventListener("click", () => focusWord(item.word));
      overlay.appendChild(marker);
    });
  }

  function renderDetectedList() {
    if (!detectedList) return;
    detectedList.innerHTML = currentWords.length
      ? currentWords
          .map(
            (item) => `
              <button type="button" class="detected-pill" data-word="${escapeHtml(item.word)}">
                ${escapeHtml(item.word)}
                <span>${Math.round((item.confidence || 1) * 100)}%</span>
              </button>
            `,
          )
          .join("")
      : '<p class="status-text">No objects yet.</p>';

    detectedList.querySelectorAll(".detected-pill").forEach((button) => {
      button.addEventListener("click", () => focusWord(button.dataset.word));
    });
  }

  function renderWordCards() {
    wordGrid.innerHTML = currentWords.length
      ? currentWords.map(createAiWordCard).join("")
      : '<article class="empty-state"><h2>No vocabulary yet</h2><p>Upload an image and run detection to generate words.</p></article>';

    wordGrid.querySelectorAll(".speak-word").forEach((button) => {
      button.addEventListener("click", () => speak(button.dataset.word));
    });

    wordGrid.querySelectorAll(".learn-toggle").forEach((button) => {
      button.addEventListener("click", () => {
        if (window.storage) window.storage.addLearned(button.dataset.word);
        button.textContent = "Learned";
        button.classList.add("is-learned");
      });
    });
  }

  function createAiWordCard(item) {
    return `
      <article class="word-card ai-word-card" data-word="${escapeHtml(item.word)}">
        <div class="word-card-top">
          <div>
            <span class="tag">${escapeHtml(item.category)}</span>
            <h2>${escapeHtml(item.word)}</h2>
            <p class="ipa">${escapeHtml(item.ipa)}</p>
          </div>
          <span class="learn-badge">${Math.round((item.confidence || 1) * 100)}%</span>
        </div>
        <p class="meaning">${escapeHtml(item.meaning)}</p>
        <p class="example">${escapeHtml(item.example)}</p>
        <p class="description">${escapeHtml(item.description)}</p>
        <div class="card-actions">
          <button type="button" class="btn speak-word" data-word="${escapeHtml(item.word)}">Listen</button>
          <button type="button" class="btn learn-toggle" data-word="${escapeHtml(item.word)}">Mark learned</button>
        </div>
      </article>
    `;
  }

  function focusWord(word) {
    const card = wordGrid.querySelector(`[data-word="${CSS.escape(word)}"]`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("is-highlighted");
    setTimeout(() => card.classList.remove("is-highlighted"), 900);
  }

  function addManualWord() {
    const word = manualWord.value.trim();
    if (!word) return;

    const meaning = manualMeaning.value.trim() || "Do vat";
    const lower = word.toLowerCase();
    const manualItem = makeWordFromDetection(
      {
        class: lower,
        score: 1,
        bbox: [image.naturalWidth * 0.45 || 120, image.naturalHeight * 0.45 || 120, 90, 90],
      },
      currentWords.length,
    );

    manualItem.word = titleCase(lower);
    manualItem.meaning = meaning;
    manualItem.description = `A ${lower} is an object from your custom image lesson.`;
    manualItem.example = `I can see a ${lower} in the picture.`;
    currentWords.push(manualItem);
    manualWord.value = "";
    manualMeaning.value = "";
    saveBtn.disabled = false;
    setStatus("Manual word added to the lesson.");
    renderLesson();
  }

  function saveLesson() {
    if (!currentWords.length || !window.storage) return;
    window.storage.saveGeneratedWords(currentWords);
    setStatus(`${currentWords.length} AI words saved. They now appear in Vocabulary and Review.`);
  }

  function loadSavedWords() {
    if (!window.storage) return;
    const saved = window.storage.getGeneratedWords();
    if (!saved.length) {
      renderWordCards();
      renderDetectedList();
      return;
    }

    currentWords = saved;
    setStatus(`${saved.length} saved AI words loaded. Upload a new image to create another lesson.`);
    saveBtn.disabled = false;
    renderWordCards();
    renderDetectedList();
  }

  function clearSavedWords() {
    if (!window.storage) return;
    window.storage.clearGeneratedWords();
    currentWords = [];
    setStatus("Saved AI words cleared.");
    saveBtn.disabled = true;
    renderLesson();
  }

  function speak(word) {
    if (window.audioTools) window.audioTools.speakWord(word);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  imageInput.addEventListener("change", () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    image.src = objectUrl;
    image.hidden = false;
    emptyState.hidden = true;
    overlay.innerHTML = "";
    currentWords = [];
    saveBtn.disabled = true;
    detectBtn.disabled = false;
    setStatus("Image loaded. Run AI detection to create a lesson.");
    renderLesson();
  });

  image.addEventListener("load", () => {
    renderMarkers();
  });

  detectBtn.addEventListener("click", detectObjects);
  saveBtn.addEventListener("click", saveLesson);
  manualAdd.addEventListener("click", addManualWord);
  clearBtn.addEventListener("click", clearSavedWords);

  loadSavedWords();
})();
