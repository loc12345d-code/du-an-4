const DAILY_GOAL = 5;

document.addEventListener("DOMContentLoaded", () => {
  updateProgressSummary();

  if (document.getElementById("vocab-list")) {
    initVocabularyPage();
  }

  if (document.getElementById("review-list")) {
    initReviewPage();
  }
});

function initVocabularyPage() {
  const searchInput = document.getElementById("vocab-search");
  const categoryFilter = document.getElementById("category-filter");
  const statusButtons = document.querySelectorAll("[data-status]");
  const toggleView = document.getElementById("toggle-view");
  const vocabList = document.getElementById("vocab-list");

  if (!vocabList) return;

  let isFlashcard = false;
  let filterText = "";
  let category = "all";
  let status = "all";

  populateCategoryFilter(categoryFilter);

  function render() {
    const items = getFilteredWords(filterText, category, status);
    vocabList.classList.toggle("flashcard-grid", isFlashcard);
    vocabList.innerHTML = items.length
      ? items.map((item) => createVocabCard(item, isFlashcard)).join("")
      : createEmptyState("No matching words", "Try another keyword or filter.");

    vocabList.querySelectorAll(".learn-toggle").forEach((button) => {
      button.addEventListener("click", () => {
        const word = button.dataset.word;
        if (!word || !window.storage) return;
        window.storage.addLearned(word);
        render();
        updateProgressSummary();
      });
    });

    vocabList.querySelectorAll(".speak-word").forEach((button) => {
      button.addEventListener("click", () => speak(button.dataset.word));
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      filterText = event.target.value || "";
      render();
    });
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", (event) => {
      category = event.target.value;
      render();
    });
  }

  statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      status = button.dataset.status || "all";
      statusButtons.forEach((item) => item.classList.toggle("active", item === button));
      render();
    });
  });

  if (toggleView) {
    toggleView.addEventListener("click", () => {
      isFlashcard = !isFlashcard;
      toggleView.textContent = isFlashcard ? "Switch to grid" : "Switch to flashcards";
      render();
    });
  }

  render();
}

function getFilteredWords(filterText, category, status) {
  const query = filterText.trim().toLowerCase();
  return getWordBank().filter((item) => {
    const learned = isLearned(item.word);
    const matchesQuery =
      !query ||
      item.word.toLowerCase().includes(query) ||
      item.meaning.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);
    const matchesCategory = category === "all" || item.category === category;
    const matchesStatus =
      status === "all" ||
      (status === "learned" && learned) ||
      (status === "unlearned" && !learned);

    return matchesQuery && matchesCategory && matchesStatus;
  });
}

function populateCategoryFilter(select) {
  if (!select) return;
  const categories = [...new Set(getWordBank().map((item) => item.category))].sort();
  select.innerHTML =
    '<option value="all">All categories</option>' +
    categories.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join("");
}

function createVocabCard(item, flashcard) {
  const learned = isLearned(item.word);
  const cardClass = flashcard ? "word-card flashcard" : "word-card";
  return `
    <article class="${cardClass}" data-word="${escapeHtml(item.word)}">
      <div class="word-card-top">
        <div>
          <span class="tag">${escapeHtml(item.category || "Vocabulary")}</span>
          <h2>${escapeHtml(item.word)}</h2>
          <p class="ipa">${escapeHtml(item.ipa || "")}</p>
        </div>
        <span class="learn-badge ${learned ? "done" : ""}">${learned ? "Learned" : "New"}</span>
      </div>
      <p class="meaning">${escapeHtml(item.meaning || "")}</p>
      <p class="example">${escapeHtml(item.example || "")}</p>
      <p class="description">${escapeHtml(item.description || "")}</p>
      <div class="card-actions">
        <button type="button" class="btn speak-word" data-word="${escapeHtml(item.word)}">Listen</button>
        <button type="button" class="btn learn-toggle" data-word="${escapeHtml(item.word)}">
          ${learned ? "Learned" : "Mark learned"}
        </button>
      </div>
    </article>
  `;
}

function initReviewPage() {
  renderReviewList();
  renderReviewStats();
  initReviewQuiz();
}

function renderReviewList() {
  const list = document.getElementById("review-list");
  if (!list) return;

  const learnedWords = window.storage ? window.storage.getAllLearned() : [];
  const words = getWordBank().filter((item) => learnedWords.includes(item.word));

  list.innerHTML = words.length
    ? words.map(createReviewCard).join("")
    : createEmptyState("No words learned yet", "Open the explore page and tap a marker to add words here.", "Explore room", "explore.html");
}

function createReviewCard(item) {
  return `
    <article class="word-card review-card">
      <div class="word-card-top">
        <div>
          <span class="tag">${escapeHtml(item.category || "Vocabulary")}</span>
          <h2>${escapeHtml(item.word)}</h2>
          <p class="ipa">${escapeHtml(item.ipa || "")}</p>
        </div>
      </div>
      <p class="meaning">${escapeHtml(item.meaning || "")}</p>
      <p class="example">${escapeHtml(item.example || "")}</p>
      <p class="description">${escapeHtml(item.description || "")}</p>
    </article>
  `;
}

function renderReviewStats() {
  const stats = getStats();
  setText("review-today", stats.today);
  setText("review-total", stats.total);
  setText("review-streak", stats.streak);
}

