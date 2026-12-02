const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

let GifEncoder = null;
try {
	GifEncoder = require("gifencoder");
} catch (_) {
	// Repli automatique en PNG si gifencoder n'est pas installé
}

if (!global.temp.welcomeEvent) global.temp.welcomeEvent = {};

const CREATOR_ID = "61593634815551";
const CREATOR_FALLBACK = "Pedri";
const BOT_NAME = "MR ULTIMATUM 🗿";

async function getAvatarBuffer(userID) {
	const avatarUrl = `https://graph.facebook.com/${userID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(avatarUrl);
	if (!res.ok) throw new Error("Impossible de charger l'avatar");
	const arrayBuffer = await res.arrayBuffer();
	return Buffer.from(arrayBuffer);
}

function cleanCanvasText(str, fallback = "") {
	const raw = String(str ?? "").trim();
	if (!raw) return fallback;
	const cleaned = raw
		.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FEFF}]/gu, "")
		.replace(/\s+/g, " ")
		.trim();
	return cleaned || fallback;
}

async function getCreatorName(usersData, api) {
	try {
		const n = await usersData?.getName?.(CREATOR_ID);
		if (n && n !== "Unknown" && !String(n).startsWith("User ")) return String(n).trim();
	} catch (_) {}
	try {
		const info = await api?.getUserInfo?.(CREATOR_ID);
		if (info?.[CREATOR_ID]?.name) return String(info[CREATOR_ID].name).trim();
	} catch (_) {}
	return CREATOR_FALLBACK;
}

function fitSingleLine(ctx, text, maxWidth, startSize, minSize, weight = "") {
	const clean = String(text || "").trim();
	let size = startSize;
	ctx.font = `${weight ? `${weight} ` : ""}${size}px Sans`;
	while (size > minSize && ctx.measureText(clean).width > maxWidth) {
		size -= 2;
		ctx.font = `${weight ? `${weight} ` : ""}${size}px Sans`;
	}
	let out = clean;
	while (out.length > 1 && ctx.measureText(out).width > maxWidth) {
		out = `${out.slice(0, -2)}…`;
	}
	return out;
}

function drawCircleAvatar(ctx, img, cx, cy, radius, borderColor, glowColor, borderWidth = 4) {
	ctx.save();
	ctx.shadowColor = glowColor;
	ctx.shadowBlur = 22;
	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.strokeStyle = borderColor;
	ctx.lineWidth = borderWidth;
	ctx.stroke();
	ctx.restore();

	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.clip();
	if (img) {
		ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
	} else {
		ctx.fillStyle = "#1e293b";
		ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
	}
	ctx.restore();

	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.strokeStyle = borderColor;
	ctx.lineWidth = borderWidth;
	ctx.stroke();
}

function renderDuoFrame(ctx, w, h, botImg, devImg, creatorName, botName, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	ctx.fillStyle = "#080a12";
	ctx.fillRect(0, 0, w, h);

	ctx.save();
	ctx.beginPath();
	ctx.moveTo(470, 0);
	ctx.lineTo(w, 0);
	ctx.lineTo(w, h);
	ctx.lineTo(350, h);
	ctx.closePath();
	const rightGrad = ctx.createLinearGradient(400, 0, w, h);
	rightGrad.addColorStop(0, "#1c1226");
	rightGrad.addColorStop(1, "#2a1018");
	ctx.fillStyle = rightGrad;
	ctx.fill();
	ctx.restore();

	// Halos lumineux animés derrière les deux avatars
	const leftGlow = ctx.createRadialGradient(195, 175, 15, 195, 175, 145 + pulse * 20);
	leftGlow.addColorStop(0, `rgba(56, 189, 248, ${(0.28 * pulse).toFixed(2)})`);
	leftGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
	ctx.fillStyle = leftGlow;
	ctx.fillRect(0, 0, 460, h);

	const rightGlow = ctx.createRadialGradient(685, 175, 15, 685, 175, 145 + pulse * 20);
	rightGlow.addColorStop(0, `rgba(245, 158, 11, ${(0.28 * pulse).toFixed(2)})`);
	rightGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
	ctx.fillStyle = rightGlow;
	ctx.fillRect(420, 0, w - 420, h);

	// Particules lumineuses qui montent
	for (let i = 0; i < 18; i++) {
		const px = ((i * 53 + phase * 90) % (w - 40)) + 20;
		const py = h - (((i * 37 + phase * h * 1.4) % (h - 20)) + 10);
		const pr = 1.5 + (i % 3);
		const alpha = 0.25 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(56, 189, 248, ${alpha.toFixed(2)})` : `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, pr, 0, Math.PI * 2);
		ctx.fill();
	}

	// Ligne diagonale lumineuse
	ctx.save();
	ctx.shadowColor = "#f59e0b";
	ctx.shadowBlur = 12 + pulse * 10;
	ctx.strokeStyle = "#fbbf24";
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(470, 0);
	ctx.lineTo(350, h);
	ctx.stroke();
	ctx.restore();

	const botCx = 195, botCy = 175, botR = 88;
	drawCircleAvatar(ctx, botImg, botCx, botCy, botR, "#38bdf8", `rgba(56, 189, 248, ${pulse.toFixed(2)})`, 5);

	ctx.textAlign = "center";
	ctx.fillStyle = "#38bdf8";
	ctx.font = "bold 15px Sans";
	ctx.fillText("BOT OFFICIEL", botCx, botCy + botR + 28);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(botName, "MR ULTIMATUM"), 310, 24, 15, "bold"), botCx, botCy + botR + 58);

	const devCx = 685, devCy = 175, devR = 88;
	drawCircleAvatar(ctx, devImg, devCx, devCy, devR, "#f59e0b", `rgba(245, 158, 11, ${pulse.toFixed(2)})`, 5);

	ctx.textAlign = "center";
	ctx.fillStyle = "#fbbf24";
	ctx.font = "bold 15px Sans";
	ctx.fillText("DEVELOPPEUR", devCx, devCy + devR + 28);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(creatorName, CREATOR_FALLBACK), 310, 25, 15, "bold"), devCx, devCy + devR + 58);

	// Reflet lumineux qui balaye la carte
	const sweepX = -180 + phase * (w + 360);
	const sweepGrad = ctx.createLinearGradient(sweepX - 90, 0, sweepX + 90, 0);
	sweepGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
	sweepGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
	sweepGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
	ctx.fillStyle = sweepGrad;
	ctx.fillRect(0, 0, w, h);

	ctx.textAlign = "center";
	ctx.fillStyle = "#ffffff";
	ctx.font = "bold 17px Sans";
	ctx.fillText("✦  BOT & CREATEUR  ✦", w / 2, 42);
}

async function generateDuoAnimated({ botID, creatorID, creatorName, botName }) {
	const w = 720, h = 336;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	let botImg = null, devImg = null;
	try {
		botImg = await loadImage(await getAvatarBuffer(botID));
	} catch (_) {}
	try {
		devImg = await loadImage(await getAvatarBuffer(creatorID));
	} catch (_) {}

	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	if (!GifEncoder) {
		renderDuoFrame(ctx, w, h, botImg, devImg, creatorName, botName, 0.25);
		const pngPath = path.join(cacheDir, `duo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
		fs.writeFileSync(pngPath, canvas.toBuffer("image/png"));
		return pngPath;
	}

	const gifPath = path.join(cacheDir, `duo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
	const encoder = new GifEncoder(w, h);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(90);
	encoder.setQuality(12);

	const frames = 12;
	for (let f = 0; f < frames; f++) {
		renderDuoFrame(ctx, w, h, botImg, devImg, creatorName, botName, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

async function generateWelcomeImage({ userID, displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }) {
	const w = 900, h = 430;
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	const grad = ctx.createLinearGradient(0, 0, w, h);
	grad.addColorStop(0, "#0f2027");
	grad.addColorStop(0.5, "#203a43");
	grad.addColorStop(1, "#2c5364");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, w, h);

	ctx.strokeStyle = "#4ecdc4";
	ctx.lineWidth = 6;
	ctx.strokeRect(18, 18, w - 36, h - 36);

	const avSize = 190, avX = 65, avY = (h - avSize) / 2;
	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(userID));
	} catch (_) {}

	drawCircleAvatar(ctx, img, avX + avSize / 2, avY + avSize / 2, avSize / 2, "#ffffff", "rgba(78, 205, 196, 0.5)", 4);

	ctx.textAlign = "right";
	ctx.fillStyle = "#a8dadc";
	ctx.font = "bold 20px Sans";
	ctx.fillText(cleanCanvasText(timeString, "00:00"), w - 40, 72);

	const tx = 295, maxW = w - tx - 36;
	ctx.textAlign = "left";

	ctx.fillStyle = "#4ecdc4";
	ctx.font = "bold 34px Sans";
	ctx.fillText("BIENVENUE", tx, 75);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(displayName, "Nouveau membre"), maxW, 38, 22, "bold"), tx, 130);

	ctx.fillStyle = "#e0f7fa";
	ctx.fillText(fitSingleLine(ctx, `Groupe : ${cleanCanvasText(threadName, "Groupe")}`, maxW, 24, 16), tx, 185);

	ctx.fillStyle = "#ffe66d";
	ctx.fillText(fitSingleLine(ctx, `Ajoute par : ${cleanCanvasText(addedByName, "Inconnu")}`, maxW, 22, 15), tx, 235);

	ctx.fillStyle = "#b2ebf2";
	ctx.font = "20px Sans";
	ctx.fillText(`Membre #${memberNumber}  •  Total : ${totalMembers}  •  Admins : ${totalAdmins}`, tx, 290);

	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
	const filePath = path.join(cacheDir, `welcome_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
	fs.writeFileSync(filePath, canvas.toBuffer("image/png"));
	return filePath;
}

function buildStylishIntroMessage(prefix) {
	return [
		"╭──────────────────────────────╮",
		"  MERCI DE M'AVOIR",
		"  AJOUTÉ AU GROUPE",
		"╰──────────────────────────────╯",
		"┃",
		`┃ • préfixe du bot : 【 ${prefix} 】`,
		`┃ • liste des commandes : tapez ${prefix}help`,
		"┃",
		"┗──────────────────────────────"
	].join("\n");
}

async function sendBotAddedSequence(api, usersData, threadID, prefix) {
	await api.sendMessage(buildStylishIntroMessage(prefix), threadID);

	const creatorName = await getCreatorName(usersData, api);
	const botID = api.getCurrentUserID();
	const botName = BOT_NAME || global.GoatBot?.config?.nickNameBot || "MR ULTIMATUM 🗿";

	let mediaPath = null;
	try {
		mediaPath = await generateDuoAnimated({
			botID,
			creatorID: CREATOR_ID,
			creatorName,
			botName
		});
	} catch (err) {
		console.error("Duo animated error:", err.message);
	}

	if (mediaPath) {
		await api.sendMessage({ attachment: fs.createReadStream(mediaPath) }, threadID);
		setTimeout(() => fs.existsSync(mediaPath) && fs.unlinkSync(mediaPath), 10000);
	}
}

module.exports = {
	config: {
		name: "welcome",
		version: "3.8.0",
		author: "MR ULTIMATUM",
		category: "events"
	},

	langs: {
		fr: {
			welcomeMessage: "MERCI DE M'AVOIR AJOUTÉ AU GROUPE"
		}
	},

	onStart: async ({ threadsData, message, event, api, usersData }) => {
		if (event.logMessageType != "log:subscribe") return;

		return async function () {
			const { threadID } = event;
			const { nickNameBot, threadApproval } = global.GoatBot.config;
			const prefix = global.utils.getPrefix(threadID);
			const addedParticipants = event.logMessageData.addedParticipants;

			if (addedParticipants.some((u) => u.userFbId == api.getCurrentUserID())) {
				if (nickNameBot) api.changeNickname(nickNameBot, threadID, api.getCurrentUserID());

				if (threadApproval?.enable) {
					const autoApproved = threadApproval.autoApprovedThreads?.includes(threadID);
					await threadsData.set(threadID, { approved: Boolean(autoApproved) });

					if (!autoApproved) {
						if (threadApproval.adminNotificationThreads?.length && threadApproval.sendNotifications !== false) {
							setTimeout(async () => {
								try {
									const info = await api.getThreadInfo(threadID).catch(() => ({}));
									const addedBy = event.author ? await usersData.getName(event.author) : "Unknown";
									const msg = `🔔 BOT ADDED TO NEW THREAD 🔔\n\n📋 Name: ${info.threadName || "Unknown"}\n🆔 ID: ${threadID}\n👤 By: ${addedBy}\n👥 Members: ${info.participantIDs?.length || 0}\n⏰ ${new Date().toLocaleString()}\n\n⚠️ Not approved. Use "${prefix}mthread".`;
									for (const notifyID of threadApproval.adminNotificationThreads) {
										await api.sendMessage(msg, notifyID).catch(() => {});
									}
								} catch (_) {}
							}, 4000);
						}

						if (threadApproval.sendThreadMessage !== false) {
							setTimeout(() => {
								api.sendMessage(`⚠️ Ce groupe n'est pas encore approuvé. Tape "${prefix}help" après approbation.`, threadID).catch(() => {});
							}, 8000);
						}
						return null;
					}
				}

				setTimeout(() => sendBotAddedSequence(api, usersData, threadID, prefix).catch(console.error), 1500);
				return null;
			}

			if (!global.temp.welcomeEvent[threadID]) {
				global.temp.welcomeEvent[threadID] = { joinTimeout: null, dataAddedParticipants: [] };
			}
			global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...addedParticipants);
			clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

			global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async () => {
				const threadData = await threadsData.get(threadID);
				if (threadData.settings?.sendWelcomeMessage === false) return;

				const banned = threadData.data?.banned_ban || [];
				const validUsers = (global.temp.welcomeEvent[threadID]?.dataAddedParticipants || [])
					.filter((u) => !banned.some((b) => b.id == u.userFbId));

				delete global.temp.welcomeEvent[threadID];
				if (!validUsers.length) return;

				const membersList = threadData.members || [];
				const totalMembers = membersList.length;
				let totalAdmins = Array.isArray(threadData.adminIDs) ? threadData.adminIDs.length : 0;
				if (!totalAdmins) {
					const info = await api.getThreadInfo(threadID).catch(() => null);
					if (Array.isArray(info?.adminIDs)) totalAdmins = info.adminIDs.length;
				}

				let addedByName = "Unknown";
				if (event.author) {
					addedByName = await usersData.getName(event.author).catch(() => "Unknown");
					if (!addedByName || addedByName === "Unknown") {
						const uInfo = await api.getUserInfo(event.author).catch(() => null);
						addedByName = uInfo?.[event.author]?.name || "Unknown";
					}
				}

				try {
					const today = new Date().toISOString().split("T")[0];
					threadData.data = threadData.data || {};
					threadData.data.dailyJoinStats = threadData.data.dailyJoinStats || {};
					threadData.data.dailyJoinStats[today] = (threadData.data.dailyJoinStats[today] || 0) + validUsers.length;
					await threadsData.set(threadID, { data: threadData.data });
				} catch (_) {}

				const timeString = typeof getTime === "function"
					? getTime("HH:mm")
					: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

				for (let i = 0; i < validUsers.length; i++) {
					const user = validUsers[i];
					const pos = membersList.indexOf(user.userFbId) + 1;
					const imgPath = await generateWelcomeImage({
						userID: user.userFbId,
						displayName: user.fullName,
						threadName: threadData.threadName || "",
						memberNumber: pos > 0 ? pos : totalMembers,
						totalMembers,
						totalAdmins,
						addedByName,
						timeString
					});

					await message.send({
						body: `Bienvenue ${user.fullName} dans ${threadData.threadName || "le groupe"} !`,
						mentions: [{ tag: user.fullName, id: user.userFbId }],
						attachment: fs.createReadStream(imgPath)
					});

					setTimeout(() => fs.existsSync(imgPath) && fs.unlinkSync(imgPath), 10000);
					if (i < validUsers.length - 1) await new Promise((r) => setTimeout(r, 800));
				}
			}, 1500);
		};
	}
};
		
