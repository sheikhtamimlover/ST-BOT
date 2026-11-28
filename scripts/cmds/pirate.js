
const fs = require("fs");
const path = require("path");

module.exports = {
    config: {
        name: "pirate",
        aliases: ["vole", "jacksparrow", "darkpirate"],
        version: "3.0",
        author: "国︱PEDRI ぐ條",
        countDown: 0,
        role: 0,
        shortDescription: {
            fr: "🏴‍☠️ Abordage pirate."
        },
        longDescription: {
            fr: "Change aléatoirement la photo du groupe et envoie un message pirate."
        },
        category: "admin",
        guide: {
            fr: "• pirate → Lance l'abordage."
        }
    },

    onChat: async function({ api, event, message }) {
        if (!event.body) return;

        const trigger = event.body.toLowerCase().trim().split(/\s+/)[0];

        if (trigger === "pirate" || this.config.aliases.includes(trigger)) {
            return this.onStart({ api, event, message });
        }
    },

    onStart: async function({ api, event, message }) {
        const botAdmins = global.GoatBot.config.adminBot || [];
        const senderID = String(event.senderID);
        const threadID = event.threadID;

        try {
            if (!botAdmins.map(String).includes(senderID)) {
                return message.reply("⛓️💀 Seul le Capitaine Suprême du bot peut ordonner cette mutinerie...");
            }

            if (!event.isGroup) {
                return message.reply("🏴‍☠️ Lance cette commande dans un groupe.");
            }

            const threadInfo = await api.getThreadInfo(threadID);
            const botID = String(api.getCurrentUserID());
            const adminIDs = (threadInfo.adminIDs || []).map(a => String(a.id));

            if (!adminIDs.includes(botID)) {
                return message.reply("⚔️ Le bot doit être administrateur du groupe.");
            }

            const pirateImages = [
                path.join(__dirname, "pirate-images", "1000141604.jpg"),
                path.join(__dirname, "pirate-images", "1000141602.jpg"),
                path.join(__dirname, "pirate-images", "1000141601.jpg")
            ];

            const availableImages = pirateImages.filter(fs.existsSync);

            if (!availableImages.length) {
                return message.reply("⚠️ Images introuvables dans pirate-images.");
            }

            const randomImage = availableImages[
                Math.floor(Math.random() * availableImages.length)
            ];

            const postMessages = [
                `💀🏴‍☠️ LA MUTINERIE EST TERMINÉE !

Le pavillon noir flotte désormais sur ce navire.

👑 Le capitaine est arrivé.
⚓ Que les survivants respectent le pavillon !

— CAPITAINE JACK SPARROW`,

                `🏴‍☠️ YO HO HO !

Le capitaine Jack Sparrow est à bord !

⚔️ Les aventures commencent.
💀 Les légendes ne meurent jamais.
👑 Bienvenue chez les pirates, moussaillons !`,

                `☠️ RAPPORT DE L'ABORDAGE ☠️

Le capitaine a fait son entrée !

🏴‍☠️ Le pavillon noir domine désormais les mers.
⚓ Préparez-vous pour une nouvelle aventure.

NE CHERCHEZ PAS LE TRÉSOR...
IL EST DÉJÀ À BORD ! 🌊`,

                `😂 VOUS ENTENDEZ CE BRUIT ?

C'est le navire du capitaine Jack Sparrow !

🏴‍☠️ Une nouvelle aventure commence.
💀 Les pirates sont dans la place.
👑 Longue vie au capitaine !`,

                `🔥 UN NAVIRE, UN PAVILLON, UNE LÉGENDE !

Le capitaine Jack Sparrow est de retour.

☠️ Que personne n'oublie cette journée !
⚓ L'aventure ne fait que commencer.

LONGUE VIE AUX PIRATES ! 🏴‍☠️`
            ];

            const randomMessage = postMessages[
                Math.floor(Math.random() * postMessages.length)
            ];

            // Le nom du groupe n'est jamais modifié.
            await api.changeGroupImage(
                fs.createReadStream(randomImage),
                threadID
            );

            await message.reply({
                body: randomMessage,
                attachment: fs.createReadStream(randomImage)
            });

        } catch (error) {
            console.error("Erreur commande pirate :", error);
            return message.reply("⚠️ L'abordage a rencontré un problème.");
        }
    }
};
              
