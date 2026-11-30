const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

if (!global.temp.welcomeEvent)
	global.temp.welcomeEvent = {};

async function getAvatarBuffer(userID) {
	const avatarUrl = `https://graph.facebook.com/${userID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(avatarUrl);
	if (!res.ok) throw new Error("Impossible de charger l'avatar");
	const arrayBuffer = await res.arrayBuffer();
	return Buffer.from(arrayBuffer);
}

/**
 * Réduit la taille de police pour tenir sur 1 ligne,
 * puis découpe en maximum 2 lignes si le texte est toujours trop long.
 */
function drawSmartText(ctx, text, x, y, maxWidth, {
	startSize,
	minSize,
	weight = "",
	lineHeightRatio = 1.2,
	maxLines = 2
}) {
	const cleanText = String(text || "").trim();
	const prefix = weight ? `${weight} ` : "";
	let fontSize = startSize;
	ctx.font = `${prefix}${fontSize}px Sans`;

	// 1. Diminue la police tant que ça ne tient pas sur une ligne
	while (fontSize > minSize && ctx.measureText(cleanText).width > maxWidth) {
		fontSize -= 2;
		ctx.font = `${prefix}${fontSize}px Sans`;
	}

	// Si ça tient sur une seule ligne, on dessine directement
	if (ctx.measureText(cleanText).width <= maxWidth || maxLines === 1) {
		let line = cleanText;
		if (ctx.measureText(line).width > maxWidth) {
			while (line.length > 0 && ctx.measureText(`${line}…`).width > maxWidth) {
				line = line.slice(0, -1);
			}
			line = `${line}…`;
		}
		ctx.fillText(line, x, y);
		return y + fontSize * lineHeightRatio;
	}

	// 2. Sinon, découpe en mots sur maxLines (2 lignes max)
	const words = cleanText.split(/\s+/);
	const lines = [];
	let currentLine = "";

	for (let i = 0; i < words.length; i++) {
		const word = words[i];
		const testLine = currentLine ? `${currentLine} ${word}` : word;

		if (ctx.measureText(testLine).width <= maxWidth) {
			currentLine = testLine;
		} else {
			if (!currentLine) {
				let partial = word;
				while (partial.length > 0 && ctx.measureText(partial).width > maxWidth) {
					partial = partial.slice(0, -1);
				}
				lines.push(partial || word.slice(0, 1));
				currentLine = word.slice(partial.length);
			} else {
				lines.push(currentLine);
				currentLine = word;
			}

			if (lines.length === maxLines - 1) {
				const remaining = [currentLine, ...words.slice(i + 1)].join(" ").trim();
				let lastLine = remaining;
				while (lastLine.length > 0 && ctx.measureText(lastLine).width > maxWidth) {
					lastLine = lastLine.slice(0, -1);
				}
				if (lastLine !== remaining && lastLine.length > 1) {
					lastLine = `${lastLine.slice(0, -1)}…`;
				}
				lines.push(lastLine);
				currentLine = "";
				break;
			}
		}
	}

	if (currentLine && lines.length < maxLines) {
		lines.push(currentLine);
	}

	const stepY = fontSize * lineHeightRatio;
	lines.forEach((lineText, idx) => {
		ctx.fillText(lineText, x, y + idx * stepY);
	});

	return y + lines.length * stepY;
}

async function generateWelcomeImage({
	userID,
	displayName,
	threadName,
	memberNumber,
	totalMembers,
	totalAdmins,
	addedByName,
	timeString
}) {
	const width = 900;
	const height = 430;
	const canvas = createCanvas(width, height);
	const ctx = canvas.getContext("2d");

	// Fond dégradé vert-bleu moderne
	const bgGradient = ctx.createLinearGradient(0, 0, width, height);
	bgGradient.addColorStop(0, "#0f2027");
	bgGradient.addColorStop(0.5, "#203a43");
	bgGradient.addColorStop(1, "#2c5364");
	ctx.fillStyle = bgGradient;
	ctx.fillRect(0, 0, width, height);

	// Bordure décorative
	ctx.strokeStyle = "#4ecdc4";
	ctx.lineWidth = 6;
	ctx.strokeRect(18, 18, width - 36, height - 36);

	// Avatar circulaire à gauche
	const avatarSize = 190;
	const avatarX = 65;
	const avatarY = (height - avatarSize) / 2;

	ctx.save();
	ctx.beginPath();
	ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
	ctx.closePath();
	ctx.clip();

	try {
		const avatarBuffer = await getAvatarBuffer(userID);
		const avatarImg = await loadImage(avatarBuffer);
		ctx.drawImage(avatarImg, avatarX, avatarY, avatarSize, avatarSize);
	} catch (e) {
		ctx.fillStyle = "#2d5a68";
		ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
	}
	ctx.restore();

	// Anneau autour de l'avatar
	ctx.beginPath();
	ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 4;
	ctx.stroke();

	// Heure affichée en haut à droite
	ctx.textAlign = "right";
	ctx.fillStyle = "#a8dadc";
	ctx.font = "bold 20px Sans";
	ctx.fillText(`🕒 ${timeString}`, width - 40, 72);

	// Zone texte à droite
	const textX = 295;
	const maxTextWidth = width - textX - 36; // 569 px
	ctx.textAlign = "left";

	// Titre fixe
	ctx.fillStyle = "#4ecdc4";
	ctx.font = "bold 34px Sans";
	ctx.fillText("BIENVENUE", textX, 75);

	// Nom du nouveau membre
	ctx.fillStyle = "#ffffff";
	let nextY = drawSmartText(ctx, displayName || "Nouveau membre", textX, 125, maxTextWidth, {
		startSize: 40,
		minSize: 20,
		weight: "bold",
		lineHeightRatio: 1.18,
		maxLines: 2
	});

	// Nom du groupe
	ctx.fillStyle = "#e0f7fa";
	nextY = drawSmartText(ctx, `Groupe : ${threadName || "Groupe"}`, textX, nextY + 10, maxTextWidth, {
		startSize: 25,
		minSize: 16,
		lineHeightRatio: 1.2,
		maxLines: 2
	});

	// Ajouté par
	ctx.fillStyle = "#ffe66d";
	nextY = drawSmartText(ctx, `Ajouté par : ${addedByName}`, textX, nextY + 10, maxTextWidth, {
		startSize: 22,
		minSize: 15,
		lineHeightRatio: 1.2,
		maxLines: 2
	});

	// Membre #, Total et Admins
	ctx.fillStyle = "#b2ebf2";
	ctx.font = "20px Sans";
	ctx.fillText(
		`Membre #${memberNumber}  •  Total : ${totalMembers}  •  Admins : ${totalAdmins}`,
		textX,
		Math.min(nextY + 16, height - 34)
	);

	// Sauvegarde temporaire
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
	const filePath = path.join(cacheDir, `welcome_${Date.now()}_${Math.random().toString(36).slice(2)}.png`);
	const buffer = canvas.toBuffer("image/png");
	fs.writeFileSync(filePath, buffer);
	return filePath;
}

