const config = global.GoatBot?.config || {};

module.exports = {
	config: {
		name: "kick",
		version: "2.1",
		author: "PEDRI",
		countDown: 5,
		role: 1,
		description: {
			vi: "Kick thành viên khỏi box chat",
			en: "Kick member out of chat box"
		},
		category: "box chat",
		guide: {
			vi: "   {pn} @tags: dùng để kick những người được tag",
			en: "   {pn} @tags: use to kick members who are tagged"
		}
	},

	langs: {
		vi: {
			needAdmin: "Bot phải là quản trị viên nhóm mới có thể kick thành viên.",
			success: "Đã kick thành công %1 thành viên.",
			failed: "Không thể kick thành viên: %1",
			noTarget: "Vui lòng tag người cần kick hoặc trả lời tin nhắn của họ.",
			protectedBotAdmin: "Không thể kick quản trị viên của bot: %1"
		},
		en: {
			needAdmin: "The bot must be a group admin to kick members.",
			success: "Successfully kicked %1 member(s).",
			failed: "Failed to kick member: %1",
			noTarget: "Please tag the member or reply to their message.",
			protectedBotAdmin: "Cannot kick bot admin(s): %1"
		}
	},

	onStart: async function ({
		message,
		event,
		args,
		threadsData,
		usersData,
		api,
		getLang
	}) {
		try {
			const botID = api.getCurrentUserID();
			const adminIDs = await threadsData.get(event.threadID, "adminIDs");

			if (!adminIDs || !adminIDs.includes(botID)) {
				return message.reply(getLang("needAdmin"));
			}

			// Liste des admins du bot (convertie en chaînes de caractères pour éviter tout mismatch)
			const botAdminIDs = new Set(
				(global.GoatBot?.config?.adminBot || config.adminBot || []).map(String)
			);

			let uids = [];

			if (event.messageReply && !args[0]) {
				uids.push(event.messageReply.senderID);
			} else {
				uids = Object.keys(event.mentions || {});
			}

			// Retire les doublons et le compte du bot lui-même
			uids = [...new Set(uids.map(String))].filter(uid => uid !== String(botID));

			if (uids.length === 0) {
				return message.reply(getLang("noTarget"));
			}

			// Sépare les admins du bot des membres pouvant être kickés
			const protectedAdmins = uids.filter(uid => botAdminIDs.has(uid));
			const targetUids = uids.filter(uid => !botAdminIDs.has(uid));

			if (protectedAdmins.length > 0) {
				const protectedNames = await Promise.all(
					protectedAdmins.map(uid => usersData.getName(uid).catch(() => uid))
				);
				await message.reply(getLang("protectedBotAdmin", protectedNames.join(", ")));
			}

			if (targetUids.length === 0) {
				return;
			}

			let success = 0;
			let failed = 0;

			for (const uid of targetUids) {
				try {
					// Double sécurité juste avant l'appel API
					if (botAdminIDs.has(String(uid)) || String(uid) === String(botID)) {
						continue;
					}
					await api.removeUserFromGroup(uid, event.threadID);
					success++;
				} catch (err) {
					failed++;
				}
			}

			if (success > 0) {
				await message.reply(getLang("success", success));
			}

			if (failed > 0) {
				await message.reply(getLang("failed", failed));
			}
		} catch (err) {
			console.error(err);
			return message.reply(
				"Une erreur est survenue pendant l'exécution de la commande."
			);
		}
	}
};
		
