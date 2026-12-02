export interface Question {
  id: string;
  /** Language the learner wrote in. */
  fromLang: string;
  original: string;
  /** In the cook's language; null until translated. */
  translated: string | null;
  english: string | null;
}

export interface LiveQuestions {
  /** Learner sends a question to the cook. */
  ask(classId: string, text: string, fromLang: string): Promise<void>;
  /** Cook receives all questions, oldest first. */
  subscribe(classId: string, onQuestions: (questions: readonly Question[]) => void): () => void;
}
