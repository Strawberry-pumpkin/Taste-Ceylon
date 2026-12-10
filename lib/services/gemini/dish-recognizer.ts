import "server-only";
import { GoogleGenAI } from "@google/genai";
import { DISH_PROMPT, DISH_SCHEMA, parseDishAnswer } from "../dish-prompt";
import type { DishRecognizer } from "../dish-recognizer";

const DEFAULT_MODEL = "gemini-3.8-flash";

let client: GoogleGenAI | null = null;

/** Created on first use so a missing key fails the scan, not the whole server. */
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  // Locally from .env.local; when deployed, from the hosting platform's environment variables.
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export const geminiDishRecognizer: DishRecognizer = {
  async identify({ data, mimeType }) {
    try {
      const response = await getClient().models.generateContent({
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType, data: Buffer.from(data).toString("base64") } },
              { text: DISH_PROMPT },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: DISH_SCHEMA,
        },
      });

      if (!response.text) throw new Error("Gemini returned an empty response");
      return parseDishAnswer(response.text);
    } catch (cause) {
      // Log the details on the server; the page only gets a plain message.
      console.error("Gemini dish recognition failed", cause);
      throw new Error("Dish recognition failed", { cause });
    }
  },
};
