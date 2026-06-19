// storage.js - simple localStorage wrapper to track learned words by date
(function () {
  const KEY = "english_learning_learned";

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

  window.storage = {
    addLearned,
    getLearned,
    getLearnedToday,
    getAllLearned,
    hasLearned,
    getLearnedDates,
    getStreak,
  };
})();
