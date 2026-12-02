const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

let GifEncoder = null;
try {
	GifEncoder = require("gifencoder");
} catch (_) {}

if (!global.temp.welcomeEvent) global.temp.welcomeEvent = {};

const CREATOR_ID = "61593634815551";
const CREATOR_FALLBACK = "Pedri";
const BOT_NAME = "MR ULTIMATUM";

// Cache mémoire court pour éviter de retélécharger la même photo à chaque frame
const avatarCache = new Map();

async function getAvatarBuffer(userID) {
	const key = String(userID);
	if (avatarCache.has(key)) return avatarCache.get(key);

	const avatarUrl = `https://graph.facebook.com/${key}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(avatarUrl);
	if (!res.ok) throw new Error("Impossible de charger l'avatar");
	const arrayBuffer = await res.arrayBuffer();
	const buf = Buffer.from(arrayBuffer);

	avatarCache.set(key, buf);
	setTimeout(() => avatarCache.delete(key), 60000);
	return buf;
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
	ctx.shadowBlur = 18;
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

function renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	// Fond sombre cyber-néon avec rayons lumineux
	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#070b14");
	bg.addColorStop(0.55, "#12132b");
	bg.addColorStop(1, "#091826");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const aura = ctx.createRadialGradient(w * 0.5, h * 0.56, 20, w * 0.5, h * 0.56, 170 + pulse * 25);
	aura.addColorStop(0, `rgba(168, 85, 247, ${(0.25 * pulse).toFixed(2)})`);
	aura.addColorStop(0.5, `rgba(250, 204, 21, ${(0.12 * pulse).toFixed(2)})`);
	aura.addColorStop(1, "rgba(0, 0, 0, 0)");
	ctx.fillStyle = aura;
	ctx.fillRect(0, 0, w, h);

	// Faisceaux lumineux diagonaux
	ctx.save();
	for (let i = 0; i < 3; i++) {
		const offset = ((phase * 140 + i * 190) % (w + 200)) - 100;
		const rayGrad = ctx.createLinearGradient(offset, 0, offset + 120, h);
		rayGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
		rayGrad.addColorStop(0.5, i === 1 ? "rgba(250, 204, 21, 0.08)" : "rgba(168, 85, 247, 0.08)");
		rayGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
		ctx.fillStyle = rayGrad;
		ctx.beginPath();
		ctx.moveTo(offset, 0);
		ctx.lineTo(offset + 70, 0);
		ctx.lineTo(offset - 30, h);
		ctx.lineTo(offset - 100, h);
		ctx.closePath();
		ctx.fill();
	}
	ctx.restore();

	// Étincelles lumineuses
	for (let i = 0; i < 16; i++) {
		const px = ((i * 59 + phase * 65) % (w - 30)) + 15;
		const py = h - (((i * 41 + phase * h * 1.15) % (h - 20)) + 10);
		const pr = 1.4 + (i % 2) * 1.2;
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(56, 189, 248, ${alpha.toFixed(2)})` : `rgba(250, 204, 21, ${alpha.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, pr, 0, Math.PI * 2);
		ctx.fill();
	}

	// Badge bot en haut à gauche
	const topCx = 54, topCy = 48, topR = 24;
	drawCircleAvatar(ctx, botImg, topCx, topCy, topR, "#38bdf8", `rgba(56, 189, 248, ${pulse.toFixed(2)})`, 3);

	ctx.textAlign = "left";
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(botName, "MR ULTIMATUM"), 250, 20, 14, "bold"), topCx + topR + 12, topCy + 7);

	// Titre DEVELOPED BY + ligne décorative
	ctx.textAlign = "center";
	ctx.save();
	ctx.shadowColor = "#facc15";
	ctx.shadowBlur = 12 + pulse * 8;
	ctx.fillStyle = "#facc15";
	ctx.font = "bold 23px Sans";
	ctx.fillText("DEVELOPED BY", w / 2, 108);
	ctx.restore();

	ctx.strokeStyle = `rgba(250, 204, 21, ${(0.45 + 0.4 * pulse).toFixed(2)})`;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(w / 2 - 85, 122);
	ctx.lineTo(w / 2 + 85, 122);
	ctx.stroke();

	// Avatar créateur centré
	const devCx = w / 2, devCy = 198, devR = 58;
	drawCircleAvatar(ctx, devImg, devCx, devCy, devR, "#facc15", `rgba(250, 204, 21, ${pulse.toFixed(2)})`, 4);

	// Nom créateur bien centré sans coupure
	ctx.textAlign = "center";
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(creatorName, CREATOR_FALLBACK), w - 80, 25, 16, "bold"), w / 2, devCy + devR + 34);
}

async function generateCreatorAnimated({ botID, creatorID, creatorName, botName }) {
	const w = 640, h = 300;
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
		renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, 0.25);
		const pngPath = path.join(cacheDir, `creator_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
		fs.writeFileSync(pngPath, canvas.toBuffer("image/png"));
		return pngPath;
	}

	const gifPath = path.join(cacheDir, `creator_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
	const encoder = new GifEncoder(w, h);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(95);
	encoder.setQuality(15);

	const frames = 8;
	for (let f = 0; f < frames; f++) {
		renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

function renderWelcomeFrame(ctx, w, h, img, { displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	const grad = ctx.createLinearGradient(0, 0, w, h);
	grad.addColorStop(0, "#08141c");
	grad.addColorStop(0.55, "#112c38");
	grad.addColorStop(1, "#0b222c");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, w, h);

	// Halo lumineux derrière l'avatar
	const avSize = 156, avX = 48, avY = (h - avSize) / 2;
	const avCx = avX + avSize / 2, avCy = avY + avSize / 2;

	const glow = ctx.createRadialGradient(avCx, avCy, 10, avCx, avCy, 125 + pulse * 18);
	glow.addColorStop(0, `rgba(78, 205, 196, ${(0.35 * pulse).toFixed(2)})`);
	glow.addColorStop(1, "rgba(78, 205, 196, 0)");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 320, h);

	// Particules lumineuses
	for (let i = 0; i < 16; i++) {
		const px = ((i * 53 + phase * 75) % (w - 24)) + 12;
		const py = h - (((i * 37 + phase * h * 1.2) % (h - 16)) + 8);
		const pr = 1.3 + (i % 2) * 1.2;
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(78, 205, 196, ${alpha.toFixed(2)})` : `rgba(255, 230, 109, ${alpha.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, pr, 0, Math.PI * 2);
		ctx.fill();
	}

	// Bordure lumineuse animée
	ctx.save();
	ctx.shadowColor = "#4ecdc4";
	ctx.shadowBlur = 10 + pulse * 8;
	ctx.strokeStyle = "#4ecdc4";
	ctx.lineWidth = 4;
	ctx.strokeRect(14, 14, w - 28, h - 28);
	ctx.restore();

	drawCircleAvatar(ctx, img, avCx, avCy, avSize / 2, "#ffffff", `rgba(78, 205, 196, ${pulse.toFixed(2)})`, 4);

	// Balayage lumineux traversant la carte
	const sweepX = -140 + phase * (w + 280);
	const sweepGrad = ctx.createLinearGradient(sweepX - 65, 0, sweepX + 65, 0);
	sweepGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
	sweepGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
	sweepGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
	ctx.fillStyle = sweepGrad;
	ctx.fillRect(0, 0, w, h);

	ctx.textAlign = "right";
	ctx.fillStyle = "#a8dadc";
	ctx.font = "bold 16px Sans";
	ctx.fillText(cleanCanvasText(timeString, "00:00"), w - 28, 48);

	const tx = 232, maxW = w - tx - 28;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "#4ecdc4";
	ctx.shadowBlur = 8 + pulse * 6;
	ctx.fillStyle = "#4ecdc4";
	ctx.font = "bold 26px Sans";
	ctx.fillText("BIENVENUE", tx, 52);
	ctx.restore();

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(displayName, "Nouveau membre"), maxW, 28, 18, "bold"), tx, 94);

	ctx.fillStyle = "#e0f7fa";
	ctx.fillText(fitSingleLine(ctx, `Groupe : ${cleanCanvasText(threadName, "Groupe")}`, maxW, 18, 14), tx, 136);

	ctx.fillStyle = "#ffe66d";
	ctx.fillText(fitSingleLine(ctx, `Ajouté par : ${cleanCanvasText(addedByName, "Inconnu")}`, maxW, 17, 13), tx, 174);

	ctx.fillStyle = "#b2ebf2";
	ctx.font = "15px Sans";
	ctx.fillText(fitSingleLine(ctx, `Membre #${memberNumber} • Total : ${totalMembers} • Admins : ${totalAdmins}`, maxW, 15, 12), tx, 214);
}

