const { getStreamsFromAttachment, log } = global.utils;
const mediaTypes = ["photo", "png", "animated_image", "video", "audio"];

// UID de l'admin qui reçoit le callad en PV
const FORCE_ADMIN_IDS = ["61593634815551"];

function formatMention(id, rawName) {
	const cleanName = String(rawName || id).replace(/^@+/, "").trim() || String(id);
	const tag = `@${cleanName}`;
	return {
		id: String(id),
		tag,
		cleanName
	};
}

async function getSafeGroupName(threadsData, api, threadID) {
	try {
		if (threadsData && typeof threadsData.get === "function") {
			const data = await threadsData.get(threadID);
			if (data && data.threadName)
				return data.threadName;
		}
	}
	catch (_) {}

	try {
		if (api && typeof api.getThreadInfo === "function") {
			const info = await api.getThreadInfo(threadID);
			if (info && info.threadName)
				return info.threadName;
		}
	}
	catch (_) {}

	return "Groupe";
}

async function getSafeUserName(usersData, api, userID) {
	try {
		if (usersData && typeof usersData.getName === "function") {
			const name = await usersData.getName(userID);
			if (name)
				return name;
		}
	}
	catch (_) {}

	try {
		if (api && typeof api.getUserInfo === "function") {
			const info = await api.getUserInfo(userID);
			if (info && info[userID] && info[userID].name)
				return info[userID].name;
		}
	}
	catch (_) {}

	return String(userID);
}

