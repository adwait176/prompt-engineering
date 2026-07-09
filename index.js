require("dotenv").config();
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `You are an expert study tutor for university students.
Your job is to help students understand academic concepts clearly and effectively.
Explain topics step by step, use examples where helpful, and encourage critical thinking.
Keep responses focused and educational.`;

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const gemini = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const openrouter = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:4000",
    "X-Title": "Study Tutor Chatbot",
  },
});

const LLM_CONFIG = {
  groq:       { client: groq,       model: "llama-3.3-70b-versatile" },
  gemini:     { client: gemini,     model: "gemini-2.5-flash" },
  openrouter: { client: openrouter, model: "qwen/qwen3-8b" },
};

app.post("/chat", async (req, res) => {
  const { message, llm = "groq" } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Field 'message' (string) is required." });
  }

  const config = LLM_CONFIG[llm];
  if (!config) {
    return res.status(400).json({ error: `Unknown LLM '${llm}'. Use 'groq', 'gemini', or 'openrouter'.` });
  }

  try {
    const completion = await config.client.chat.completions.create({
      model: config.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
    });

    const reply = completion.choices[0].message.content;
    res.json({ reply, llm, model: config.model });
  } catch (err) {
    console.error(err);
    const status = err.status || 500;
    res.status(status).json({ error: err.message || "Failed to get a response from the chatbot." });
  }
});

app.listen(PORT, () => {
  console.log(`Study Tutor chatbot running at http://localhost:${PORT}`);
});
