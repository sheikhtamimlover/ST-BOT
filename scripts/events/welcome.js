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

// Extrait une couleur vive dominante depuis l'avatar (ex: rose, rouge, bleu, vert...)
function extractDominantColor(img, fallback = { r: 78, g: 205, b: 196 }) {
	if (!img) return fallback;
	try {
		const size = 36;
		const c = createCanvas(size, size);
		const cx = c.getContext("2d");
		cx.drawImage(img, 0, 0, size, size);
		const data = cx.getImageData(0, 0, size, size).data;

		let vividSumR = 0, vividSumG = 0, vividSumB = 0, vividWeight = 0;
		let softSumR = 0, softSumG = 0, softSumB = 0, softCount = 0;

		for (let i = 0; i < data.length; i += 4) {
			const a = data[i + 3];
			if (a < 120) continue;

			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];

			softSumR += r;
			softSumG += g;
			softSumB += b;
			softCount++;

			const max = Math.max(r, g, b);
			const min = Math.min(r, g, b);
			const sat = max === 0 ? 0 : (max - min) / max;

			if (sat > 0.28 && max > 55) {
				const weight = sat * (max / 255);
				vividSumR += r * weight;
				vividSumG += g * weight;
				vividSumB += b * weight;
				vividWeight += weight;
			}
		}

		if (vividWeight > 0) {
			const r = Math.min(255, Math.max(80, Math.round(vividSumR / vividWeight)));
			const g = Math.min(255, Math.max(80, Math.round(vividSumG / vividWeight)));
			const b = Math.min(255, Math.max(80, Math.round(vividSumB / vividWeight)));
			return { r, g, b };
		}

		if (softCount > 0) {
			return {
				r: Math.min(255, Math.max(80, Math.round(softSumR / softCount))),
				g: Math.min(255, Math.max(80, Math.round(softSumG / softCount))),
				b: Math.min(255, Math.max(80, Math.round(softSumB / softCount)))
			};
		}
	} catch (_) {}
	return fallback;
}

function rgbStr({ r, g, b }, alpha = 1) {
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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

function drawCircleAvatar(ctx, img, cx, cy, radius, borderColor, glowColor, borderWidth = 3) {
	ctx.save();
	ctx.shadowColor = glowColor;
	ctx.shadowBlur = 14;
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

// Nouveau fond émeraude / cuivre / ambre avec anneaux lumineux (distinct du style du pote)
function renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	const bg = ctx.createRadialGradient(w * 0.5, h * 0.55, 15, w * 0.5, h * 0.5, w * 0.75);
	bg.addColorStop(0, "#102826");
	bg.addColorStop(0.55, "#091518");
	bg.addColorStop(1, "#05090d");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const devCx = w / 2, devCy = 148, devR = 43;

	// Anneaux lumineux concentriques autour de l'avatar développeur
	for (let r = 1; r <= 2; r++) {
		const ringRadius = devR + r * 14 + pulse * 4;
		ctx.strokeStyle = r === 1
			? `rgba(245, 158, 11, ${(0.22 * pulse).toFixed(2)})`
			: `rgba(16, 185, 129, ${(0.18 * pulse).toFixed(2)})`;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.arc(devCx, devCy, ringRadius, 0, Math.PI * 2);
		ctx.stroke();
	}

	// Points brillants en orbite
	for (let i = 0; i < 12; i++) {
		const angle = phase * Math.PI * 2 + (i * Math.PI) / 6;
		const dist = 66 + (i % 3) * 26;
		const px = devCx + Math.cos(angle) * dist;
		const py = devCy + Math.sin(angle) * (dist * 0.72);
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(251, 191, 36, ${alpha.toFixed(2)})` : `rgba(52, 211, 153, ${alpha.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, 1.6, 0, Math.PI * 2);
		ctx.fill();
	}

	// En-tête en haut à gauche : avatar + nom du bot
	const topCx = 40, topCy = 36, topR = 18;
	drawCircleAvatar(ctx, botImg, topCx, topCy, topR, "#34d399", `rgba(52, 211, 153, ${pulse.toFixed(2)})`, 2);

	ctx.textAlign = "left";
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(botName, "MR ULTIMATUM"), 190, 15, 11, "bold"), topCx + topR + 10, topCy + 5);

	// Titre DEVELOPED BY centré
	ctx.textAlign = "center";
	ctx.save();
	ctx.shadowColor = "#f59e0b";
	ctx.shadowBlur = 10 + pulse * 6;
	ctx.fillStyle = "#fbbf24";
	ctx.font = "bold 17px Sans";
	ctx.fillText("DEVELOPED BY", w / 2, 78);
	ctx.restore();

	drawCircleAvatar(ctx, devImg, devCx, devCy, devR, "#fbbf24", `rgba(251, 191, 36, ${pulse.toFixed(2)})`, 3);

	// Nom du créateur centré sans coupure
	ctx.textAlign = "center";
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(creatorName, CREATOR_FALLBACK), w - 60, 19, 13, "bold"), w / 2, devCy + devR + 25);
}

