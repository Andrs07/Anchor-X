export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(text: string, langCode: 'en' | 'es' = 'en'): void {
  if (!isSpeechSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode === 'en' ? 'en-US' : 'es-ES';
    utter.rate = 0.94;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore TTS errors on unsupported WebViews
  }
}
