import type { LiveQuestions, Question } from "../live-questions";

// Sample questions from the design.
const SEED: Readonly<Record<string, readonly Question[]>> = {
  "sour-fish-curry": [
    {
      id: "q1",
      fromLang: "fr",
      original: "Combien de goraka faut-il pour 500 g ?",
      translated: "500g ට ගොරකා කීයක් ඕනෙද?",
      english: "How much goraka for 500 g?",
    },
    {
      id: "q2",
      fromLang: "ja",
      original: "土鍋がない場合は？",
      translated: "මැටි හට්ටියක් නැත්නම් මොකද කරන්නේ?",
      english: "What if I don’t have a clay pot?",
    },
    {
      id: "q3",
      fromLang: "de",
      original: "Kann ich Lachs statt Thunfisch nehmen?",
      translated: "ටූනා වෙනුවට සැමන් පාවිච්චි කරන්න පුළුවන්ද?",
      english: "Can I use salmon instead of tuna?",
    },
  ],
};

/**
 * Held in memory in one browser tab: a learner's question does not reach another device.
 * `sampleQuestions: false` starts empty, for use next to real video.
 */
export function createMockLiveQuestions({
  sampleQuestions,
}: {
  sampleQuestions: boolean;
}): LiveQuestions {
  const asked = new Map<string, Question[]>();
  const listeners = new Map<string, Set<(questions: readonly Question[]) => void>>();

  function list(classId: string): readonly Question[] {
    return [...(sampleQuestions ? (SEED[classId] ?? []) : []), ...(asked.get(classId) ?? [])];
  }

  return {
    async ask(classId, text, fromLang) {
      const mine = asked.get(classId) ?? [];
      asked.set(classId, [
        ...mine,
        { id: `asked-${mine.length}`, fromLang, original: text, translated: null, english: null },
      ]);
      listeners.get(classId)?.forEach((listener) => listener(list(classId)));
    },

    subscribe(classId, onQuestions) {
      const set = listeners.get(classId) ?? new Set();
      listeners.set(classId, set);
      set.add(onQuestions);
      onQuestions(list(classId));
      return () => set.delete(onQuestions);
    },
  };
}

export const mockLiveQuestions = createMockLiveQuestions({ sampleQuestions: true });
