const { getStreamsFromAttachment, log } = global.utils;
const mediaTypes = ["photo", "png", "animated_image", "video", "audio"];

module.exports = {
	config: {
		name: "callad",
		version: "1.8",
		author: "NTKhang (Modifié)",
		countDown: 5,
		role: 0,
		description: {
			vi: "gửi báo cáo, góp ý, báo lỗi,... của bạn về admin bot",
			en: "send report, feedback, bug,... to admin bot",
			fr: "envoyer un rapport, une suggestion ou un bug à l'admin du bot"
		},
		category: "contacts admin",
		guide: {
			vi: "   {pn} <tin nhắn>",
			en: "   {pn} <message>",
			fr: "   {pn} <message>"
		}
	},

	langs: {
		vi: {
			missingMessage: "Vui lòng nhập tin nhắn bạn muốn gửi về admin",
			sendByGroup: "\n- Được gửi từ nhóm: %1\n- Thread ID: %2",
			sendByUser: "\n- Được gửi từ người dùng",
			content: "\n\nNội dung:\n─────────────────\n%1\n─────────────────\nPhản hồi tin nhắn này để gửi tin nhắn về người dùng",
			success: "Đã gửi tin nhắn của bạn về %1 admin thành công!\n%2",
			failed: "Đã có lỗi xảy ra khi gửi tin nhắn của bạn về %1 admin\n%2\nKiểm tra console để biết thêm chi tiết",
			reply: "📍 Phản hồi từ admin %1 gửi tới %2:\n─────────────────\n%3\n─────────────────\nPhản hồi tin nhắn này để tiếp tục gửi tin nhắn về admin",
			replySuccess: "Đã gửi phản hồi của bạn về admin thành công!",
			feedback: "📝 Phản hồi từ người dùng %1:\n- User ID: %2%3\n\nNội dung:\n─────────────────\n%4\n─────────────────\nPhản hồi tin nhắn này để gửi tin nhắn về người dùng",
			replyUserSuccess: "Đã gửi phản hồi của bạn về người dùng thành công!",
			noAdmin: "Hiện tại bot chưa có admin nào"
		},
		en: {
			missingMessage: "Please enter the message you want to send to admin",
			sendByGroup: "\n- Sent from group: %1\n- Thread ID: %2",
			sendByUser: "\n- Sent from user",
			content: "\n\nContent:\n─────────────────\n%1\n─────────────────\nReply this message to send message to user",
			success: "Sent your message to %1 admin successfully!\n%2",
			failed: "An error occurred while sending your message to %1 admin\n%2\nCheck console for more details",
			reply: "📍 Reply from admin %1 to %2:\n─────────────────\n%3\n─────────────────\nReply this message to continue send message to admin",
			replySuccess: "Sent your reply to admin successfully!",
			feedback: "📝 Feedback from user %1:\n- User ID: %2%3\n\nContent:\n─────────────────\n%4\n─────────────────\nReply this message to send message to user",
			replyUserSuccess: "Sent your reply to user successfully!",
			noAdmin: "Bot has no admin at the moment"
		},
		fr: {
			missingMessage: "Veuillez entrer le message que vous souhaitez envoyer à l'admin.",
			sendByGroup: "\n- Envoyé depuis le groupe : %1\n- ID du groupe : %2",
			sendByUser: "\n- Envoyé en privé par l'utilisateur",
			content: "\n\nMessage :\n─────────────────\n%1\n─────────────────\nRépondez à ce message pour répondre directement à l'utilisateur dans le groupe.",
			success: "Votre message a bien été envoyé à %1 admin(s) !\n%2",
			failed: "Une erreur est survenue lors de l'envoi à %1 admin(s)\n%2\nVérifiez la console pour plus de détails.",
			reply: "📍 Réponse de l'admin %1 pour %2 :\n─────────────────\n%3\n─────────────────\nRépondez à ce message pour continuer la discussion avec l'admin.",
			replySuccess: "Votre réponse a bien été renvoyée à l'admin !",
			feedback: "📝 Nouvelle réponse de %1 :\n- User ID : %2%3\n\nMessage :\n─────────────────\n%4\n─────────────────\nRépondez à ce message pour lui répondre.",
			replyUserSuccess: "Votre réponse a bien été envoyée dans le groupe en identifiant l'utilisateur !",
			noAdmin: "Le bot n'a aucun admin configuré pour le moment."
		}
	},

	onStart: async function ({ args, message, event, usersData, threadsData, api, commandName, getLang }) {
		const { config } = global.GoatBot;
		if (!args[0])
			return message.reply(getLang("missingMessage"));

		const { senderID, threadID, isGroup } = event;
		if (!config.adminBot || config.adminBot.length == 0)
			return message.reply(getLang("noAdmin"));

		const senderName = await usersData.getName(senderID);
		let groupInfoText = getLang("sendByUser");

		if (isGroup) {
			const threadData = await threadsData.get(threadID);
			const groupName = threadData?.threadName || (await api.getThreadInfo(threadID)).threadName || "Groupe inconnu";
			groupInfoText = getLang("sendByGroup", groupName, threadID);
		}

		const msg = "==📨️ CALL ADMIN 📨️=="
			+ `\n- Nom : ${senderName}`
			+ `\n- User ID : ${senderID}`
			+ groupInfoText;

		const formMessage = {
			body: msg + getLang("content", args.join(" ")),
			mentions: [{
				id: senderID,
				tag: senderName
			}],
			attachment: await getStreamsFromAttachment(
				[...event.attachments, ...(event.messageReply?.attachments || [])]
					.filter(item => mediaTypes.includes(item.type))
			)
		};

		const successIDs = [];
		const failedIDs = [];
		const adminNames = await Promise.all(config.adminBot.map(async item => ({
			id: item,
			name: await usersData.getName(item)
		})));

		// Envoi direct dans le PV de chaque admin configuré dans config.json
		for (const uid of config.adminBot) {
			try {
				const messageSend = await api.sendMessage(formMessage, uid);
				successIDs.push(uid);
				global.GoatBot.onReply.set(messageSend.messageID, {
					commandName,
					messageID: messageSend.messageID,
					threadID, // ID du groupe d'origine
					messageIDSender: event.messageID, // ID exact du message du gars
					senderID, // ID du gars
					senderName, // Nom du gars
					type: "userCallAdmin"
				});
			}
			catch (err) {
				failedIDs.push({
					adminID: uid,
					error: err
				});
			}
		}

		let msg2 = "";
		if (successIDs.length > 0)
			msg2 += getLang("success", successIDs.length,
				adminNames.filter(item => successIDs.includes(item.id)).map(item => `• ${item.name}`).join("\n")
			);
		if (failedIDs.length > 0) {
			msg2 += getLang("failed", failedIDs.length,
				failedIDs.map(item => `• ${adminNames.find(item2 => item2.id == item.adminID)?.name || item.adminID}`).join("\n")
			);
			log.err("CALL ADMIN", failedIDs);
		}

		return message.reply({
			body: msg2,
			mentions: adminNames.map(item => ({
				id: item.id,
				tag: item.name
			}))
		});
	},

	onReply: async ({ args, event, api, message, Reply, usersData, threadsData, commandName, getLang }) => {
		const { type, threadID, messageIDSender, senderID, senderName } = Reply;
		const replierName = await usersData.getName(event.senderID);
		const { isGroup } = event;

		switch (type) {
			// L'admin répond depuis son PV -> Envoi dans le groupe sur le message du gars
			case "userCallAdmin": {
				const mentions = [
					{
						id: event.senderID,
						tag: replierName
					}
				];

				// Ajoute la mention de l'utilisateur d'origine si disponible
				if (senderID && senderName) {
					mentions.push({
						id: senderID,
						tag: senderName
					});
				}

				const formMessage = {
					body: getLang("reply", replierName, senderName || "l'utilisateur", args.join(" ")),
					mentions,
					attachment: await getStreamsFromAttachment(
						event.attachments.filter(item => mediaTypes.includes(item.type))
					)
				};

				// Envoi dans le groupe (threadID) en citant le message du gars (messageIDSender)
				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err)
						return message.err(err);
					message.reply(getLang("replyUserSuccess"));
					global.GoatBot.onReply.set(info.messageID, {
						commandName,
						messageID: info.messageID,
						messageIDSender: event.messageID,
						threadID: event.threadID, // PV de l'admin
						senderID: event.senderID,
						senderName: replierName,
						type: "adminReply"
					});
				}, messageIDSender);
				break;
			}

			// L'utilisateur répond à la réponse de l'admin dans le groupe -> Retour dans le PV de l'admin
			case "adminReply": {
				let sendByGroup = getLang("sendByUser");
				if (isGroup) {
					const threadData = await threadsData.get(event.threadID);
					const groupName = threadData?.threadName || (await api.getThreadInfo(event.threadID)).threadName || "Groupe inconnu";
					sendByGroup = getLang("sendByGroup", groupName, event.threadID);
				}

				const formMessage = {
					body: getLang("feedback", replierName, event.senderID, sendByGroup, args.join(" ")),
					mentions: [{
						id: event.senderID,
						tag: replierName
					}],
					attachment: await getStreamsFromAttachment(
						event.attachments.filter(item => mediaTypes.includes(item.type))
					)
				};

				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err)
						return message.err(err);
					message.reply(getLang("replySuccess"));
					global.GoatBot.onReply.set(info.messageID, {
						commandName,
						messageID: info.messageID,
						messageIDSender: event.messageID,
						threadID: event.threadID, // Groupe d'origine
						senderID: event.senderID, // ID du gars
						senderName: replierName, // Nom du gars
						type: "userCallAdmin"
					});
				}, messageIDSender);
				break;
			}
			default: {
				break;
			}
		}
	}
};
			
