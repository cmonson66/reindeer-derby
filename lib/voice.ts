// The TV announcer. It uses the browser's built-in voices and picks the most human one it can find.
// Microsoft Edge on Windows has "Natural" voices that sound like a person. Chrome's best is "Google US English".

// Fix words the voice gets wrong. Left side is what appears in the text, right side is how to say it.
// Add your own lines here, for example a family name: [/\bSiobhan\b/gi, 'Shivawn'],
export const PRONOUNCE: [RegExp, string][] = [
  [/\bdmg\b/gi, 'damage'],
  // "Present Catch" was being read as the verb (pre-ZENT). This spelling forces PREZ-ent.
  [/\bPresent Catch\b/g, 'Prezzent Catch'],
  [/\bTV\b/g, 'T V'],
];

function score(v: SpeechSynthesisVoice): number {
  let n = 0;
  if (/natural/i.test(v.name)) n += 100;
  if (/^Google US English/i.test(v.name)) n += 60;
  if (v.lang === 'en-US') n += 20;
  // Voices that suit a sports announcer float to the top.
  if (/\b(Guy|Andrew|Brian|Christopher|Davis|Tony|Eric)\b/i.test(v.name)) n += 5;
  return n;
}

// English voices, best first. Edge sometimes lists broken "undefined" entries, which are skipped.
export function englishVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang && v.lang.toLowerCase().startsWith('en') && !/undefined/i.test(v.name))
      .sort((a, b) => score(b) - score(a));
  } catch {
    return [];
  }
}

export const isNatural = (v: SpeechSynthesisVoice) => /natural/i.test(v.name);

export const voiceLabel = (v: SpeechSynthesisVoice) =>
  v.name.replace(/^Microsoft /, '').replace(/ Online \(Natural\).*$/, ' (Natural)').replace(/ - English.*$/, '');

// Turns ticker text into something that reads well out loud.
export function sayable(text: string): string {
  let out = text
    .replace(/·/g, ',')
    .replace(/["“”]/g, '')
    .replace(/…/g, '.')
    .replace(/\+(\d+)/g, 'plus $1')
    .replace(/\b(\d+)s\b/g, '$1 seconds');
  for (const [from, to] of PRONOUNCE) out = out.replace(from, to);
  return out;
}

export class Announcer {
  voiceName = '';
  private pending = '';
  private current: SpeechSynthesisUtterance | null = null;

  // Speaks a line. If a line is still being spoken, this one waits for it to finish rather than
  // cutting it off mid-word, and only the newest waiting line is kept.
  say(text: string) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        this.pending = text;
        return;
      }
      const u = new SpeechSynthesisUtterance(sayable(text));
      const voices = englishVoices();
      const voice = voices.find((v) => v.name === this.voiceName) || voices[0];
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      u.rate = 1.05;
      u.pitch = 1;
      const next = () => {
        this.current = null;
        if (this.pending) {
          const line = this.pending;
          this.pending = '';
          this.say(line);
        }
      };
      u.onend = next;
      u.onerror = next;
      this.current = u; // keeps the browser from dropping the line before it finishes
      synth.speak(u);
    } catch {}
  }

  stop() {
    this.pending = '';
    try { window.speechSynthesis.cancel(); } catch {}
  }
}