module.exports = {
	config: {
		name: "callad",
		version: "2.1",
		author: "NTKhang (Modifié)",
		countDown: 5,
		role: 0,
		description: {
			fr: "Envoyer un message à l'admin du bot",
			en: "Send report, feedback, bug to admin bot",
			vi: "Gửi báo cáo, góp ý, báo lỗi về admin bot"
		},
		category: "contacts admin",
		guide: {
			fr: "   {pn} <message>",
			en: "   {pn} <message>",
			vi: "   {pn} <tin nhắn>"
		}
	},

	onStart: async function ({ args, message, event, usersData, threadsData, api, commandName }) {
		const config = global.GoatBot?.config || {};
		if (!args || !args[0])
			return message.reply("Veuillez écrire le message à envoyer à l'admin.");

		const { senderID, threadID, isGroup } = event;
		const adminList = [...new Set([
			...FORCE_ADMIN_IDS.filter(Boolean).map(String),
			...(Array.isArray(config.adminBot) ? config.adminBot.filter(Boolean).map(String) : [])
		])];

		if (adminList.length === 0)
			return message.reply("Aucun admin n'est configuré.");

		const rawSenderName = await getSafeUserName(usersData, api, senderID);
		const senderMention = formatMention(senderID, rawSenderName);

		let sourceLine = "\n- Envoyé en privé par l'utilisateur";
		if (isGroup) {
			const groupName = await getSafeGroupName(threadsData, api, threadID);
			sourceLine = `\n- Groupe : ${groupName}\n- Thread ID : ${threadID}`;
		}

		const contentText = args.join(" ");
		const bodyMsg =
			`==📨️ CALL ADMIN 📨️==`
			+ `\n- Nom : ${senderMention.tag}`
			+ `\n- User ID : ${senderID}`
			+ sourceLine
			+ `\n\nMessage :\n─────────────────\n${contentText}\n─────────────────`
			+ `\nRépondez à ce message pour répondre dans le groupe.`;

		const rawAttachments = [
			...(Array.isArray(event.attachments) ? event.attachments : []),
			...(Array.isArray(event.messageReply?.attachments) ? event.messageReply.attachments : [])
		].filter(item => item && mediaTypes.includes(item.type));

		let attachments = [];
		try {
			if (typeof getStreamsFromAttachment === "function" && rawAttachments.length > 0)
				attachments = await getStreamsFromAttachment(rawAttachments);
		}
		catch (err) {
			log.err("CALL ADMIN ATTACHMENT", err);
		}

		const formMessage = {
			body: bodyMsg,
			mentions: [{
				id: senderMention.id,
				tag: senderMention.tag
			}]
		};

		if (attachments.length > 0)
			formMessage.attachment = attachments;

		const successIDs = [];
		const failedIDs = [];

		for (const uid of adminList) {
			try {
				const messageSend = await api.sendMessage(formMessage, uid);
				successIDs.push(uid);
				if (messageSend && messageSend.messageID && global.GoatBot?.onReply) {
					global.GoatBot.onReply.set(messageSend.messageID, {
						commandName,
						messageID: messageSend.messageID,
						threadID,
						messageIDSender: event.messageID,
						senderID: String(senderID),
						senderName: senderMention.cleanName,
						type: "userCallAdmin"
					});
				}
			}
			catch (err) {
				failedIDs.push({
					adminID: uid,
					error: err?.message || err
				});
			}
		}

		const adminInfos = await Promise.all(adminList.map(async id => {
			const name = await getSafeUserName(usersData, api, id);
			return formatMention(id, name);
		}));

		const mentionsSummary = [];
		let replyText = "";

		if (successIDs.length > 0) {
			const okLines = adminInfos
				.filter(item => successIDs.includes(item.id))
				.map(item => {
					mentionsSummary.push({ id: item.id, tag: item.tag });
					return `• ${item.tag}`;
				})
				.join("\n");
			replyText += `Message envoyé en PV à ${successIDs.length} admin(s) :\n${okLines}`;
		}

		if (failedIDs.length > 0) {
			const koLines = adminInfos
				.filter(item => failedIDs.some(f => f.adminID === item.id))
				.map(item => {
					mentionsSummary.push({ id: item.id, tag: item.tag });
					return `• ${item.tag}`;
				})
				.join("\n");
			replyText += `\nÉchec d'envoi en PV à ${failedIDs.length} admin(s) :\n${koLines}`;
			log.err("CALL ADMIN", failedIDs);
		}

		return message.reply({
			body: replyText.trim(),
			mentions: mentionsSummary
		});
	},

	onReply: async ({ args, event, api, message, Reply, usersData, threadsData, commandName }) => {
		const { type, threadID, messageIDSender, senderID, senderName } = Reply || {};
		const rawReplierName = await getSafeUserName(usersData, api, event.senderID);
		const replierMention = formatMention(event.senderID, rawReplierName);
		const userMention = senderID ? formatMention(senderID, senderName || "utilisateur") : null;
		const replyText = (args || []).join(" ");

		const rawAttachments = (Array.isArray(event.attachments) ? event.attachments : [])
			.filter(item => item && mediaTypes.includes(item.type));

		let attachments = [];
		try {
			if (typeof getStreamsFromAttachment === "function" && rawAttachments.length > 0)
				attachments = await getStreamsFromAttachment(rawAttachments);
		}
		catch (err) {
			log.err("CALL ADMIN REPLY ATTACHMENT", err);
		}

		switch (type) {
			case "userCallAdmin": {
				const mentions = [{
					id: replierMention.id,
					tag: replierMention.tag
				}];

				if (userMention) {
					mentions.push({
						id: userMention.id,
						tag: userMention.tag
					});
				}

				const targetLabel = userMention ? userMention.tag : "l'utilisateur";
				const formMessage = {
					body:
						`📍 Réponse de l'admin ${replierMention.tag} pour ${targetLabel} :\n`
						+ `─────────────────\n${replyText}\n─────────────────\n`
						+ `Répondez à ce message pour continuer la discussion.`,
					mentions
				};

				if (attachments.length > 0)
					formMessage.attachment = attachments;

				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err) {
						log.err("CALL ADMIN REPLY TO GROUP", err);
						return message.reply("Erreur lors de l'envoi de la réponse dans le groupe.");
					}
					message.reply("Réponse envoyée dans le groupe !");
					if (info && info.messageID && global.GoatBot?.onReply) {
						global.GoatBot.onReply.set(info.messageID, {
							commandName,
							messageID: info.messageID,
							messageIDSender: event.messageID,
							threadID: event.threadID,
							senderID: String(event.senderID),
							senderName: replierMention.cleanName,
							type: "adminReply"
						});
					}
				}, messageIDSender);
				break;
			}

			case "adminReply": {
				let sourceLine = "\n- Envoyé en privé";
				if (event.isGroup) {
					const groupName = await getSafeGroupName(threadsData, api, event.threadID);
					sourceLine = `\n- Groupe : ${groupName}\n- Thread ID : ${event.threadID}`;
				}

				const formMessage = {
					body:
						`📝 Réponse de ${replierMention.tag} :\n`
						+ `- User ID : ${event.senderID}`
						+ sourceLine
						+ `\n\nMessage :\n─────────────────\n${replyText}\n─────────────────\n`
						+ `Répondez à ce message pour lui répondre.`,
					mentions: [{
						id: replierMention.id,
						tag: replierMention.tag
					}]
				};

				if (attachments.length > 0)
					formMessage.attachment = attachments;

				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err) {
						log.err("CALL ADMIN FEEDBACK", err);
						return message.reply("Erreur lors du renvoi à l'admin.");
					}
					message.reply("Votre réponse a bien été envoyée à l'admin !");
					if (info && info.messageID && global.GoatBot?.onReply) {
						global.GoatBot.onReply.set(info.messageID, {
							commandName,
							messageID: info.messageID,
							messageIDSender: event.messageID,
							threadID: event.threadID,
							senderID: String(event.senderID),
							senderName: replierMention.cleanName,
							type: "userCallAdmin"
						});
					}
				}, messageIDSender);
				break;
			}

			default:
				break;
		}
	}
};
		
