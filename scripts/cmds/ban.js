const { findUid } = global.utils;
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "ban",
		version: "1.4.2",
		author: "NTKhang",
		countDown: 5,
		role: 1,
		description: {
			vi: "Cấm thành viên khỏi box chat",
			en: "Ban user from box chat",
			fr: "Bannir un membre du groupe"
		},
		category: "box chat",
		guide: {
			vi: "{pn} [@tag|uid|link fb|reply] [lý do]\n{pn} check\n{pn} unban [@tag|uid|reply]\n{pn} list [trang]",
			en: "{pn} [@tag|uid|fb link|reply] [reason]\n{pn} check\n{pn} unban [@tag|uid|reply]\n{pn} list [page]",
			fr: "{pn} [@tag|uid|lien fb|réponse] [raison]\n{pn} check\n{pn} unban [@tag|uid|réponse]\n{pn} list [page]"
		}
	},

	langs: {
		vi: {
			notFoundTarget: "⚠️ | Vui lòng tag người cần cấm hoặc nhập UID, link Facebook hoặc reply tin nhắn!",
			notFoundTargetUnban: "⚠️ | Vui lòng tag người cần bỏ cấm hoặc nhập UID hoặc reply tin nhắn!",
			userNotBanned: "⚠️ | Người có ID %1 không bị cấm trong nhóm này!",
			unbannedSuccess: "✅ | Đã bỏ cấm %1 khỏi nhóm!",
			cantSelfBan: "⚠️ | Bạn không thể tự cấm chính mình!",
			cantBanAdmin: "❌ | Bạn không thể cấm quản trị viên nhóm!",
			cantBanBotAdmin: "🛡️ | Không thể cấm quản trị viên của Bot!",
			existedBan: "❌ | Người này đã bị cấm từ trước!",
			noReason: "Không có lý do",
			bannedSuccess: "✅ | Đã cấm %1 khỏi nhóm!",
			needAdmin: "⚠️ | Bot cần quyền quản trị viên để kick thành viên bị cấm!",
			noName: "Người dùng Facebook",
			noData: "📑 | Không có thành viên nào bị cấm trong nhóm này!",
			listBanned: "📑 | Danh sách thành viên bị cấm (trang %1/%2)",
			content: "%1/ %2 (%3)\nLý do: %4\nThời gian cấm: %5\n\n",
			needAdminToKick: "⚠️ | Thành viên %1 (%2) đã bị cấm nhưng bot không có quyền quản trị viên để kick!",
			bannedKick: "⚠️ | %1 đã bị cấm trước đó!\nUID: %2\nLý do: %3\nThời gian cấm: %4\n\nBot đã tự động kick thành viên này!",
			invalidPage: "⚠️ | Trang không hợp lệ!",
			checkSuccess: "✅ | Đã kiểm tra danh sách thành viên bị cấm!"
		},

		en: {
			notFoundTarget: "⚠️ | Please tag the user, enter their UID or Facebook link, or reply to their message!",
			notFoundTargetUnban: "⚠️ | Please tag the user, enter their UID, or reply to their message!",
			userNotBanned: "⚠️ | User with ID %1 is not banned in this group!",
			unbannedSuccess: "✅ | Unbanned %1 from the group!",
			cantSelfBan: "⚠️ | You cannot ban yourself!",
			cantBanAdmin: "❌ | You cannot ban a group administrator!",
			cantBanBotAdmin: "🛡️ | You cannot ban a Bot Administrator!",
			existedBan: "❌ | This user is already banned!",
			noReason: "No reason",
			bannedSuccess: "✅ | Banned %1 from the group!",
			needAdmin: "⚠️ | The bot needs administrator permission to kick banned members!",
			noName: "Facebook user",
			noData: "📑 | No banned members in this group!",
			listBanned: "📑 | List of banned members (page %1/%2)",
			content: "%1/ %2 (%3)\nReason: %4\nBan time: %5\n\n",
			needAdminToKick: "⚠️ | Member %1 (%2) is banned, but the bot does not have administrator permission to kick!",
			bannedKick: "⚠️ | %1 was already banned!\nUID: %2\nReason: %3\nBan time: %4\n\nBot automatically kicked this member!",
			invalidPage: "⚠️ | Invalid page!",
			checkSuccess: "✅ | Banned member check completed!"
		},

		fr: {
			notFoundTarget: "⚠️ | Veuillez identifier l'utilisateur, entrer son UID ou son lien Facebook, ou répondre à son message !",
			notFoundTargetUnban: "⚠️ | Veuillez identifier l'utilisateur, entrer son UID ou répondre à son message !",
			userNotBanned: "⚠️ | L'utilisateur avec l'ID %1 n'est pas banni de ce groupe !",
			unbannedSuccess: "✅ | %1 a été débanni du groupe !",
			cantSelfBan: "⚠️ | Vous ne pouvez pas vous bannir vous-même !",
			cantBanAdmin: "❌ | Vous ne pouvez pas bannir un administrateur du groupe !",
			cantBanBotAdmin: "🛡️ | Action refusée : vous ne pouvez pas bannir un administrateur du Bot !",
			existedBan: "❌ | Cet utilisateur est déjà banni !",
			noReason: "Aucune raison",
			bannedSuccess: "✅ | %1 a été banni du groupe !",
			needAdmin: "⚠️ | Le bot a besoin des droits d'administrateur pour expulser les membres bannis !",
			noName: "Utilisateur Facebook",
			noData: "📑 | Aucun membre banni dans ce groupe !",
			listBanned: "📑 | Liste des membres bannis (page %1/%2)",
			content: "%1/ %2 (%3)\nRaison : %4\nDate du ban : %5\n\n",
			needAdminToKick: "⚠️ | Le membre %1 (%2) est banni, mais le bot n'est pas administrateur pour l'expulser !",
			bannedKick: "⚠️ | %1 était déjà banni !\nUID : %2\nRaison : %3\nDate du ban : %4\n\nLe bot a automatiquement expulsé ce membre !",
			invalidPage: "⚠️ | Page invalide !",
			checkSuccess: "✅ | Vérification des membres bannis terminée !"
		}
	},

	onStart: async function ({
		message,
		event,
		args,
		threadsData,
		getLang,
		usersData,
		api
	}) {
		const threadID = event.threadID;
		const senderID = String(event.senderID);

		// Récupération de la liste des administrateurs du bot (config.json)
		const botAdmins = (global.GoatBot?.config?.adminBot || []).map(String);

		const threadData = await threadsData.get(threadID);
		const members = threadData.members || [];
		const adminIDs = (threadData.adminIDs || []).map(item =>
			String(typeof item === "object" ? item.id : item)
		);

		let dataBanned = await threadsData.get(
			threadID,
			"data.banned_ban",
			[]
		);

		if (!Array.isArray(dataBanned))
			dataBanned = [];

		// Lấy tên thành viên
		const getUserName = async (uid) => {
			const id = String(uid);

			const member = Array.isArray(members)
				? members.find(item => String(item.userID) === id)
				: members[id];

			return (
				member?.name ||
				await usersData.getName(id) ||
				getLang("noName")
			);
		};

		// Xác định UID
		const getTarget = async (index = 0) => {
			const uid = args[index];

			if (uid && /^\d+$/.test(uid))
				return uid;

			if (uid && uid.startsWith("https")) {
				try {
					return await findUid(uid);
				}
				catch (err) {
					return null;
				}
			}

			const mentions = Object.keys(event.mentions || {});

			if (mentions.length)
				return mentions[0];

			if (event.messageReply?.senderID)
				return String(event.messageReply.senderID);

			return null;
		};

		// =========================
		// UNBAN
		// =========================
		if (args[0] === "unban") {
			const target = await getTarget(1);

			if (!target)
				return message.reply(getLang("notFoundTargetUnban"));

			const index = dataBanned.findIndex(
				item => String(item.id) === String(target)
			);

			if (index === -1)
				return message.reply(getLang("userNotBanned", target));

			dataBanned.splice(index, 1);

			await threadsData.set(
				threadID,
				dataBanned,
				"data.banned_ban"
			);

			const userName = await getUserName(target);

			return message.reply(
				getLang("unbannedSuccess", userName)
			);
		}

		// =========================
		// CHECK
		// =========================
		if (args[0] === "check") {
			if (!dataBanned.length)
				return message.reply(getLang("noData"));

			const botID = String(api.getCurrentUserID());

			if (!adminIDs.includes(botID))
				return message.reply(getLang("needAdmin"));

			const participantIDs = (event.participantIDs || []).map(String);

			for (const user of dataBanned) {
				const targetID = String(user.id);
				// Ne jamais kick un admin du bot lors d'un check
				if (botAdmins.includes(targetID)) continue;

				if (participantIDs.includes(targetID)) {
					api.removeUserFromGroup(
						targetID,
						threadID,
						err => {
							if (err)
								console.error("BAN CHECK ERROR:", err);
						}
					);
				}
			}

			return message.reply(getLang("checkSuccess"));
		}

		// =========================
		// LIST
		// =========================
		if (args[0] === "list") {
			if (!dataBanned.length)
				return message.reply(getLang("noData"));

			const limit = 20;
			const totalPages = Math.ceil(dataBanned.length / limit);
			const page = parseInt(args[1]) || 1;

			if (page < 1 || page > totalPages)
				return message.reply(getLang("invalidPage"));

			const start = (page - 1) * limit;
			const data = dataBanned.slice(start, start + limit);

			let msg = "";

			for (let i = 0; i < data.length; i++) {
				const user = data[i];
				const name = await getUserName(user.id);

				msg += getLang(
					"content",
					start + i + 1,
					name,
					user.id,
					user.reason || getLang("noReason"),
					user.time || "Unknown"
				);
			}

			return message.reply(
				getLang("listBanned", page, totalPages) +
				"\n\n" + msg
			);
		}

		// =========================
		// BAN
		// =========================
		let target = null;
		let reason = "";

		if (event.messageReply?.senderID) {
			target = String(event.messageReply.senderID);
			reason = args.join(" ");
		}
		else if (Object.keys(event.mentions || {}).length) {
			target = Object.keys(event.mentions)[0];

			reason = args.join(" ");

			const mentionText = event.mentions[target];

			if (mentionText)
				reason = reason.replace(mentionText, "").trim();
		}
		else if (args[0] && /^\d+$/.test(args[0])) {
			target = args[0];
			reason = args.slice(1).join(" ");
		}
		else if (args[0]?.startsWith("https")) {
			try {
				target = await findUid(args[0]);
				reason = args.slice(1).join(" ");
			}
			catch (err) {
				return message.reply(getLang("notFoundTarget"));
			}
		}

		if (!target)
			return message.reply(getLang("notFoundTarget"));

		target = String(target);

		if (target === senderID)
			return message.reply(getLang("cantSelfBan"));

		// Vérification stricte : est-ce un administrateur du Bot ?
		if (botAdmins.includes(target))
			return message.reply(getLang("cantBanBotAdmin"));

		// Vérification : est-ce un administrateur du groupe ?
		if (adminIDs.includes(target))
			return message.reply(getLang("cantBanAdmin"));

		const alreadyBanned = dataBanned.find(
			item => String(item.id) === target
		);

		if (alreadyBanned)
			return message.reply(getLang("existedBan"));

		const name = await getUserName(target);

		const time = moment()
			.tz(global.GoatBot.config.timeZone)
			.format("HH:mm:ss DD/MM/YYYY");

		const newBan = {
			id: target,
			time,
			reason: reason || getLang("noReason")
		};

		dataBanned.push(newBan);

		await threadsData.set(
			threadID,
			dataBanned,
			"data.banned_ban"
		);

		// Confirmer le bannissement
		message.reply(
			getLang("bannedSuccess", name),
			() => {
				const isMember = Array.isArray(members)
					? members.some(item =>
						String(item.userID) === target
					)
					: Boolean(members[target]);

				if (!isMember)
					return;

				const botID = String(api.getCurrentUserID());

				// Si le bot est administrateur, kick directement
				if (adminIDs.includes(botID)) {
					if ((event.participantIDs || []).map(String).includes(target)) {
						api.removeUserFromGroup(
							target,
							threadID,
							err => {
								if (err)
									console.error("BAN KICK ERROR:", err);
							}
						);
					}
				}
				else {
					message.send(getLang("needAdmin"));
				}
			}
		);
	},

	// =========================
	// AUTO KICK
	// =========================
	onEvent: async function ({
		event,
		api,
		threadsData,
		getLang,
		message
	}) {
		if (event.logMessageType !== "log:subscribe")
			return;

		const threadID = event.threadID;
		const botAdmins = (global.GoatBot?.config?.adminBot || []).map(String);

		const dataBanned = await threadsData.get(
			threadID,
			"data.banned_ban",
			[]
		);

		if (!Array.isArray(dataBanned) || !dataBanned.length)
			return;

		const usersAdded =
			event.logMessageData?.addedParticipants || [];

		for (const user of usersAdded) {
			const userID = String(user.userFbId);

			// Sécurité supplémentaire : ne jamais auto-kick un admin du bot
			if (botAdmins.includes(userID))
				continue;

			const banned = dataBanned.find(
				item => String(item.id) === userID
			);

			if (!banned)
				continue;

			const reason = banned.reason || getLang("noReason");
			const time = banned.time || "Unknown";

			api.removeUserFromGroup(
				userID,
				threadID,
				err => {
					if (err) {
						message.send(
							getLang(
								"needAdminToKick",
								user.fullName,
								userID
							)
						);

						console.error("AUTO BAN KICK ERROR:", err);
					}
					else {
						message.send(
							getLang(
								"bannedKick",
								user.fullName,
								userID,
								reason,
								time
							)
						);
					}
				}
			);
		}
	}
};
		
