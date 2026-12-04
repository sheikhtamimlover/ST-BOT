const fs = require('fs-extra');
const path = require('path');

module.exports = {
  config: {
    name: "gcnoti",
    version: "2.4.74",
    author: "ST",
    countDown: 5,
    role: 2,
    description: {
      en: "Manage group notification settings",
      fr: "Gérer les paramètres de notification des groupes"
    },
    category: "admin",
    guide: {
      en: "{pn} enable - Enable group notifications globally\n"
        + "{pn} disable - Disable group notifications globally\n"
        + "{pn} add [threadID] - Add thread to allowed list (use current thread if no ID provided)\n"
        + "{pn} remove [threadID] - Remove thread from allowed list\n"
        + "{pn} list - Show all allowed threads with serial numbers\n"
        + "{pn} r <serial> - Remove thread by serial number from list",
      fr: "{pn} enable - Activer les notifications de groupe globalement\n"
        + "{pn} disable - Désactiver les notifications de groupe globalement\n"
        + "{pn} add [threadID] - Ajouter un groupe à la liste autorisée (utilise le groupe actuel si aucun ID n'est fourni)\n"
        + "{pn} remove [threadID] - Retirer un groupe de la liste autorisée\n"
        + "{pn} list - Afficher tous les groupes autorisés avec leurs numéros de série\n"
        + "{pn} r <numéro> - Retirer un groupe de la liste par son numéro de série"
    }
  },

  langs: {
    en: {
      enabled: "✅ Group notifications have been enabled globally.",
      disabled: "❌ Group notifications have been disabled globally.",
      statusOn: "✅ Enabled",
      statusOff: "❌ Disabled",
      addedCurrent: "✅ Added current thread to group notification list.\nThread ID: %1\nThread Name: %2",
      addedSpecific: "✅ Added thread to group notification list.\nThread ID: %1\nThread Name: %2",
      removed: "✅ Removed thread from group notification list.\nThread ID: %1",
      removedBySerial: "✅ Removed thread from list.\nThread ID: %1\nThread Name: %2",
      alreadyExists: "⚠️ This thread is already in the allowed list.",
      notInList: "⚠️ This thread is not in the allowed list.",
      invalidSerial: "❌ Invalid serial number. Please use a number from the list.",
      emptyList: "📋 Group notification thread list is empty.\n\nCurrent status: %1\n\nUse '{pn} add' to add threads.",
      listHeader: "📋 Group Notification Settings\n━━━━━━━━━━━━━━━━━━━━━\n\n",
      listStatus: "Status: %1\n\n",
      listThreads: "Allowed Threads (%1):\n",
      listItem: "%1. %2\n   ID: %3\n",
      listFooter: "\n━━━━━━━━━━━━━━━━━━━━━\n\n💡 Use '{pn} r <serial>' to remove by number",
      noThreadName: "Unknown Thread",
      restartRequired: "\n⚠️ Please restart the bot for changes to take effect.\nUse: {pn}restart",
      invalidThreadId: "❌ Invalid thread ID provided.",
      cannotGetThreadInfo: "⚠️ Could not get thread information for ID: %1"
    },
    fr: {
      enabled: "✅ Les notifications de groupe ont été activées globalement.",
      disabled: "❌ Les notifications de groupe ont été désactivées globalement.",
      statusOn: "✅ Activées",
      statusOff: "❌ Désactivées",
      addedCurrent: "✅ Le groupe actuel a été ajouté à la liste des notifications.\nID du groupe : %1\nNom du groupe : %2",
      addedSpecific: "✅ Le groupe a été ajouté à la liste des notifications.\nID du groupe : %1\nNom du groupe : %2",
      removed: "✅ Le groupe a été retiré de la liste des notifications.\nID du groupe : %1",
      removedBySerial: "✅ Le groupe a été retiré de la liste.\nID du groupe : %1\nNom du groupe : %2",
      alreadyExists: "⚠️ Ce groupe est déjà dans la liste autorisée.",
      notInList: "⚠️ Ce groupe n'est pas dans la liste autorisée.",
      invalidSerial: "❌ Numéro de série invalide. Veuillez utiliser un numéro de la liste.",
      emptyList: "📋 La liste des groupes pour les notifications est vide.\n\nStatut actuel : %1\n\nUtilisez '{pn} add' pour ajouter des groupes.",
      listHeader: "📋 Paramètres des Notifications de Groupe\n━━━━━━━━━━━━━━━━━━━━━\n\n",
      listStatus: "Statut : %1\n\n",
      listThreads: "Groupes autorisés (%1) :\n",
      listItem: "%1. %2\n   ID : %3\n",
      listFooter: "\n━━━━━━━━━━━━━━━━━━━━━\n\n💡 Utilisez '{pn} r <numéro>' pour supprimer par numéro",
      noThreadName: "Groupe inconnu",
      restartRequired: "\n⚠️ Veuillez redémarrer le bot pour que les changements prennent effet.\nUtilisez : {pn}restart",
      invalidThreadId: "❌ L'ID de groupe fourni est invalide.",
      cannotGetThreadInfo: "⚠️ Impossible de récupérer les infos du groupe pour l'ID : %1"
    }
  },

  onStart: async function({ message, args, getLang, api, event }) {
    const configPath = path.join(__dirname, '../../config.json');
    const config = await fs.readJson(configPath);
    
    if (!config.groupNoti) {
      config.groupNoti = {
        enable: true,
        threadIds: []
      };
    }

    const action = args[0]?.toLowerCase();

    switch (action) {
      case "enable": {
        config.groupNoti.enable = true;
        await fs.writeJson(configPath, config, { spaces: 2 });
        global.GoatBot.config.groupNoti = config.groupNoti;
        return message.reply(getLang("enabled") + getLang("restartRequired"));
      }

      case "disable": {
        config.groupNoti.enable = false;
        await fs.writeJson(configPath, config, { spaces: 2 });
        global.GoatBot.config.groupNoti = config.groupNoti;
        return message.reply(getLang("disabled") + getLang("restartRequired"));
      }

      case "add": {
        const threadIdToAdd = args[1] || event.threadID;
        
        if (!/^\d+$/.test(threadIdToAdd)) {
          return message.reply(getLang("invalidThreadId"));
        }

        if (config.groupNoti.threadIds.includes(threadIdToAdd)) {
          return message.reply(getLang("alreadyExists"));
        }

        let threadName;
        try {
          const threadInfo = await api.getThreadInfo(threadIdToAdd);
          threadName = threadInfo.threadName || getLang("noThreadName");
        } catch (err) {
          threadName = getLang("noThreadName");
        }

        config.groupNoti.threadIds.push(threadIdToAdd);
        await fs.writeJson(configPath, config, { spaces: 2 });
        global.GoatBot.config.groupNoti = config.groupNoti;

        if (args[1]) {
          return message.reply(getLang("addedSpecific", threadIdToAdd, threadName) + getLang("restartRequired"));
        } else {
          return message.reply(getLang("addedCurrent", threadIdToAdd, threadName) + getLang("restartRequired"));
        }
      }

      case "remove": {
        const threadIdToRemove = args[1] || event.threadID;
        
        if (!/^\d+$/.test(threadIdToRemove)) {
          return message.reply(getLang("invalidThreadId"));
        }

        const index = config.groupNoti.threadIds.indexOf(threadIdToRemove);
        if (index === -1) {
          return message.reply(getLang("notInList"));
        }

        config.groupNoti.threadIds.splice(index, 1);
        await fs.writeJson(configPath, config, { spaces: 2 });
        global.GoatBot.config.groupNoti = config.groupNoti;

        return message.reply(getLang("removed", threadIdToRemove) + getLang("restartRequired"));
      }

      case "r": {
        const serial = parseInt(args[1]);
        
        if (isNaN(serial) || serial < 1 || serial > config.groupNoti.threadIds.length) {
          return message.reply(getLang("invalidSerial"));
        }

        const threadIdToRemove = config.groupNoti.threadIds[serial - 1];
        let threadName;
        
        try {
          const threadInfo = await api.getThreadInfo(threadIdToRemove);
          threadName = threadInfo.threadName || getLang("noThreadName");
        } catch (err) {
          threadName = getLang("noThreadName");
        }

        config.groupNoti.threadIds.splice(serial - 1, 1);
        await fs.writeJson(configPath, config, { spaces: 2 });
        global.GoatBot.config.groupNoti = config.groupNoti;

        return message.reply(getLang("removedBySerial", threadIdToRemove, threadName) + getLang("restartRequired"));
      }

      case "list":
      default: {
        const status = config.groupNoti.enable ? getLang("statusOn") : getLang("statusOff");
        
        if (config.groupNoti.threadIds.length === 0) {
          return message.reply(getLang("emptyList", status));
        }

        let msg = getLang("listHeader");
        msg += getLang("listStatus", status);
        msg += getLang("listThreads", config.groupNoti.threadIds.length);

        for (let i = 0; i < config.groupNoti.threadIds.length; i++) {
          const tid = config.groupNoti.threadIds[i];
          let threadName;
          
          try {
            const threadInfo = await api.getThreadInfo(tid);
            threadName = threadInfo.threadName || getLang("noThreadName");
          } catch (err) {
            threadName = getLang("cannotGetThreadInfo", tid);
          }

          msg += getLang("listItem", i + 1, threadName, tid);
        }

        msg += getLang("listFooter");

        return message.reply(msg);
      }
    }
  },

  ST: async function(ctx) {
    return this.onStart(ctx);
  }
};
      