async function generateCreatorAnimated({ botID, creatorID, creatorName, botName }) {
	const w = 480, h = 225;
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
	encoder.setDelay(110);
	encoder.setQuality(20);

	const frames = 5;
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

// Bannière lumineuse dont la couleur suit la photo de profil du membre ajouté
function renderWelcomeFrame(ctx, w, h, img, accent, { displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	const grad = ctx.createLinearGradient(0, 0, w, h);
	grad.addColorStop(0, "#090c14");
	grad.addColorStop(0.55, rgbStr(accent, 0.16));
	grad.addColorStop(1, "#070a10");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, w, h);

	const avSize = 112, avX = 34, avY = (h - avSize) / 2;
	const avCx = avX + avSize / 2, avCy = avY + avSize / 2;

	// Halo lumineux dynamique de la couleur du profil
	const glow = ctx.createRadialGradient(avCx, avCy, 8, avCx, avCy, 95 + pulse * 14);
	glow.addColorStop(0, rgbStr(accent, (0.38 * pulse).toFixed(2)));
	glow.addColorStop(1, rgbStr(accent, 0));
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 230, h);

	// Particules lumineuses assorties à l'avatar
	for (let i = 0; i < 12; i++) {
		const px = ((i * 43 + phase * 60) % (w - 20)) + 10;
		const py = h - (((i * 29 + phase * h * 1.1) % (h - 14)) + 7);
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${alpha.toFixed(2)})` : rgbStr(accent, alpha.toFixed(2));
		ctx.beginPath();
		ctx.arc(px, py, 1.5 + (i % 2), 0, Math.PI * 2);
		ctx.fill();
	}

	// Bordure lumineuse dynamique
	ctx.save();
	ctx.shadowColor = rgbStr(accent, 0.9);
	ctx.shadowBlur = 8 + pulse * 6;
	ctx.strokeStyle = rgbStr(accent, 0.95);
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.restore();

	drawCircleAvatar(ctx, img, avCx, avCy, avSize / 2, "#ffffff", rgbStr(accent, pulse.toFixed(2)), 3);

	ctx.textAlign = "right";
	ctx.fillStyle = "#e2e8f0";
	ctx.font = "bold 12px Sans";
	ctx.fillText(cleanCanvasText(timeString, "00:00"), w - 20, 34);

	const tx = 166, maxW = w - tx - 20;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = rgbStr(accent, 0.85);
	ctx.shadowBlur = 7 + pulse * 5;
	ctx.fillStyle = rgbStr(accent, 1);
	ctx.font = "bold 20px Sans";
	ctx.fillText("BIENVENUE", tx, 38);
	ctx.restore();

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(displayName, "Nouveau membre"), maxW, 21, 14, "bold"), tx, 68);

	ctx.fillStyle = "#f1f5f9";
	ctx.fillText(fitSingleLine(ctx, `Groupe : ${cleanCanvasText(threadName, "Groupe")}`, maxW, 13, 11), tx, 98);

	ctx.fillStyle = rgbStr(accent, 0.95);
	ctx.fillText(fitSingleLine(ctx, `Ajouté par : ${cleanCanvasText(addedByName, "Inconnu")}`, maxW, 13, 11), tx, 125);

	ctx.fillStyle = "#cbd5e1";
	ctx.font = "12px Sans";
	ctx.fillText(fitSingleLine(ctx, `Membre #${memberNumber} • Total : ${totalMembers} • Admins : ${totalAdmins}`, maxW, 12, 10), tx, 154);
}

async function generateWelcomeImage({ userID, displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }) {
	const w = 480, h = 190;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(userID));
	} catch (_) {}

	const accent = extractDominantColor(img);
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");
	const payload = { displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString };

	if (!GifEncoder) {
		renderWelcomeFrame(ctx, w, h, img, accent, payload, 0.25);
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
	encoder.setDelay(110);
	encoder.setQuality(20);

	const frames = 5;
	for (let f = 0; f < frames; f++) {
		renderWelcomeFrame(ctx, w, h, img, accent, payload, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

function buildStylishIntroMessage(prefix) {
	return [
		"★═══════════════════★",
		"  BOT OPÉRATIONNEL",
		"★═══════════════════★",
		"",
		`  - Préfixe : 【 ${prefix} 】`,
		`  - Aide : tapez ${prefix}help`,
		"★═══════════════════★"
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
		setTimeout(() => fs.existsSync(mediaPath) && fs.unlinkSync(mediaPath), 6000);
	}
}

module.exports = {
	config: {
		name: "welcome",
		version: "4.1.0",
		author: "MR ULTIMATUM",
		category: "events"
	},

	langs: {
		fr: {
			welcomeMessage: "Bot opérationnel."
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
							}, 1500);
						}

						if (threadApproval.sendThreadMessage !== false) {
							setTimeout(() => {
								api.sendMessage(`⚠️ Ce groupe n'est pas encore approuvé. Tapez "${prefix}help" après approbation.`, threadID).catch(() => {});
							}, 2500);
						}
						return null;
					}
				}

				setTimeout(() => sendBotAddedSequence(api, usersData, threadID, prefix).catch(console.error), 250);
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

					setTimeout(() => fs.existsSync(imgPath) && fs.unlinkSync(imgPath), 6000);
					if (i < validUsers.length - 1) await new Promise((r) => setTimeout(r, 200));
				}
			}, 350);
		};
	}
};
		
