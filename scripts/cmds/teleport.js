
module.exports = {
  config: {
    name: "teleport",
    version: "2.3.0",
    author: "国︱PEDRI ぐ條",
    countDown: 5,
    role: 0,
    shortDescription: "Accéder au QG",
    longDescription: "Portail vers le groupe principal",
    category: "group",
    guide: "{pn}"
  },

  onStart: async function ({ api, event }) {
    const groupID = "962799580026974";
    const userID = event.senderID;

    try {
      const info = await api.getThreadInfo(groupID);

      if (!info) {
        return api.sendMessage(
          "⚠️ PORTAL OFFLINE",
          event.threadID
        );
      }

      const members = info.participantIDs || [];

      if (members.includes(userID)) {
        return api.sendMessage(
          "👑 Tu es déjà au QG. Welcome back!",
          event.threadID
        );
      }

      if (typeof api.addUserToGroup !== "function") {
        return api.sendMessage(
          "❌ Fonction d'ajout indisponible.",
          event.threadID
        );
      }

      await api.addUserToGroup(userID, groupID);

      const groupName = info.threadName || "GROUPE";
      const totalMembers = members.length + 1;
      const totalAdmins = (info.adminIDs || []).length;

      return api.sendMessage(
        "╭━━━〔 💻 TELEPORT SUCCESS 💻 〕━━━╮\n" +
        "┃\n" +
        "┃ 💻 𝗚𝗥𝗢𝗨𝗣 : " + groupName + "\n" +
        "┃\n" +
        "┃ 👥 𝗠𝗘𝗠𝗕𝗥𝗘𝗦 : " + totalMembers + "\n" +
        "┃ 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗦 : " + totalAdmins + "\n" +
        "┃\n" +
        "┃ 🎉 𝗧𝗨 𝗔𝗦 𝗘́𝗧𝗘́ 𝗔𝗝𝗢𝗨𝗧𝗘́\n" +
        "┃       𝗔𝗩𝗘𝗖 𝗦𝗨𝗖𝗖𝗘̀𝗦 !\n" +
        "┃\n" +
        "╰━━━━━━〔 🔓 ACCESS GRANTED 〕━━━━━━╯",
        event.threadID
      );

    } catch (error) {
      return api.sendMessage(
        "❌ TELEPORT FAILED\n" + error.message,
        event.threadID
      );
    }
  }
};
	  
