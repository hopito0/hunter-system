/** Free, on-device text-to-speech (Web Speech API). Availability depends on the device's installed voices. */
export function speak(text: string, rate = 0.9) {
  if (!('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith('en'))
  if (v) u.voice = v
  window.speechSynthesis.speak(u)
  return true
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window