async function generateWelcomeImage({ userID, displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }) {
	const w = 680, h = 260;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(userID));
	} catch (_) {}

	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");
	const payload = { displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString };

	if (!GifEncoder) {
		renderWelcomeFrame(ctx, w, h, img, payload, 0.25);
		const pngPath = path.join(cacheDir, `welcome_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
		fs.writeFileSync(pngPath, canvas.toBuffer("image/png"));
		return pngPath;
	}

	const gifPath = path.join(cacheDir, `welcome_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
	const encoder = new GifEncoder(w, h);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(95);
	encoder.setQuality(15);

	const frames = 8;
	for (let f = 0; f < frames; f++) {
		renderWelcomeFrame(ctx, w, h, img, payload, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

// Message propre, sans faute et calibré pour Messenger
function buildStylishIntroMessage(prefix) {
	return [
		"╭────────────────────╮",
		"  MERCI DE M'AVOIR",
		"  AJOUTÉ AU GROUPE",
		"╰────────────────────╯",
		"┃",
		`┃ • Préfixe du bot : 【 ${prefix} 】`,
		`┃ • Liste des commandes : tapez ${prefix}help`,
		"┗────────────────────"
	].join("\n");
}

async function sendBotAddedSequence(api, usersData, threadID, prefix) {
	await api.sendMessage(buildStylishIntroMessage(prefix), threadID);

	const creatorName = await getCreatorName(usersData, api);
	const botID = api.getCurrentUserID();
	const botName = BOT_NAME || global.GoatBot?.config?.nickNameBot || "MR ULTIMATUM";

	let mediaPath = null;
	try {
		mediaPath = await generateCreatorAnimated({
			botID,
			creatorID: CREATOR_ID,
			creatorName,
			botName
		});
	} catch (err) {
		console.error("Creator card error:", err.message);
	}

	if (mediaPath) {
		await api.sendMessage({ attachment: fs.createReadStream(mediaPath) }, threadID);
		setTimeout(() => fs.existsSync(mediaPath) && fs.unlinkSync(mediaPath), 8000);
	}
}

module.exports = {
	config: {
		name: "welcome",
		version: "4.0.0",
		author: "MR ULTIMATUM",
		category: "events"
	},

	langs: {
		fr: {
			welcomeMessage: "Merci de m'avoir ajouté au groupe."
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
							}, 2500);
						}

						if (threadApproval.sendThreadMessage !== false) {
							setTimeout(() => {
								api.sendMessage(`⚠️ Ce groupe n'est pas encore approuvé. Tapez "${prefix}help" après approbation.`, threadID).catch(() => {});
							}, 4000);
						}
						return null;
					}
				}

				setTimeout(() => sendBotAddedSequence(api, usersData, threadID, prefix).catch(console.error), 500);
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

					setTimeout(() => fs.existsSync(imgPath) && fs.unlinkSync(imgPath), 8000);
					if (i < validUsers.length - 1) await new Promise((r) => setTimeout(r, 400));
				}
			}, 700);
		};
	}
};
		
