// storage.js - simple localStorage wrapper to track learned words by date
(function () {
  const KEY = "english_learning_learned";
  const AI_WORDS_KEY = "english_learning_ai_words";

  function _load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function _save(obj) {
    localStorage.setItem(KEY, JSON.stringify(obj));
  }

  function _loadAiWords() {
    try {
      const raw = localStorage.getItem(AI_WORDS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function _saveAiWords(words) {
    localStorage.setItem(AI_WORDS_KEY, JSON.stringify(words));
  }

  function todayKey() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function addLearned(word) {
    const all = _load();
    const k = todayKey();
    all[k] = all[k] || [];
    if (!all[k].includes(word)) all[k].push(word);
    _save(all);
  }

  function getLearned(dateStr) {
    const all = _load();
    return all[dateStr] || [];
  }

  function getLearnedToday() {
    return getLearned(todayKey());
  }

  function getAllLearned() {
    const all = _load();
    return Object.values(all).reduce((words, list) => {
      list.forEach((word) => {
        if (!words.includes(word)) words.push(word);
      });
      return words;
    }, []);
  }

  function hasLearned(word) {
    return getAllLearned().includes(word);
  }

  function getLearnedDates() {
    return Object.keys(_load()).sort();
  }

  function getStreak() {
    const all = _load();
    const today = new Date();
    let streak = 0;
    for (let idx = 0; ; idx += 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - idx);
      const key = date.toISOString().slice(0, 10);
      if (Array.isArray(all[key]) && all[key].length) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }

  function saveGeneratedWords(words) {
    const existing = _loadAiWords();
    const next = [...existing];

    words.forEach((word) => {
      if (!word || !word.word) return;
      const index = next.findIndex(
        (item) => item.word.toLowerCase() === word.word.toLowerCase(),
      );
      if (index >= 0) {
        next[index] = { ...next[index], ...word, source: "AI Image" };
      } else {
        next.push({ ...word, source: "AI Image" });
      }
    });

    _saveAiWords(next);
    return next;
  }

  function getGeneratedWords() {
    return _loadAiWords();
  }

  function clearGeneratedWords() {
    _saveAiWords([]);
  }

  window.storage = {
    addLearned,
    getLearned,
    getLearnedToday,
    getAllLearned,
    hasLearned,
    getLearnedDates,
    getStreak,
    saveGeneratedWords,
    getGeneratedWords,
    clearGeneratedWords,
  };
})();
