
const axios = require("axios");

module.exports = {
  config: {
    name: "say",
    aliases: ["vocale", "vocal", "voc"],
    version: "2.1",
    author: "国︱PEDRI ぐ條",
    countDown: 1,
    role: 0,
    shortDescription: "Envoyer un message vocal",
    longDescription: "Transforme un texte en message vocal",
    category: "Voice Generator",
    guide: {
      fr: "{pn} <texte>",
      en: "{pn} <text>"
    }
  },

  onStart: async function ({ message, args }) {
    try {
      if (!args.length) {
        return message.reply("❌ Écris un texte à convertir en vocal !");
      }

      let lng = "fr";

      // Permet de choisir une langue
      const languages = ["fr", "en", "es", "de", "it"];

      if (languages.includes(args[0].toLowerCase())) {
        lng = args.shift().toLowerCase();
      }

      const say = encodeURIComponent(args.join(" "));

      if (!say) {
        return message.reply("❌ Écris un texte à convertir en vocal !");
      }

      const url =
        `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lng}&client=tw-ob&q=${say}`;

      const stream = await global.utils.getStreamFromURL(url);

      return message.reply({
        body: "",
        attachment: stream
      });

    } catch (error) {
      console.error(error);
      return message.reply("❌ Impossible de générer le vocal.");
    }
  }
};
