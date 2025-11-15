const express = require("express");
const fetch = require("node-fetch");
const cors = require("cors");
const readline = require("readline");

const app = express();
app.use(cors());
app.use(express.json());

// --- AI Chat Endpoint ---
app.post("/chat", async (req, res) => {
  const { message, toLang } = req.body;
  if (!message)
    return res.status(400).json({ reply: "❌ Message is required." });

  const targetLang = toLang || "English";

  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral",
        prompt: `You are a friendly AI tutor.
The user wants the response entirely in ${targetLang}.
User said: "${message}".
Reply naturally in ${targetLang}.`,
      }),
    });

    let fullReply = "";
    const rl = readline.createInterface({
      input: response.body,
      crlfDelay: Infinity,
    });

    rl.on("line", (line) => {
      if (!line.trim()) return;
      try {
        const json = JSON.parse(line);
        if (json.response) fullReply += json.response;
      } catch (err) {
        // ignore non-JSON lines
      }
    });

    rl.on("close", () => {
      if (!fullReply.trim())
        fullReply = `Sorry, I couldn’t generate a ${targetLang} response.`;
      res.json({ reply: fullReply.trim() });
    });
  } catch (err) {
    console.error("Chat endpoint error:", err);
    res.status(500).json({ reply: "⚠️ Error contacting AI." });
  }
});

// --- Feedback Endpoint ---
// app.post("/feedback", async (req, res) => {
//   const { userSentence, fromLang } = req.body;
//   if (!userSentence)
//     return res.status(400).json({ feedback: "❌ User input missing." });

//   const feedbackLang = fromLang || "English";

//   try {
//     const response = await fetch("http://localhost:11434/api/generate", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         model: "mistral",
//         prompt: `You are a ${feedbackLang} language tutor.
// Check ONLY the user's sentence for grammar, structure, and clarity.
// Give feedback ONLY in ${feedbackLang}. The user's sentence must be in ${feedbackLang}.
// Do NOT translate or repeat the sentence.
// User sentence: "${userSentence}"
// Feedback:`,
//       }),
//     });

//     let feedback = "";
//     const rl = readline.createInterface({
//       input: response.body,
//       crlfDelay: Infinity,
//     });

//     rl.on("line", (line) => {
//       if (!line.trim()) return;
//       try {
//         const json = JSON.parse(line);
//         if (json.response) feedback += json.response;
//       } catch (err) {
//         // ignore parsing errors
//       }
//     });

//     rl.on("close", () => {
//       if (!feedback.trim())
//         feedback = `Couldn’t generate feedback in ${feedbackLang}.`;
//       res.json({ feedback: feedback.trim() });
//     });
//   } catch (err) {
//     console.error("Feedback endpoint error:", err);
//     res.status(500).json({ feedback: "⚠️ Error generating feedback." });
//   }
// });

app.post("/feedback", async (req, res) => {
  const { userSentence, aiSentence, fromLang, toLang } = req.body;
  if (!userSentence)
    return res.status(400).json({ feedback: "❌ User input missing." });

  const feedbackLang = fromLang || "English"; // Language for feedback
  const practiceLang = toLang || "English"; // Language to check grammar in

  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral",
        prompt: `
You are a language tutor.
The AI asked: "${aiSentence || "a previous question"}"
The user replied: "${userSentence}"

Your task:
1️⃣ Check ONLY the user's reply for grammar, sentence structure, and contextual relevance.
2️⃣ Evaluate correctness based on ${practiceLang}.
3️⃣ Give short feedback or a corrected version, written **entirely in ${feedbackLang}** Give only the feedback.
4️⃣ ⚠️ Do NOT translate, repeat, or restate the user's original sentence or the AI's question.
5️⃣ Respond in 2 sentences maximum.

Now provide the feedback:`,
      }),
    });

    let feedback = "";
    const rl = readline.createInterface({
      input: response.body,
      crlfDelay: Infinity,
    });

    rl.on("line", (line) => {
      if (!line.trim()) return;
      try {
        const json = JSON.parse(line);
        if (json.response) feedback += json.response;
      } catch (err) {
        // ignore parsing errors
      }
    });

    rl.on("close", () => {
      if (!feedback.trim())
        feedback = `Couldn’t generate feedback in ${feedbackLang}.`;
      res.json({ feedback: feedback.trim() });
    });
  } catch (err) {
    console.error("Feedback endpoint error:", err);
    res.status(500).json({ feedback: "⚠️ Error generating feedback." });
  }
});

app.listen(5000, () => console.log("🚀 Server running on port 5000 ✅"));
