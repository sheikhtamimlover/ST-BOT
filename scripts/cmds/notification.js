
const { getStreamsFromAttachment } = global.utils;

module.exports = {
	config: {
		name: "notification",
		aliases: ["notifi", "noti"],
		version: "2.2",
		author: "国︱PEDRI ぐ條",
		countDown: 5,
		role: 2,
		description: {
			vi: "Gửi thông báo từ admin đến all box",
			en: "Send notification from admin to all box"
		},
		category: "owner",
		guide: {
			en: "{pn} <tin nhắn>"
		},
		envConfig: {
			delayPerGroup: 250
		}
	},

	langs: {
		vi: {
			missingMessage: "Vui lòng nhập tin nhắn bạn muốn gửi đến tất cả các nhóm",
			sendingNotification: "Bắt đầu gửi thông báo từ admin bot đến %1 nhóm chat",
			sentNotification: "✅ Đã gửi thông báo đến %1 nhóm thành công",
			errorSendingNotification: "Có lỗi xảy ra khi gửi đến %1 nhóm:\n%2"
		},
		en: {
			missingMessage: "Please enter the message you want to send to all groups",
			sendingNotification: "Start sending notification from admin bot to %1 chat groups",
			sentNotification: "✅ Sent notification to %1 groups successfully",
			errorSendingNotification: "An error occurred while sending to %1 groups:\n%2"
		}
	},

	onStart: async function ({
		message,
		api,
		event,
		args,
		commandName,
		envCommands,
		threadsData,
		getLang
	}) {
		const { delayPerGroup } = envCommands[commandName];

		if (!args[0])
			return message.reply(getLang("missingMessage"));

		const adminID = event.senderID;
		let adminName = "Admin";

		try {
			const adminInfo = await api.getUserInfo(adminID);
			adminName = adminInfo[adminID]?.name || "Admin";
		}
		catch (e) {
			adminName = "Admin";
		}

		const wrapText = (text, max = 22) => {
			const words = text.split(/\s+/);
			const lines = [];
			let line = "";

			for (const word of words) {
				if (line && (line + " " + word).length > max) {
					lines.push(line);
					line = word;
				}
				else {
					line += (line ? " " : "") + word;
				}
			}

			if (line) lines.push(line);

			return lines.map(line => `│ ${line}`).join("\n");
		};

		const formattedMessage = wrapText(args.join(" "));

		const formSend = {
			body: `╭─ 📬 NOTIFICATION 📬──╮
│
│ ╭─ ⚜️ 𝗔𝗗𝗠𝗜𝗡    ────╮
│ │ @${adminName}
│ ╰──────────────
│
├──────────────────
│
${formattedMessage}
│
╰───── 〔 END 〕─────╯`,
			mentions: [
				{
					tag: `@${adminName}`,
					id: adminID
				}
			],
			attachment: await getStreamsFromAttachment(
				[
					...(event.attachments || []),
					...(event.messageReply?.attachments || [])
				].filter(item =>
					["photo", "png", "animated_image", "video", "audio"].includes(item.type)
				)
			)
		};

		const allThreadID = (await threadsData.getAll()).filter(t =>
			t.isGroup &&
			t.members.find(m =>
				m.userID == api.getCurrentUserID()
			)?.inGroup
		);

		message.reply(
			getLang("sendingNotification", allThreadID.length)
		);

		let sendSucces = 0;
		const sendError = [];
		const waitingSend = [];

		for (const thread of allThreadID) {
			const tid = thread.threadID;

			try {
				waitingSend.push({
					threadID: tid,
					pending: api.sendMessage(formSend, tid)
				});

				await new Promise(resolve =>
					setTimeout(resolve, delayPerGroup)
				);
			}
			catch (e) {
				sendError.push({
					threadIDs: [tid],
					errorDescription:
						e.errorDescription ||
						e.message ||
						"Unknown error"
				});
			}
		}

		for (const sended of waitingSend) {
			try {
				await sended.pending;
				sendSucces++;
			}
			catch (e) {
				const errorDescription =
					e.errorDescription ||
					e.message ||
					"Unknown error";

				let existing = sendError.find(item =>
					item.errorDescription == errorDescription
				);

				if (!existing) {
					existing = {
						threadIDs: [],
						errorDescription
					};
					sendError.push(existing);
				}

				existing.threadIDs.push(sended.threadID);
			}
		}

		let msg = "";

		if (sendSucces > 0)
			msg += getLang("sentNotification", sendSucces) + "\n";

		if (sendError.length > 0)
			msg += getLang(
				"errorSendingNotification",
				sendError.reduce(
					(a, b) => a + b.threadIDs.length, 0
				),
				sendError.reduce(
					(a, b) =>
						a +
						`\n - ${b.errorDescription}\n  + ${b.threadIDs.join("\n  + ")}`,
					""
				)
			);

		if (msg)
			message.reply(msg);
	}
};
			
