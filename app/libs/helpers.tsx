const detectBrowser = () => {
  if (typeof window !== "undefined") {
    const userAgent = window.navigator.userAgent;
    if (userAgent.includes("Edg/")) {
      return "edge";
    }
  }
  return "chrome";
};

const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(" ");
};

// ── Live vocabulary ──
// Real words for the generators (strings, sentences, passphrases). They are fetched fresh from the
// public Datamuse word service, so every run draws on different words; nothing about the user is sent.
// If the service can't be reached, a small built-in list keeps the tools working offline.

interface Vocabulary {
  nouns: string[];
  adjectives: string[];
  verbs: string[];
  /** true when the words came from the live service */
  live: boolean;
}

const OFFLINE_VOCABULARY: Omit<Vocabulary, "live"> = {
  nouns: ["river", "lantern", "harbor", "falcon", "meadow", "compass", "orchard", "summit", "ember", "voyage", "canyon", "garden", "anchor", "horizon", "island", "bridge"],
  adjectives: ["brave", "quiet", "bright", "gentle", "swift", "golden", "silver", "curious", "steady", "lucky", "calm", "bold", "clever", "warm"],
  verbs: ["carry", "guide", "build", "protect", "follow", "shape", "explore", "gather", "light", "reveal", "support", "change"],
};

const shuffled = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const randomPrefix = () => {
  const consonants = "bcdfghklmnprstvw";
  const vowels = "aeiou";
  return consonants[Math.floor(Math.random() * consonants.length)] + vowels[Math.floor(Math.random() * vowels.length)];
};

/**
 * Loads nouns, adjectives and verbs. With a theme the words are related to it in meaning;
 * without one they start from random letter pairs, so each call gives a different vocabulary.
 */
const loadVocabulary = async (theme?: string): Promise<Vocabulary> => {
  const topic = (theme ?? "").trim().toLowerCase().replace(/[^a-zs-]/g, "");
  const base = "https://api.datamuse.com/words?md=pf&max=600"; // p = part of speech, f = how common
  const urls = topic
    ? [`${base}&ml=${encodeURIComponent(topic)}`, `${base}&rel_trg=${encodeURIComponent(topic)}`, `${base}&rel_jjb=${encodeURIComponent(topic)}`, `${base}&rel_jja=${encodeURIComponent(topic)}`]
    : Array.from({ length: 5 }, () => `${base}&sp=${randomPrefix()}*`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  const nouns = new Set<string>();
  const adjectives = new Set<string>();
  const verbs = new Set<string>();
  let got = false;

  try {
    const lists = await Promise.all(
      urls.map(async url => {
        try {
          const res = await fetch(url, { signal: controller.signal });
          return res.ok ? ((await res.json()) as Array<{ word: string; tags?: string[] }>) : [];
        } catch {
          return [];
        }
      })
    );
    for (const entry of lists.flat()) {
      if (!/^[a-z]{3,9}$/.test(entry.word)) continue;
      const tags = entry.tags ?? [];
      // keep everyday words only (at least ~4 uses per million words), so results read naturally
      const frequency = parseFloat(tags.find(t => t.startsWith("f:"))?.slice(2) ?? "0");
      if (frequency < 4) continue;
      got = true;
      // the first part-of-speech tag is the word's most common use
      const pos = tags.find(t => t === "n" || t === "adj" || t === "v");
      if (pos === "adj") adjectives.add(entry.word);
      else if (pos === "n") nouns.add(entry.word);
      else if (pos === "v") verbs.add(entry.word);
    }
  } finally {
    clearTimeout(timer);
  }

  const fill = (found: Set<string>, backup: string[]) => {
    const list = shuffled(Array.from(found));
    return list.length >= 6 ? list : shuffled([...list, ...backup]);
  };
  return {
    nouns: fill(nouns, OFFLINE_VOCABULARY.nouns),
    adjectives: fill(adjectives, OFFLINE_VOCABULARY.adjectives),
    verbs: fill(verbs, OFFLINE_VOCABULARY.verbs),
    live: got && nouns.size + adjectives.size + verbs.size >= 12,
  };
};

const capitalizeWord = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// "carry" -> "carries", "watch" -> "watches", "build" -> "builds"
const thirdPerson = (verb: string) => {
  if (/(s|x|z|ch|sh)$/.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
};

const withArticle = (word: string) => `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`;

export { detectBrowser, cn, loadVocabulary, capitalizeWord, thirdPerson, withArticle };
export type { Vocabulary };
