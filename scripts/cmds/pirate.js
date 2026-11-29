module.exports = {
  config: {
    name: "pirate",
    aliases: ["vole", "Mutinerie", "darkpirate"],
    version: "4.1",
    author: "CÉLESTIN & PEDRI",
    countDown: 0,
    role: 0,
    shortDescription: {
      fr: "🏴‍☠️ Mutinerie pirate."
    },
    longDescription: {
      fr: "Destitue les administrateurs et nomme le capitaine."
    },
    category: "admin",
    guide: {
      fr: "• pirate → Lance la mutinerie."
    }
  },

  onChat: async function({ api, event, message }) {
    if (!event.body) return;

    const trigger = event.body.toLowerCase().trim().split(/\s+/)[0];

    if (
      trigger === "pirate" ||
      this.config.aliases.includes(trigger)
    ) {
      return this.onStart({ api, event, message });
    }
  },

  onStart: async function({ api, event, message }) {
    const botAdmins = (global.GoatBot.config.adminBot || []).map(String);
    const senderID = String(event.senderID);
    const threadID = event.threadID;
    const botID = String(api.getCurrentUserID());

    const getAdminList = (info) =>
      (info.adminIDs || []).map(admin =>
        String(typeof admin === "object" && admin !== null ? admin.id : admin)
      );

    try {
      // Vérification du capitaine
      if (!botAdmins.includes(senderID)) {
        return message.reply(
          "☠️ Seul le Capitaine Suprême peut lancer cette mutinerie."
        );
      }

      // Vérification du groupe
      if (!event.isGroup) {
        return message.reply(
          "🏴‍☠️ Cette commande fonctionne uniquement en groupe."
        );
      }

      let threadInfo = await api.getThreadInfo(threadID);

      // Vérification des droits du bot
      const initialAdmins = getAdminList(threadInfo);

      if (!initialAdmins.includes(botID)) {
        return message.reply(
          "⚔️ Le bot doit être administrateur du groupe."
        );
      }

      // 1. Nommer le capitaine
      if (!initialAdmins.includes(senderID)) {
        await api.changeAdminStatus(threadID, senderID, true);
      }

      // 2. Actualiser la liste des administrateurs
      threadInfo = await api.getThreadInfo(threadID);
      const currentAdmins = getAdminList(threadInfo);

      // 3. Destituer tous les autres administrateurs
      const adminsToRemove = currentAdmins.filter(
        id => id !== botID && id !== senderID
      );

      let demoted = 0;
      let failed = 0;

      for (const adminID of adminsToRemove) {
        try {
          await api.changeAdminStatus(threadID, adminID, false);
          demoted++;
        } catch (error) {
          failed++;
          console.error("Erreur destitution admin " + adminID, error);
        }
      }

      // 4. Vérification finale
      const finalInfo = await api.getThreadInfo(threadID);
      const remainingAdmins = getAdminList(finalInfo);

      const captainIsAdmin = remainingAdmins.includes(senderID);
      const botIsAdmin = remainingAdmins.includes(botID);

      const success =
        captainIsAdmin &&
        botIsAdmin &&
        remainingAdmins.every(id => id === senderID || id === botID);

      // 5. Message final uniquement
      const postMessages = [
        `💀 Plus de bruit, plus de résistance. Le capitaine a gagné !`,
        `⚔️ Les faibles sont tombés. Le pirate règne ! 💀`,
        `🏴‍☠️ Le sang a coulé, le pavillon flotte. Jack Sparrow est là !`,
        `💀 Fin du combat. Place au capitaine ! 👑`,
        `🏴‍☠️ Un massacre, une légende. Longue vie aux pirates !`
      ];

      const randomMessage =
        postMessages[Math.floor(Math.random() * postMessages.length)];

      if (!success) {
        return message.reply(
          "⚠️ Mutinerie partielle : Facebook a refusé certaines modifications."
        );
      }

      await message.reply(randomMessage);
    } catch (error) {
      console.error("Erreur commande pirate :", error);

      return message.reply(
        "⚠️ L'abordage a échoué. Vérifie les permissions du bot."
      );
    }
  }
};
      
