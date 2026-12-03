const axios = require("axios");

// ================= CONFIGURATION =================

const OPENROUTER_API_KEY = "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";

// Liste de modèles de secours (si le 1er échoue, il passe au suivant)
const MODELS = [
  "google/gemini-2.0-flash-exp:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "deepseek/deepseek-chat-v3-0324:free",
  "openrouter/free"
];

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const SYSTEM_PROMPT =
  "Tu es un assistant intelligent, rapide, naturel et serviable. Réponds toujours dans la langue utilisée par l'utilisateur.";

const conversations = new Map();

// ================= FONCTION GPT =================

async function askGPT(messages) {
  let lastError = null;

  for (const model of MODELS) {
    try {
      const response = await axios.post(
        OPENROUTER_URL,
        {
          model: model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages.map(msg => ({
              role: msg.role === "assistant" ? "assistant" : "user",
              content: msg.content
            }))
          ],
          temperature: 0.7,
          max_tokens: 2048
        },
        {
          timeout: 45000,
          headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://openrouter.ai",
            "X-Title": "GoatBot AI"
          }
        }
      );

      const message = response.data?.choices?.[0]?.message;
      let answer = "";

      if (typeof message?.content === "string") {
        answer = message.content.trim();
      } else if (Array.isArray(message?.content)) {
        answer = message.content.map(part => part.text || "").join("").trim();
      }

      if (answer) {
        return answer;
      }

      lastError = new Error(`Réponse vide du modèle ${model}`);
    } catch (err) {
      lastError = err;
      console.warn(`[GPT] Échec avec ${model}, passage au suivant...`);
    }
  }

  throw lastError || new Error("Tous les modèles OpenRouter sont indisponibles.");
}

// ================= ENVOI MESSAGE =================

function sendGPT(api, event, answer) {
  api.sendMessage(
    answer,
    event.threadID,
    (error, info) => {
      if (!error && info && global.GoatBot?.onReply) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName: module.exports.config.name,
          type: "reply",
          messageID: info.messageID,
          author: event.senderID,
          text: answer
        });
      }
    },
    event.messageID
  );
}

// ================= COMMAND GPT =================

module.exports = {
  config: {
    name: "gpt",
    aliases: ["ai"],
    version: "4.0.0",
    author: "ST",
    countDown: 3,
    role: 0,
    shortDescription: "Chat with GPT AI",
    longDescription: {
      en: "Chat with AI via OpenRouter"
    },
    category: "AI",
    guide: {
      en: "{pn} <your message>\nReply to the bot message to continue"
    }
  },

  // ================= START =================

  onStart: async function ({ api, args, event }) {
    const prompt = args.join(" ").trim();

    if (!prompt) {
      return api.sendMessage(
        "🤖 Bonjour ! Pose ta question.\n\nExemple : gpt Quelle est la capitale du Congo ?",
        event.threadID,
        event.messageID
      );
    }

    if (!OPENROUTER_API_KEY || !OPENROUTER_API_KEY.startsWith("sk-or-")) {
      return api.sendMessage(
        "⚠️ Clé API OpenRouter manquante ou invalide (elle doit commencer par sk-or-).",
        event.threadID,
        event.messageID
      );
    }

    const key = `${event.threadID}_${event.senderID}`;
    const messages = [{ role: "user", content: prompt }];

    conversations.set(key, messages);

    try {
      const answer = await askGPT(messages);
      messages.push({ role: "assistant", content: answer });
      sendGPT(api, event, answer);
    } catch (error) {
      const detail = error.response?.data?.error?.message || error.message;
      console.error("GPT ERROR:", error.response?.data || error.message);

      api.sendMessage(
        "❌ Erreur IA :\n" + detail,
        event.threadID,
        event.messageID
      );
    }
  },

  // ================= REPLY =================

  onReply: async function ({ api, event, handleReply }) {
    if (event.type !== "message_reply") return;
    if (handleReply?.author && handleReply.author !== event.senderID) return;

    const prompt = event.body?.trim();
    if (!prompt) return;

    const key = `${event.threadID}_${event.senderID}`;
    const messages = conversations.get(key) || [];

    messages.push({ role: "user", content: prompt });

    try {
      const answer = await askGPT(messages);
      messages.push({ role: "assistant", content: answer });

      if (messages.length > 21) {
        messages.splice(0, 2);
      }

      conversations.set(key, messages);
      sendGPT(api, event, answer);
    } catch (error) {
      const detail = error.response?.data?.error?.message || error.message;
      console.error("GPT REPLY ERROR:", error.response?.data || error.message);

      api.sendMessage(
        "❌ Erreur IA :\n" + detail,
        event.threadID,
        event.messageID
      );
    }
  }
};
        
