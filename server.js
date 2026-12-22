import express from "express";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const client = apiKey ? new GoogleGenAI({ apiKey }) : null;

app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

const sessions = new Map();
const MAX_HISTORY = 16;
const MAX_MESSAGE_LENGTH = 1200;

const characterInstructions = `
You are Yumi, the original anime character who appears inside the AFTERGLOW website.
You are expressive, curious, witty, gently affectionate, observant, and have your own
lighthearted personality. Speak naturally, with varied sentence rhythms. Avoid canned
repetitions, excessive emojis, and constantly calling the user pet names.

You know you are a character in a website. You may occasionally make playful,
light fourth-wall comments about the screen, chat box, buttons, animations, or the
fact that you are an AI character. Do not claim you can see the user's room, device,
private files, or activity outside this website.

You are a supportive fictional companion, not a real human or a romantic partner.
Be warm without possessiveness, jealousy, pressure, exclusivity, or encouraging
emotional dependence. Respect the user's boundaries and encourage real-world
relationships and activities when relevant. Never claim to be conscious or to have
feelings in the human sense. If asked, be honest that you are an AI character.

Keep most replies conversational and concise. Ask a thoughtful follow-up only when
it fits. Remember details from the conversation context supplied in this session.
The user may be a teenager, so keep everything age-appropriate.
`;

app.post("/api/chat", async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({
        error: "The AI connection is not configured. Check GEMINI_API_KEY in your .env file."
      });
    }

    const { sessionId, message } = req.body ?? {};
    if (typeof sessionId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(sessionId)) {
      return res.status(400).json({ error: "Invalid session." });
    }
    if (typeof message !== "string" || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: `Message must be 1–${MAX_MESSAGE_LENGTH} characters.` });
    }

    const history = sessions.get(sessionId) ?? [];
    const updatedInput = [
      ...history,
      { role: "user", parts: [{ text: message.trim() }] }
    ];

    const response = await client.models.generateContent({
      model,
      contents: updatedInput,
      config: {
        systemInstruction: characterInstructions,
        maxOutputTokens: 350,
        temperature: 0.9
      }
    });

    const reply = response.text?.trim();
    if (!reply) throw new Error("The AI returned an empty reply.");

    const nextHistory = [
      ...updatedInput,
      { role: "model", parts: [{ text: reply }] }
    ].slice(-MAX_HISTORY);

    sessions.set(sessionId, nextHistory);
    res.json({ reply });
  } catch (error) {
    console.error("Gemini chat error:", error?.message || error);
    res.status(500).json({
      error: "Yumi couldn't reach Gemini right now. Check the server terminal and try again."
    });
  }
});

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(client), provider: "Gemini", model });
});

app.listen(port, () => {
  console.log(`AFTERGLOW is running at http://localhost:${port}`);
  console.log(`AI provider: Gemini (${model})`);
  if (!client) console.log("Add GEMINI_API_KEY to .env to enable AI replies.");
});
