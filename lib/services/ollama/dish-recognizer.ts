import "server-only";
import { DISH_PROMPT, DISH_SCHEMA, parseDishAnswer } from "../dish-prompt";
import type { DishRecognizer } from "../dish-recognizer";

/**
 * Local testing with Ollama (https://ollama.com), e.g. `ollama pull gemma3`.
 * The model must read images: gemma3 4b/12b/27b do, gemma3:1b does not.
 * Only works where Ollama runs; production uses Gemini.
 */
const DEFAULT_URL = "http://localhost:11434";
const DEFAULT_MODEL = "gemma3";
/** The first scan also loads the model into memory, which can take a while. */
const TIMEOUT_MS = 120_000;

type OllamaChatResponse = { message?: { content?: string } };

export const ollamaDishRecognizer: DishRecognizer = {
  async identify({ data }) {
    const url = process.env.OLLAMA_URL || DEFAULT_URL;
    try {
      const response = await fetch(`${url}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL || DEFAULT_MODEL,
          stream: false,
          format: DISH_SCHEMA,
          options: { temperature: 0 },
          messages: [
            {
              role: "user",
              content: DISH_PROMPT,
              images: [Buffer.from(data).toString("base64")],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama returned ${response.status}: ${await response.text()}`);
      }
      const body = (await response.json()) as OllamaChatResponse;
      if (!body.message?.content) throw new Error("Ollama returned an empty response");
      return parseDishAnswer(body.message.content);
    } catch (cause) {
      // Most common cause: Ollama isn't running (start the app or `ollama serve`).
      console.error(`Ollama dish recognition failed (${url})`, cause);
      throw new Error("Dish recognition failed", { cause });
    }
  },
};
