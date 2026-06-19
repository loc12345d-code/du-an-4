(function () {
  function speakWord(word, options) {
    if (!("speechSynthesis" in window) || !word) return false;

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = (options && options.lang) || "en-US";
    utterance.rate = (options && options.rate) || 0.92;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return true;
  }

  function playAudio(src, fallbackWord) {
    if (!src) {
      return Promise.resolve(speakWord(fallbackWord));
    }

    const audio = new Audio(src);
    return audio.play().catch(() => speakWord(fallbackWord));
  }

  window.audioTools = { playAudio, speakWord };

  if (typeof module !== "undefined") {
    module.exports = { playAudio, speakWord };
  }
})();
