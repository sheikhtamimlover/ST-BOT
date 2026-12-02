
const axios = require("axios");

// ================= CONFIGURATION =================

const GEMINI_API_KEY = "AQ.Ab8RN6I4JROqT6_tgGH_QuBRpg5JMwChTvnkERmyqf0OgTPQyg";
const MODEL = "gemini-3.8-flash";

const conversations = new Map();

// ================= FONCTION GPT =================

async function askGPT(messages) {
  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      systemInstruction: {
        parts: [{
          text: "Tu es GPT, un assistant intelligent, rapide, amical et serviable. Réponds toujours dans la langue utilisée par l'utilisateur."
        }]
      },
      contents: messages.map(msg => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      })),
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096
      }
    },
    {
      timeout: 60000,
      headers: {
        "Content-Type": "application/json"
      }
    }
  );

  const candidate = response.data.candidates?.[0];

  if (!candidate) {
    throw new Error(
      response.data.promptFeedback?.blockReason ||
      "Aucune réponse disponible"
    );
  }

  const answer = candidate.content?.parts
    ?.map(part => part.text || "")
    .join("")
    .trim();

  if (!answer) {
    throw new Error("Réponse vide de Gemini");
  }

  return answer;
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
    version: "3.8.0",
    author: "ST",
    countDown: 3,
    role: 0,
    shortDescription: "Chat with GPT AI",
    longDescription: {
      en: "Chat with Gemini 3.8 Flash AI"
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
        "🤖 Hello! I'm GPT AI powered by Gemini 3.8 Flash.\n\nUsage: gpt <your question>",
        event.threadID,
        event.messageID
      );
    }

    const key = `${event.threadID}_${event.senderID}`;

    const messages = [
      {
        role: "user",
        content: prompt
      }
    ];

    conversations.set(key, messages);

    try {
      const answer = await askGPT(messages);

      messages.push({
        role: "assistant",
        content: answer
      });

      sendGPT(api, event, answer);

    } catch (error) {
      console.error(
        "GPT ERROR:",
        error.response?.data || error.message
      );

      api.sendMessage(
        "❌ GPT Error:\n" +
        (error.response?.data?.error?.message || error.message),
        event.threadID,
        event.messageID
      );
    }
  },

  // ================= REPLY =================

  onReply: async function ({ api, event, handleReply }) {
    if (event.type !== "message_reply") return;

    if (
      handleReply?.author &&
      handleReply.author !== event.senderID
    ) return;

    const prompt = event.body?.trim();

    if (!prompt) return;

    const key = `${event.threadID}_${event.senderID}`;

    const messages = conversations.get(key) || [];

    messages.push({
      role: "user",
      content: prompt
    });

    try {
      const answer = await askGPT(messages);

      messages.push({
        role: "assistant",
        content: answer
      });

      // Limiter l'historique
      if (messages.length > 21) {
        messages.splice(0, 2);
      }

      conversations.set(key, messages);

      sendGPT(api, event, answer);

    } catch (error) {
      console.error(
        "GPT REPLY ERROR:",
        error.response?.data || error.message
      );

      api.sendMessage(
        "❌ GPT Error:\n" +
        (error.response?.data?.error?.message || error.message),
        event.threadID,
        event.messageID
      );
    }
  }
};