module.exports = {
	config: {
		name: "welcome",
		version: "2.6.0",
		author: "ST | Sheikh Tamim",
		category: "events"
	},

	langs: {
		vi: {
			welcomeMessage: "Cảm ơn bạn đã mời tôi vào nhóm!\nPrefix bot: %1\nĐể xem danh sách lệnh hãy nhập: %1help"
		},
		en: {
			welcomeMessage: "Thank you for inviting me to the group!\nBot prefix: %1\nTo view the list of commands, please enter: %1help"
		},
		fr: {
			welcomeMessage: "Merci de m'avoir invité dans le groupe !\nPréfixe du bot : %1\nPour voir la liste des commandes, tapez : %1help"
		}
	},

	onStart: async ({ threadsData, message, event, api, getLang, usersData }) => {
		if (event.logMessageType == "log:subscribe")
			return async function () {
				const { threadID } = event;
				const { nickNameBot } = global.GoatBot.config;
				const prefix = global.utils.getPrefix(threadID);
				const dataAddedParticipants = event.logMessageData.addedParticipants;

				// Si le bot lui-même est ajouté au groupe
				if (dataAddedParticipants.some((item) => item.userFbId == api.getCurrentUserID())) {
					if (nickNameBot)
						api.changeNickname(nickNameBot, threadID, api.getCurrentUserID());

					const { threadApproval } = global.GoatBot.config;
					if (threadApproval && threadApproval.enable) {
						try {
							const isAutoApprovedThread = threadApproval.autoApprovedThreads && threadApproval.autoApprovedThreads.includes(threadID);

							if (isAutoApprovedThread) {
								await threadsData.set(threadID, { approved: true });
								console.log(`Auto-approved thread ${threadID} from autoApprovedThreads list`);

								setTimeout(async () => {
									try {
										await api.sendMessage(getLang("welcomeMessage", prefix), threadID);
									} catch (err) {
										console.error(`Failed to send welcome message to auto-approved thread ${threadID}:`, err.message);
									}
								}, 2000);
								return null;
							}

							await threadsData.set(threadID, { approved: false });

							if (threadApproval.adminNotificationThreads && threadApproval.adminNotificationThreads.length > 0 && threadApproval.sendNotifications !== false) {
								setTimeout(async () => {
									try {
										let threadInfo = { threadName: "Unknown", participantIDs: [] };
										let addedByName = "Unknown";

										try {
											try {
												const threadData = await threadsData.get(threadID);
												if (threadData && threadData.threadName && threadData.threadName !== "Unknown") {
													threadInfo.threadName = threadData.threadName;
													threadInfo.participantIDs = threadData.members || [];
												} else {
													throw new Error("threadsData returned unknown or empty");
												}
											} catch (threadsDataErr) {
												await new Promise(resolve => setTimeout(resolve, 3000));
												const info = await api.getThreadInfo(threadID);
												if (info && info.threadName) {
													threadInfo = info;
												} else {
													threadInfo.threadName = `Thread ${threadID}`;
													threadInfo.participantIDs = [];
												}
											}
										} catch (err) {
											console.error(`Failed to get thread info for ${threadID}:`, err.message);
											threadInfo.threadName = `Thread ${threadID}`;
											threadInfo.participantIDs = [];
										}

										try {
											if (event.author) {
												addedByName = await usersData.getName(event.author);
												if (!addedByName || addedByName === "Unknown") {
													try {
														const userInfo = await api.getUserInfo(event.author);
														if (userInfo && userInfo[event.author] && userInfo[event.author].name) {
															addedByName = userInfo[event.author].name;
														} else {
															addedByName = `User ${event.author}`;
														}
													} catch (apiErr) {
														addedByName = `User ${event.author}`;
													}
												}
											}
										} catch (err) {
											console.error(`Failed to get user info:`, err.message);
											addedByName = "Unknown User";
										}

										const notificationMessage = `🔔 BOT ADDED TO NEW THREAD 🔔\n\n` +
											`📋 Thread Name: ${threadInfo.threadName || "Unknown"}\n` +
											`🆔 Thread ID: ${threadID}\n` +
											`👤 Added by: ${addedByName}\n` +
											`👥 Members: ${threadInfo.participantIDs?.length || 0}\n` +
											`⏰ Time: ${new Date().toLocaleString()}\n\n` +
											`⚠️ This thread is NOT APPROVED. Bot will not respond to any commands.\n` +
											`Use "${prefix}mthread" to manage thread approvals.`;

										for (let i = 0; i < threadApproval.adminNotificationThreads.length; i++) {
											const notifyThreadID = threadApproval.adminNotificationThreads[i];
											try {
												if (i > 0) await new Promise(resolve => setTimeout(resolve, 1500));
												await api.sendMessage(notificationMessage, notifyThreadID);
											} catch (err) {
												console.error(`Failed to send notification to thread ${notifyThreadID}:`, err.message);
											}
										}
									} catch (err) {
										console.error(`Failed to send notifications:`, err.message);
									}
								}, 5000);
							}

							if (threadApproval.sendThreadMessage !== false) {
								setTimeout(async () => {
									try {
										await new Promise(resolve => setTimeout(resolve, 5000));
										const warningMessage = `⚠️ This thread is not approved yet. Bot will not respond to any commands until approved by an admin.\n\nUse "${prefix}help" after approval to see available commands.`;
										await api.sendMessage(warningMessage, threadID);
									} catch (err) {
										if (err.error === 1545116 || err.errorSummary === 'Thread disabled') {
											console.log(`Thread ${threadID} is disabled, skipping approval message`);
										} else {
											console.error(`Failed to send approval message to thread ${threadID}:`, err.message);
										}
									}
								}, 10000);
							}

							return null;
						} catch (err) {
							console.error(`Thread approval system error:`, err.message);
						}
					}

					setTimeout(async () => {
						try {
							await api.sendMessage(getLang("welcomeMessage", prefix), threadID);
						} catch (err) {
							console.error(`Failed to send welcome message to thread ${threadID}:`, err.message);
						}
					}, 2000);
					return null;
				}

				// Nouveau(x) membre(s) ajouté(s) au groupe
				if (!global.temp.welcomeEvent[threadID])
					global.temp.welcomeEvent[threadID] = {
						joinTimeout: null,
						dataAddedParticipants: []
					};

				global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...dataAddedParticipants);
				clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

				global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async function () {
					const threadData = await threadsData.get(threadID);

					if (threadData.settings && threadData.settings.sendWelcomeMessage === false)
						return;

					const addedList = global.temp.welcomeEvent[threadID]?.dataAddedParticipants || [];
					const dataBanned = threadData.data?.banned_ban || [];
					const threadName = threadData.threadName || "";
					const validUsers = [];

					for (const user of addedList) {
						if (dataBanned.some((item) => item.id == user.userFbId))
							continue;
						validUsers.push(user);
					}

					if (validUsers.length === 0) {
						delete global.temp.welcomeEvent[threadID];
						return;
					}

					// Récupération du nombre total de membres et d'admins
					const membersList = threadData.members || [];
					const totalMembers = membersList.length;
					let totalAdmins = Array.isArray(threadData.adminIDs) ? threadData.adminIDs.length : 0;

					// Sécurité si adminIDs n'est pas encore en cache dans threadsData
					if (totalAdmins === 0) {
						try {
							const info = await api.getThreadInfo(threadID);
							if (info && Array.isArray(info.adminIDs)) {
								totalAdmins = info.adminIDs.length;
							}
						} catch (e) {
							// Ignore si l'API échoue
						}
					}

					let addedByName = "Unknown";
					try {
						if (event.author) {
							addedByName = await usersData.getName(event.author);
							if (!addedByName || addedByName === "Unknown") {
								try {
									const userInfo = await api.getUserInfo(event.author);
									if (userInfo && userInfo[event.author] && userInfo[event.author].name) {
										addedByName = userInfo[event.author].name;
									}
								} catch (apiErr) {
									// Garde Unknown
								}
							}
						}
					} catch (err) {
						console.error(`Failed to get added by user info:`, err.message);
					}

					try {
						const today = new Date().toISOString().split("T")[0];
						if (!threadData.data) threadData.data = {};
						if (!threadData.data.dailyJoinStats || typeof threadData.data.dailyJoinStats !== "object") {
							threadData.data.dailyJoinStats = {};
						}
						threadData.data.dailyJoinStats[today] = (threadData.data.dailyJoinStats[today] || 0) + validUsers.length;
						await threadsData.set(threadID, { data: threadData.data });
					} catch (err) {
						console.error(`Failed to track daily joins:`, err.message);
					}

					// Formatage de l'heure actuelle
					const timeString = typeof getTime === "function"
						? getTime("HH:mm")
						: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

					// Envoi individuel pour chaque nouveau membre
					for (let i = 0; i < validUsers.length; i++) {
						const user = validUsers[i];
						const position = membersList.indexOf(user.userFbId) + 1;
						const memberNumber = position > 0 ? position : totalMembers;

						const imgPath = await generateWelcomeImage({
							userID: user.userFbId,
							displayName: user.fullName,
							threadName,
							memberNumber,
							totalMembers,
							totalAdmins,
							addedByName,
							timeString
						});

						const stream = fs.createReadStream(imgPath);
						await message.send({
							body: `Bienvenue ${user.fullName} dans ${threadName || "le groupe"} !`,
							mentions: [{ tag: user.fullName, id: user.userFbId }],
							attachment: stream
						});

						setTimeout(() => {
							if (fs.existsSync(imgPath)) {
								fs.unlinkSync(imgPath);
							}
						}, 10000);

						// Petite pause entre chaque envoi pour éviter le spam API si plusieurs personnes sont ajoutées
						if (i < validUsers.length - 1) {
							await new Promise((resolve) => setTimeout(resolve, 1000));
						}
					}

					delete global.temp.welcomeEvent[threadID];
				}, 1500);
			};
	}
};
			
