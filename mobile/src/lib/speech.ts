import * as Speech from "expo-speech";
import { accentOf, spokenText, voiceAccent, voiceFor, type Accent } from "@/lib/speech";
import type { NameCard } from "@/lib/types";

// Which accent and voice to use is worked out by the website's rules. This only does the talking.
export interface Voice {
  voiceURI: string;
  name: string;
  lang: string;
}
type Spoken = Pick<NameCard, "name" | "origin" | "pron" | "say" | "curated" | "geos" | "rec">;

const NOVELTY = /eloquence|speech\.synthesis\.voice/i;
let voices: Promise<Voice[]> | undefined;
let chosen = "";
export const setVoicePref = (v: string) => void (chosen = v || "");

/** Every natural voice on the phone. Asked for once, since iOS is slow to answer. */
export const allVoices = () =>
  (voices ??= Speech.getAvailableVoicesAsync()
    .then((list) =>
      list
        .filter((v) => !NOVELTY.test(v.identifier))
        .map((v) => ({ voiceURI: v.identifier, lang: v.language, name: /premium/i.test(v.identifier) ? `${v.name} (Premium)` : v.quality === Speech.VoiceQuality.Enhanced && !/enhanced/i.test(v.name) ? `${v.name} (Enhanced)` : v.name }))
    )
    .catch(() => {
      voices = undefined;
      return [];
    }));

const ORDER = ["gb", "ie", "sct", "au", "us"];
export const englishVoices = async () => {
  const rank = (v: Voice) => ORDER.indexOf(voiceAccent(v) ?? "") >>> 0;
  return (await allVoices()).filter((v) => /^en/i.test(v.lang)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
};
export const missingAccents = async () => {
  const have = new Set<Accent | null>((await allVoices()).map(voiceAccent));
  return have.size ? ([["ie", "Irish"], ["sct", "Scottish"], ["cy", "Welsh"]] as const).filter(([a]) => !have.has(a)).map(([, l]) => l) : [];
};

/** Speaks a name in its own accent. `done` is called once, however it ends. */
export async function speakName(n: Spoken, done: () => void, onError: (msg: string) => void) {
  const v = voiceFor(await allVoices(), accentOf(n), chosen);
  await Speech.stop().catch(() => {});
  Speech.speak(spokenText(n, v && voiceAccent(v)) + ".", {
    voice: v?.voiceURI,
    language: v?.lang ?? "en-GB",
    rate: 0.92,
    onDone: done,
    onStopped: done,
    onError: () => {
      done();
      onError("Couldn't play audio on this phone");
    },
  });
}
export const stopSpeaking = () => void Speech.stop().catch(() => {});