function initReviewQuiz() {
  const panel = document.getElementById("quiz-panel");
  const modeButtons = document.querySelectorAll("#quiz-mode [data-mode]");
  const wordEl = document.getElementById("quiz-word");
  const inputEl = document.getElementById("quiz-input");
  const optionsEl = document.getElementById("quiz-options");
  const feedbackEl = document.getElementById("quiz-feedback");
  const audioBtn = document.getElementById("quiz-audio");
  const checkBtn = document.getElementById("quiz-check");
  const nextBtn = document.getElementById("quiz-next");

  if (!panel || !wordEl || !inputEl || !optionsEl || !feedbackEl || !audioBtn || !checkBtn || !nextBtn) return;

  const learnedWords = window.storage ? window.storage.getAllLearned() : [];
  const quizWords = getWordBank().filter((item) => learnedWords.includes(item.word));

  if (!quizWords.length) {
    panel.innerHTML = `
      <div class="quiz-header">
        <h2>Quick quiz</h2>
        <p>Learn a few words first to unlock review exercises.</p>
      </div>
    `;
    return;
  }

  let mode = "meaning";
  let currentQuestion = null;

  function renderQuestion() {
    currentQuestion = getRandomItem(quizWords);
    feedbackEl.textContent = "";
    feedbackEl.className = "quiz-feedback";
    inputEl.value = "";
    inputEl.hidden = mode !== "typing";
    checkBtn.hidden = mode !== "typing";
    optionsEl.innerHTML = "";
    optionsEl.hidden = mode === "typing";
    audioBtn.hidden = mode === "meaning";

    if (mode === "meaning") {
      wordEl.textContent = currentQuestion.word;
      renderMeaningOptions();
      return;
    }

    if (mode === "typing") {
      wordEl.textContent = currentQuestion.meaning;
      inputEl.focus();
      return;
    }

    wordEl.textContent = "Listen and choose the word";
    speak(currentQuestion.word);
    renderListeningOptions();
  }

  function renderMeaningOptions() {
    const options = makeOptions(currentQuestion, "meaning");
    optionsEl.innerHTML = options.map((option) => optionButton(option.meaning, option.meaning)).join("");
    bindOptionButtons((answer) => answer === currentQuestion.meaning);
  }

  function renderListeningOptions() {
    const options = makeOptions(currentQuestion, "word");
    optionsEl.innerHTML = options.map((option) => optionButton(option.word, option.word)).join("");
    bindOptionButtons((answer) => answer === currentQuestion.word);
  }

  function bindOptionButtons(isCorrect) {
    optionsEl.querySelectorAll(".quiz-option").forEach((button) => {
      button.addEventListener("click", () => {
        showFeedback(isCorrect(button.dataset.answer), currentQuestion);
      });
    });
  }

  function checkTypedAnswer() {
    const answer = inputEl.value.trim().toLowerCase();
    showFeedback(answer === currentQuestion.word.toLowerCase(), currentQuestion);
  }

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      mode = button.dataset.mode || "meaning";
      modeButtons.forEach((item) => item.classList.toggle("active", item === button));
      renderQuestion();
    });
  });

  audioBtn.addEventListener("click", () => {
    if (currentQuestion) speak(currentQuestion.word);
  });
  checkBtn.addEventListener("click", checkTypedAnswer);
  inputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") checkTypedAnswer();
  });
  nextBtn.addEventListener("click", renderQuestion);

  renderQuestion();
}

function makeOptions(question, key) {
  const wrongOptions = getWordBank()
    .filter((item) => item[key] !== question[key])
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  return shuffleArray([question, ...wrongOptions]);
}

function optionButton(label, answer) {
  return `
    <button type="button" class="btn quiz-option" data-answer="${escapeHtml(answer)}">
      ${escapeHtml(label)}
    </button>
  `;
}

function showFeedback(correct, question) {
  const feedbackEl = document.getElementById("quiz-feedback");
  if (!feedbackEl) return;
  feedbackEl.textContent = correct
    ? "Correct!"
    : `Try again. Correct answer: ${question.word} - ${question.meaning}.`;
  feedbackEl.classList.toggle("correct", correct);
  feedbackEl.classList.toggle("wrong", !correct);
}

function updateProgressSummary() {
  const stats = getStats();
  setText("stat-today", stats.today);
  setText("stat-total", stats.total);
  setText("stat-remaining", stats.remaining);
  setText("stat-streak", stats.streak);
  setText("stat-goal", `${Math.min(stats.today, DAILY_GOAL)}/${DAILY_GOAL}`);

  const fill = document.getElementById("goal-fill");
  if (fill) fill.style.width = `${Math.min(100, (stats.today / DAILY_GOAL) * 100)}%`;
}

function getStats() {
  const totalWords = getWordBank().length;
  const today = window.storage ? window.storage.getLearnedToday().length : 0;
  const total = window.storage ? window.storage.getAllLearned().length : 0;
  const streak = window.storage ? window.storage.getStreak() : 0;
  return {
    today,
    total,
    streak,
    remaining: Math.max(0, totalWords - total),
  };
}

function createEmptyState(title, copy, linkText, href) {
  return `
    <article class="empty-state">
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(copy)}</p>
      ${linkText && href ? `<a class="btn primary" href="${escapeHtml(href)}">${escapeHtml(linkText)}</a>` : ""}
    </article>
  `;
}

function getWordBank() {
  const baseWords = Array.isArray(window.roomData) ? window.roomData : [];
  const aiWords = window.storage ? window.storage.getGeneratedWords() : [];
  const merged = [...baseWords];

  aiWords.forEach((word) => {
    if (!word || !word.word) return;
    const exists = merged.some(
      (item) => item.word.toLowerCase() === word.word.toLowerCase(),
    );
    if (!exists) merged.push(word);
  });

  return merged;
}

function speak(word) {
  if (window.audioTools) window.audioTools.speakWord(word);
}

function isLearned(word) {
  return Boolean(window.storage && window.storage.hasLearned(word));
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(value);
}

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

window.updateProgressSummary = updateProgressSummary;
