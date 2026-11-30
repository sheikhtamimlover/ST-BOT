const fs = require('fs-extra');
const path = require('path');
const { getTime } = global.utils;

module.exports = {
	config: {
		name: "wlg",
		aliases: [],
		version: "2.4.78",
		author: "ST | Sheikh Tamim",
		countDown: 5,
		role: 1,
		description: {
			vi: "Quản lý hệ thống chào mừng, tạm biệt & thông báo nhóm",
			en: "Manage welcome, leave & group notification system",
			fr: "Gérer le système de bienvenue, d'au revoir et de notifications de groupe"
		},
		category: "Events configure",
		guide: {
			en: "   {pn} status: View status of current group"
				+ "\n   {pn} on: Turn on all (welcome + leave + gcnoti) for this group"
				+ "\n   {pn} off: Turn off all (welcome + leave + gcnoti) for this group"
				+ "\n   {pn} all <on|off>: Turn on/off all features for ALL groups"
				+ "\n   {pn} welcome <on|off>: Toggle welcome only"
				+ "\n   {pn} leave <on|off>: Toggle leave only"
				+ "\n   {pn} gcnoti <on|off>: Toggle group notification only"
				+ "\n   {pn} list: View all configured groups"
				+ "\n   {pn} add [tid]: Add group to list (use TID or current group)"
				+ "\n   {pn} remove [tid]: Remove group from list"
				+ "\n   {pn} r <number>: Remove group by serial number from list",
			fr: "   {pn} status : Voir le statut du groupe actuel"
				+ "\n   {pn} on : Activer tout (bienvenue + départ + notifications) pour ce groupe"
				+ "\n   {pn} off : Désactiver tout (bienvenue + départ + notifications) pour ce groupe"
				+ "\n   {pn} all <on|off> : Activer/désactiver toutes les fonctions pour TOUS les groupes"
				+ "\n   {pn} welcome <on|off> : Activer/désactiver uniquement le message de bienvenue"
				+ "\n   {pn} leave <on|off> : Activer/désactiver uniquement le message d'au revoir"
				+ "\n   {pn} gcnoti <on|off> : Activer/désactiver uniquement les notifications du groupe"
				+ "\n   {pn} list : Voir la liste de tous les groupes configurés"
				+ "\n   {pn} add [tid] : Ajouter un groupe à la liste (via TID ou le groupe actuel)"
				+ "\n   {pn} remove [tid] : Retirer un groupe de la liste"
				+ "\n   {pn} r <numéro> : Retirer un groupe de la liste par son numéro de série"
		}
	},

	langs: {
		vi: {
			status: "📊 **TRẠNG THÁI NHÓM**\n\n🔔 Welcome: **%1**\n👋 Leave: **%2**\n📢 GcNoti: **%3**\n🆔 ThreadID: **%4**\n📝 Nhóm: **%5**",
			enabledText: "✅ BẬT",
			disabledText: "❌ TẮT",
			turnedOn: "✅ Đã bật tất cả (welcome + leave + gcnoti) cho **%1** (TID: `%2`)",
			turnedOff: "❌ Đã tắt tất cả (welcome + leave + gcnoti) cho **%1** (TID: `%2`)",
			welcomeOn: "✅ Đã bật welcome cho **%1** (TID: `%2`)",
			welcomeOff: "❌ Đã tắt welcome cho **%1** (TID: `%2`)",
			leaveOn: "✅ Đã bật leave cho **%1** (TID: `%2`)",
			leaveOff: "❌ Đã tắt leave cho **%1** (TID: `%2`)",
			gcnotiOn: "✅ Đã bật group notification cho **%1** (TID: `%2`)",
			gcnotiOff: "❌ Đã tắt group notification cho **%1** (TID: `%2`)",
			addedCurrent: "✅ Đã thêm nhóm hiện tại vào danh sách.\nThread ID: %1\nTên nhóm: %2",
			addedSpecific: "✅ Đã thêm nhóm vào danh sách.\nThread ID: %1\nTên nhóm: %2",
			removed: "✅ Đã xóa nhóm khỏi danh sách.\nThread ID: %1",
			removedBySerial: "✅ Đã xóa nhóm khỏi danh sách.\nThread ID: %1\nTên nhóm: %2",
			alreadyExists: "⚠️ Nhóm này đã có trong danh sách rồi.",
			notInList: "⚠️ Nhóm này không có trong danh sách.",
			invalidSerial: "❌ Số thứ tự không hợp lệ. Vui lòng dùng số từ danh sách.",
			emptyList: "📋 Danh sách nhóm trống.\n\nDùng '{pn} add' để thêm nhóm.",
			listHeader: "📋 **DANH SÁCH NHÓM CÓ CẤU HÌNH**\n━━━━━━━━━━━━━━━━━━━━━\n\n",
			listItem: "%1. %2\n   TID: `%3`\n   W: %4 | L: %5 | G: %6\n",
			listFooter: "\n━━━━━━━━━━━━━━━━━━━━━\n💡 Dùng '{pn} r <số>' để xóa theo số thứ tự",
			noThreadName: "Nhóm không xác định",
			invalidThreadId: "❌ Thread ID không hợp lệ.",
			cannotGetThreadInfo: "⚠️ Không thể lấy thông tin nhóm: %1",
			syntaxError: "❌ Lệnh không hợp lệ",
			restartRequired: "\n⚠️ Vui lòng khởi động lại bot để áp dụng thay đổi gcnoti.",
			allGroupsOn: "✅ Đã bật tất cả tính năng cho %1 nhóm",
			allGroupsOff: "❌ Đã tắt tất cả tính năng cho %1 nhóm"
		},
		en: {
			status: "📊 **GROUP STATUS**\n\n🔔 Welcome: **%1**\n👋 Leave: **%2**\n📢 GcNoti: **%3**\n🆔 ThreadID: **%4**\n📝 Group: **%5**",
			enabledText: "✅ ON",
			disabledText: "❌ OFF",
			turnedOn: "✅ Turned on all (welcome + leave + gcnoti) for **%1** (TID: `%2`)",
			turnedOff: "❌ Turned off all (welcome + leave + gcnoti) for **%1** (TID: `%2`)",
			welcomeOn: "✅ Turned on welcome for **%1** (TID: `%2`)",
			welcomeOff: "❌ Turned off welcome for **%1** (TID: `%2`)",
			leaveOn: "✅ Turned on leave for **%1** (TID: `%2`)",
			leaveOff: "❌ Turned off leave for **%1** (TID: `%2`)",
			gcnotiOn: "✅ Turned on group notification for **%1** (TID: `%2`)",
			gcnotiOff: "❌ Turned off group notification for **%1** (TID: `%2`)",
			addedCurrent: "✅ Added current group to list.\nThread ID: %1\nThread Name: %2",
			addedSpecific: "✅ Added group to list.\nThread ID: %1\nThread Name: %2",
			removed: "✅ Removed group from list.\nThread ID: %1",
			removedBySerial: "✅ Removed group from list.\nThread ID: %1\nThread Name: %2",
			alreadyExists: "⚠️ This group is already in the list.",
			notInList: "⚠️ This group is not in the list.",
			invalidSerial: "❌ Invalid serial number. Please use a number from the list.",
			emptyList: "📋 Group list is empty.\n\nUse '{pn} add' to add groups.",
			listHeader: "📋 **CONFIGURED GROUPS LIST**\n━━━━━━━━━━━━━━━━━━━━━\n\n",
			listItem: "%1. %2\n   TID: `%3`\n   W: %4 | L: %5 | G: %6\n",
			listFooter: "\n━━━━━━━━━━━━━━━━━━━━━\n💡 Use '{pn} r <number>' to remove by serial",
			noThreadName: "Unknown Group",
			invalidThreadId: "❌ Invalid thread ID.",
			cannotGetThreadInfo: "⚠️ Cannot get thread info: %1",
			syntaxError: "❌ Invalid command",
			restartRequired: "\n⚠️ Please restart bot to apply gcnoti changes.",
			allGroupsOn: "✅ Turned on all features for %1 groups",
			allGroupsOff: "❌ Turned off all features for %1 groups"
		},
		fr: {
			status: "📊 **STATUT DU GROUPE**\n\n🔔 Bienvenue : **%1**\n👋 Départ : **%2**\n📢 Notifications (GcNoti) : **%3**\n🆔 ThreadID : **%4**\n📝 Groupe : **%5**",
			enabledText: "✅ ACTIVÉ",
			disabledText: "❌ DÉSACTIVÉ",
			turnedOn: "✅ Tout a été activé (bienvenue + départ + notifications) pour **%1** (TID : `%2`)",
			turnedOff: "❌ Tout a été désactivé (bienvenue + départ + notifications) pour **%1** (TID : `%2`)",
			welcomeOn: "✅ Message de bienvenue activé pour **%1** (TID : `%2`)",
			welcomeOff: "❌ Message de bienvenue désactivé pour **%1** (TID : `%2`)",
			leaveOn: "✅ Message d'au revoir activé pour **%1** (TID : `%2`)",
			leaveOff: "❌ Message d'au revoir désactivé pour **%1** (TID : `%2`)",
			gcnotiOn: "✅ Notifications du groupe activées pour **%1** (TID : `%2`)",
			gcnotiOff: "❌ Notifications du groupe désactivées pour **%1** (TID : `%2`)",
			addedCurrent: "✅ Le groupe actuel a été ajouté à la liste.\nID du groupe : %1\nNom du groupe : %2",
			addedSpecific: "✅ Le groupe a été ajouté à la liste.\nID du groupe : %1\nNom du groupe : %2",
			removed: "✅ Le groupe a été retiré de la liste.\nID du groupe : %1",
			removedBySerial: "✅ Le groupe a été retiré de la liste.\nID du groupe : %1\nNom du groupe : %2",
			alreadyExists: "⚠️ Ce groupe est déjà dans la liste.",
			notInList: "⚠️ Ce groupe n'est pas dans la liste.",
			invalidSerial: "❌ Numéro de série invalide. Veuillez utiliser un numéro de la liste.",
			emptyList: "📋 La liste des groupes est vide.\n\nUtilisez '{pn} add' pour ajouter des groupes.",
			listHeader: "📋 **LISTE DES GROUPES CONFIGURÉS**\n━━━━━━━━━━━━━━━━━━━━━\n\n",
			listItem: "%1. %2\n   TID : `%3`\n   B : %4 | D : %5 | N : %6\n",
			listFooter: "\n━━━━━━━━━━━━━━━━━━━━━\n💡 Utilisez '{pn} r <numéro>' pour supprimer par numéro",
			noThreadName: "Groupe inconnu",
			invalidThreadId: "❌ ID de groupe invalide.",
			cannotGetThreadInfo: "⚠️ Impossible de récupérer les infos du groupe : %1",
			syntaxError: "❌ Commande invalide",
			restartRequired: "\n⚠️ Veuillez redémarrer le bot pour appliquer les changements de notifications.",
			allGroupsOn: "✅ Toutes les fonctionnalités ont été activées pour %1 groupes",
			allGroupsOff: "❌ Toutes les fonctionnalités ont été désactivées pour %1 groupes"
		}
	},

	onStart: async function ({ args, threadsData, message, event, getLang }) {
		const { threadID } = event;
		const action = args[0]?.toLowerCase();

		try {
			switch (action) {
				// Voir le statut du groupe actuel
				case "status": {
					const threadData = await threadsData.get(threadID);
					const welcome = threadData.settings?.sendWelcomeMessage !== false ? getLang("enabledText") : getLang("disabledText");
					const leave = threadData.settings?.sendLeaveMessage !== false ? getLang("enabledText") : getLang("disabledText");
					const gcnoti = threadData.settings?.sendGcNoti !== false ? getLang("enabledText") : getLang("disabledText");

					return message.reply(getLang("status", welcome, leave, gcnoti, threadID, threadData.threadName || getLang("noThreadName")));
				}

				// Activer/désactiver pour TOUS les groupes
				case "all": {
					if (!args[1] || !["on", "off"].includes(args[1].toLowerCase()))
						return message.SyntaxError();

					const isOn = args[1].toLowerCase() === "on";
					const allThreadsData = global.db?.allThreadData || [];
					let count = 0;

					for (const thread of allThreadsData) {
						try {
							thread.settings = thread.settings || {};
							thread.settings.sendWelcomeMessage = isOn;
							thread.settings.sendLeaveMessage = isOn;
							thread.settings.sendGcNoti = isOn;
							await threadsData.set(thread.threadID, { settings: thread.settings });
							count++;
						} catch (e) {
							// Ignore les groupes en erreur
						}
					}

					return message.reply(isOn ? getLang("allGroupsOn", count) : getLang("allGroupsOff", count));
				}

				// Activer toutes les fonctions pour ce groupe
				case "on": {
					const threadData = await threadsData.get(threadID);
					threadData.settings = threadData.settings || {};
					threadData.settings.sendWelcomeMessage = true;
					threadData.settings.sendLeaveMessage = true;
					threadData.settings.sendGcNoti = true;
					await threadsData.set(threadID, { settings: threadData.settings });

					return message.reply(getLang("turnedOn", threadData.threadName || getLang("noThreadName"), threadID));
				}

				// Désactiver toutes les fonctions pour ce groupe
				case "off": {
					const threadData = await threadsData.get(threadID);
					threadData.settings = threadData.settings || {};
					threadData.settings.sendWelcomeMessage = false;
					threadData.settings.sendLeaveMessage = false;
					threadData.settings.sendGcNoti = false;
					await threadsData.set(threadID, { settings: threadData.settings });

					return message.reply(getLang("turnedOff", threadData.threadName || getLang("noThreadName"), threadID));
				}

				// Activer/désactiver uniquement welcome
				case "welcome": {
					if (!args[1] || !["on", "off"].includes(args[1].toLowerCase()))
						return message.SyntaxError();

					const threadData = await threadsData.get(threadID);
					threadData.settings = threadData.settings || {};
					threadData.settings.sendWelcomeMessage = args[1].toLowerCase() === "on";
					await threadsData.set(threadID, { settings: threadData.settings });

					return message.reply(args[1].toLowerCase() === "on"
						? getLang("welcomeOn", threadData.threadName || getLang("noThreadName"), threadID)
						: getLang("welcomeOff", threadData.threadName || getLang("noThreadName"), threadID));
				}

				// Activer/désactiver uniquement leave
				case "leave": {
					if (!args[1] || !["on", "off"].includes(args[1].toLowerCase()))
						return message.SyntaxError();

					const threadData = await threadsData.get(threadID);
					threadData.settings = threadData.settings || {};
					threadData.settings.sendLeaveMessage = args[1].toLowerCase() === "on";
					await threadsData.set(threadID, { settings: threadData.settings });

					return message.reply(args[1].toLowerCase() === "on"
						? getLang("leaveOn", threadData.threadName || getLang("noThreadName"), threadID)
						: getLang("leaveOff", threadData.threadName || getLang("noThreadName"), threadID));
				}

				// Activer/désactiver uniquement gcnoti
				case "gcnoti":
				case "noti": {
					if (!args[1] || !["on", "off"].includes(args[1].toLowerCase()))
						return message.SyntaxError();

					const threadData = await threadsData.get(threadID);
					threadData.settings = threadData.settings || {};
					threadData.settings.sendGcNoti = args[1].toLowerCase() === "on";
					await threadsData.set(threadID, { settings: threadData.settings });

					return message.reply(args[1].toLowerCase() === "on"
						? getLang("gcnotiOn", threadData.threadName || getLang("noThreadName"), threadID)
						: getLang("gcnotiOff", threadData.threadName || getLang("noThreadName"), threadID));
				}

				// Ajouter un groupe à la liste
				case "add": {
					const threadIdToAdd = args[1] || threadID;

					if (!/^\d+$/.test(threadIdToAdd)) {
						return message.reply(getLang("invalidThreadId"));
					}

					const threadData = await threadsData.get(threadIdToAdd);

					const hasWelcomeLeave = threadData.settings?.sendWelcomeMessage !== undefined || threadData.settings?.sendLeaveMessage !== undefined;
					const hasGcnoti = threadData.settings?.sendGcNoti !== undefined;

					if (hasWelcomeLeave && hasGcnoti) {
						return message.reply(getLang("alreadyExists"));
					}

					threadData.settings = threadData.settings || {};
					threadData.settings.sendWelcomeMessage = true;
					threadData.settings.sendLeaveMessage = true;
					threadData.settings.sendGcNoti = true;
					await threadsData.set(threadIdToAdd, { settings: threadData.settings });

					const threadName = threadData.threadName || getLang("noThreadName");

					if (args[1]) {
						return message.reply(getLang("addedSpecific", threadIdToAdd, threadName));
					} else {
						return message.reply(getLang("addedCurrent", threadIdToAdd, threadName));
					}
				}

				// Retirer un groupe de la liste
				case "remove": {
					const threadIdToRemove = args[1] || threadID;

					if (!/^\d+$/.test(threadIdToRemove)) {
						return message.reply(getLang("invalidThreadId"));
					}

					const threadData = await threadsData.get(threadIdToRemove);

					const hasWelcomeLeave = threadData.settings?.sendWelcomeMessage !== undefined || threadData.settings?.sendLeaveMessage !== undefined;
					const hasGcnoti = threadData.settings?.sendGcNoti !== undefined;

					if (!hasWelcomeLeave && !hasGcnoti) {
						return message.reply(getLang("notInList"));
					}

					threadData.settings = threadData.settings || {};
					delete threadData.settings.sendWelcomeMessage;
					delete threadData.settings.sendLeaveMessage;
					delete threadData.settings.sendGcNoti;
					await threadsData.set(threadIdToRemove, { settings: threadData.settings });

					return message.reply(getLang("removed", threadIdToRemove));
				}

				// Retirer par numéro de série
				case "r": {
					const serial = parseInt(args[1]);

					const allThreadsData = global.db?.allThreadData || [];
					const configuredThreads = allThreadsData.filter(t => {
						const hasWelcomeLeave = t.settings?.sendWelcomeMessage !== undefined || t.settings?.sendLeaveMessage !== undefined;
						const hasGcnoti = t.settings?.sendGcNoti !== undefined;
						return hasWelcomeLeave || hasGcnoti;
					});

					if (isNaN(serial) || serial < 1 || serial > configuredThreads.length) {
						return message.reply(getLang("invalidSerial"));
					}

					const threadToRemove = configuredThreads[serial - 1];
					const threadIdToRemove = threadToRemove.threadID;
					const threadName = threadToRemove.threadName || getLang("noThreadName");

					threadToRemove.settings = threadToRemove.settings || {};
					delete threadToRemove.settings.sendWelcomeMessage;
					delete threadToRemove.settings.sendLeaveMessage;
					delete threadToRemove.settings.sendGcNoti;
					await threadsData.set(threadIdToRemove, { settings: threadToRemove.settings });

					return message.reply(getLang("removedBySerial", threadIdToRemove, threadName));
				}

				// Lister tous les groupes configurés
				case "list":
				default: {
					const allThreadsData = global.db?.allThreadData || [];
					const configuredThreads = allThreadsData.filter(t => {
						const hasWelcomeLeave = t.settings?.sendWelcomeMessage !== undefined || t.settings?.sendLeaveMessage !== undefined;
						const hasGcnoti = t.settings?.sendGcNoti !== undefined;
						return hasWelcomeLeave || hasGcnoti;
					});

					if (configuredThreads.length === 0) {
						return message.reply(getLang("emptyList"));
					}

					let msg = getLang("listHeader");

					for (let i = 0; i < configuredThreads.length; i++) {
						const thread = configuredThreads[i];
						const threadName = thread.threadName || getLang("noThreadName");
						const welcome = thread.settings?.sendWelcomeMessage !== false ? "✅" : "❌";
						const leave = thread.settings?.sendLeaveMessage !== false ? "✅" : "❌";
						const gcnoti = thread.settings?.sendGcNoti !== false ? "✅" : "❌";

						msg += getLang("listItem", i + 1, threadName, thread.threadID, welcome, leave, gcnoti);
					}

					msg += getLang("listFooter");

					return message.reply(msg);
				}
			}
		} catch (err) {
			console.error("wlg error:", err);
			return message.reply(getLang("syntaxError"));
		}
	},

	ST: async function (ctx) {
		return this.onStart(ctx);
	}
};
			
