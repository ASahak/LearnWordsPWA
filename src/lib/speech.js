// Text-to-speech through the browser's built-in voices (free, works offline
// when the device has a voice installed for the language).

// App language code -> BCP 47 tag the speech engine understands.
const SPEECH_LANG = {
  en: "en-US",
  uk: "uk-UA",
  fr: "fr-FR",
  de: "de-DE",
  ru: "ru-RU",
  es: "es-ES",
  cn: "zh-CN",
  it: "it-IT",
};

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

function pickVoice(tag) {
  const voices = window.speechSynthesis.getVoices();
  const base = tag.split("-")[0];
  return (
    voices.find((v) => v.lang === tag) ??
    voices.find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(base)) ??
    null
  );
}

// Resolves when the word has been spoken (or speaking failed).
export function speak(text, lang) {
  return new Promise((resolve) => {
    if (!canSpeak() || !text) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel(); // a second tap restarts instead of queueing
    const tag = SPEECH_LANG[lang] ?? lang;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = tag;
    utterance.rate = 0.9;
    const voice = pickVoice(tag);
    if (voice) utterance.voice = voice;
    utterance.onend = utterance.onerror = () => resolve();
    synth.speak(utterance);
  });
}
