import Anthropic from "@anthropic-ai/sdk";
import { extractText, getDocumentProxy } from "unpdf";
import type { ProgramDraft } from "./types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";
const MAX_TEXT_CHARS = 20000;

let cachedClient: Anthropic | null = null;
function getClient(): Anthropic {
  if (!cachedClient) cachedClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return cachedClient;
}

const EXTRACT_TOOL: Anthropic.Tool = {
  name: "extract_program",
  description: "Return the training program's structure extracted from the document text.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Program title/name, or a short descriptive one if none is given" },
      description: { type: "string", description: "One or two sentence summary, or empty string" },
      days: {
        type: "array",
        items: {
          type: "object",
          properties: {
            weekNumber: { type: "number", description: "1 if the document has no explicit weeks" },
            dayNumber: { type: "number", description: "Sequential day number within the week, starting at 1" },
            label: { type: "string", description: "e.g. 'Push', 'Leg day', 'Day 1' — empty string if none" },
            exercises: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  sets: { type: "number", description: "0 if not specified" },
                  reps: { type: "string", description: "e.g. '8-12', 'AMRAP', '5' — empty string if not specified" },
                  restSeconds: { type: "number", description: "0 if not specified" },
                  notes: { type: "string", description: "tempo, RPE, cues, substitutions — empty string if none" },
                },
                required: ["name", "sets", "reps", "restSeconds", "notes"],
              },
            },
          },
          required: ["weekNumber", "dayNumber", "label", "exercises"],
        },
      },
    },
    required: ["title", "description", "days"],
  },
};

const SYSTEM_PROMPT = `You read a strength/conditioning training program from a document's raw extracted text (it may be messy: broken table layout, OCR artifacts, inconsistent spacing) and extract its exact structure: weeks, days, and exercises with sets/reps/rest.

Rules:
- Never invent an exercise, set/rep scheme, or day that isn't in the text.
- If the document has no explicit week structure, put everything under weekNumber 1.
- Number days sequentially as they appear (dayNumber 1, 2, 3, ...), carrying the week forward when the text restarts "Week 2" etc.
- Preserve the document's own rep notation exactly (ranges, AMRAP, tempo notation) in the reps/notes fields rather than normalizing it away.
- If a field truly isn't specified anywhere, use 0 for numbers and "" for strings — never guess a plausible-sounding value.`;

export async function parseProgramPdf(buffer: Buffer): Promise<ProgramDraft> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  const cleaned = text.replace(/[ \t]+/g, " ").trim().slice(0, MAX_TEXT_CHARS);

  if (!cleaned) {
    throw new Error("Non sono riuscito a leggere testo da questo PDF (potrebbe essere una scansione senza OCR).");
  }

  const anthropic = getClient();
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [EXTRACT_TOOL],
    tool_choice: { type: "tool", name: "extract_program" },
    messages: [{ role: "user", content: cleaned }],
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Il modello non ha restituito una struttura valida.");
  }

  return toolUse.input as ProgramDraft;
}
