const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

let GifEncoder = null;
try { GifEncoder = require("gifencoder"); } catch (_) {}

if (!global.temp.welcomeEvent) global.temp.welcomeEvent = {};

const CREATOR_ID = "61593634815551";
const CREATOR_FALLBACK = "Pedri";
const BOT_NAME = "MR ULTIMATUM";

const WELCOME_PALETTES = [
	{ name: "Rose Néon", r: 255, g: 77, b: 166 },
	{ name: "Cyan Électrique", r: 34, g: 211, b: 238 },
	{ name: "Violet Plasma", r: 168, g: 85, b: 247 },
	{ name: "Vert Menthe Néon", r: 52, g: 211, b: 153 },
	{ name: "Or Solaire", r: 251, g: 191, b: 36 },
	{ name: "Corail Lumineux", r: 251, g: 113, b: 133 }
];

const CREATOR_THEMES = [
	{
		name: "Magenta & Or",
		bgStart: "#1b091c", bgMid: "#110a1e", bgEnd: "#070811",
		primary: { r: 255, g: 42, b: 133 }, secondary: { r: 251, g: 191, b: 36 },
		botRing: "#38bdf8"
	},
	{
		name: "Cyan Laser & Violet",
		bgStart: "#071b24", bgMid: "#120c26", bgEnd: "#05070e",
		primary: { r: 0, g: 245, b: 212 }, secondary: { r: 168, g: 85, b: 247 },
		botRing: "#fbbf24"
	}
];

const avatarCache = new Map();

async function getAvatarBuffer(userID, forceFresh = false) {
	const key = String(userID);
	if (!forceFresh && avatarCache.has(key)) return avatarCache.get(key);
	const url = `https://graph.facebook.com/${key}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(url);
	if (!res.ok) throw new Error("Impossible de charger l'avatar");
	const buf = Buffer.from(await res.arrayBuffer());
	avatarCache.set(key, buf);
	setTimeout(() => avatarCache.delete(key), 60000);
	return buf;
}

function cleanCanvasText(str, fallback = "") {
	const raw = String(str ?? "").trim();
	if (!raw) return fallback;
	const cleaned = raw.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FEFF}]/gu, "").replace(/\s+/g, " ").trim();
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

const pickRandomWelcomePalette = () => WELCOME_PALETTES[Math.floor(Math.random() * WELCOME_PALETTES.length)];
const pickRandomCreatorTheme = () => CREATOR_THEMES[Math.floor(Math.random() * CREATOR_THEMES.length)];
const rgbStr = ({ r, g, b }, a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;

function fitSingleLine(ctx, text, maxWidth, startSize, minSize, weight = "") {
	const clean = String(text || "").trim();
	let size = startSize;
	ctx.font = `${weight ? `${weight} ` : ""}${size}px Sans`;
	while (size > minSize && ctx.measureText(clean).width > maxWidth) {
		size -= 2;
		ctx.font = `${weight ? `${weight} ` : ""}${size}px Sans`;
	}
	let out = clean;
	while (out.length > 1 && ctx.measureText(out).width > maxWidth) out = `${out.slice(0, -2)}…`;
	return out;
}

function drawCircleAvatar(ctx, img, cx, cy, radius, borderColor, glowColor, borderWidth = 3) {
	ctx.save();
	ctx.shadowColor = glowColor;
	ctx.shadowBlur = 12;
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
	if (img) ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
	else { ctx.fillStyle = "#1e293b"; ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2); }
	ctx.restore();

	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.strokeStyle = borderColor;
	ctx.lineWidth = borderWidth;
	ctx.stroke();
}

function renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, theme, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);
	const bg = ctx.createRadialGradient(w * 0.5, h * 0.55, 15, w * 0.5, h * 0.5, w * 0.78);
	bg.addColorStop(0, theme.bgStart);
	bg.addColorStop(0.55, theme.bgMid);
	bg.addColorStop(1, theme.bgEnd);
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const leftGlowX = 55 + Math.sin(phase * Math.PI * 2) * 18;
	const rightGlowX = w - 55 - Math.sin(phase * Math.PI * 2) * 18;

	const leftGlow = ctx.createRadialGradient(leftGlowX, h * 0.52, 6, leftGlowX, h * 0.52, 95);
	leftGlow.addColorStop(0, rgbStr(theme.primary, (0.28 * pulse).toFixed(2)));
	leftGlow.addColorStop(1, rgbStr(theme.primary, 0));
	ctx.fillStyle = leftGlow;
	ctx.fillRect(0, 0, w * 0.45, h);

	const rightGlow = ctx.createRadialGradient(rightGlowX, h * 0.52, 6, rightGlowX, h * 0.52, 95);
	rightGlow.addColorStop(0, rgbStr(theme.secondary, (0.28 * pulse).toFixed(2)));
	rightGlow.addColorStop(1, rgbStr(theme.secondary, 0));
	ctx.fillStyle = rightGlow;
	ctx.fillRect(w * 0.55, 0, w * 0.45, h);

	for (let s = 0; s < 4; s++) {
		const yPos = ((s * 62 + phase * h * 1.25) % (h + 30)) - 15;
		const barAlpha = 0.16 + 0.24 * Math.abs(Math.sin(phase * Math.PI * 2 + s));
		ctx.strokeStyle = rgbStr(theme.primary, barAlpha.toFixed(2));
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.moveTo(14, yPos); ctx.lineTo(54, yPos - 10); ctx.stroke();
		ctx.strokeStyle = rgbStr(theme.secondary, barAlpha.toFixed(2));
		ctx.beginPath(); ctx.moveTo(w - 14, yPos); ctx.lineTo(w - 54, yPos - 10); ctx.stroke();
	}

	for (let i = 0; i < 18; i++) {
		const px = ((i * 53 + phase * 85) % (w - 20)) + 10;
		const py = h - (((i * 37 + phase * h * 1.2) % (h - 16)) + 8);
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? rgbStr(theme.primary, alpha.toFixed(2)) : rgbStr(theme.secondary, alpha.toFixed(2));
		ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
	}

	const devCx = w / 2, devCy = 148, devR = 43;

	ctx.save();
	for (let rIdx = 0; rIdx < 6; rIdx++) {
		const rayAngle = (rIdx * Math.PI) / 3 + phase * 0.35;
		const x2 = devCx + Math.cos(rayAngle) * 145;
		const y2 = devCy + Math.sin(rayAngle) * 105;
		const rayGrad = ctx.createLinearGradient(devCx, devCy, x2, y2);
		rayGrad.addColorStop(0, rIdx % 2 === 0 ? rgbStr(theme.secondary, (0.2 * pulse).toFixed(2)) : rgbStr(theme.primary, (0.18 * pulse).toFixed(2)));
		rayGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
		ctx.strokeStyle = rayGrad;
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.moveTo(devCx, devCy); ctx.lineTo(x2, y2); ctx.stroke();
	}
	ctx.restore();

	const waveRadius = devR + 8 + ((phase * 58) % 58);
	const waveAlpha = Math.max(0, 0.32 * (1 - ((phase * 58) % 58) / 58));
	ctx.strokeStyle = rgbStr(theme.secondary, waveAlpha.toFixed(2));
	ctx.lineWidth = 1.5;
	ctx.beginPath(); ctx.arc(devCx, devCy, waveRadius, 0, Math.PI * 2); ctx.stroke();

	for (let r = 1; r <= 2; r++) {
		const ringRadius = devR + r * 14 + pulse * 4;
		ctx.strokeStyle = r === 1 ? rgbStr(theme.secondary, (0.24 * pulse).toFixed(2)) : rgbStr(theme.primary, (0.2 * pulse).toFixed(2));
		ctx.lineWidth = 1.5;
		ctx.beginPath(); ctx.arc(devCx, devCy, ringRadius, 0, Math.PI * 2); ctx.stroke();
	}

	for (let i = 0; i < 12; i++) {
		const angle = phase * Math.PI * 2 + (i * Math.PI) / 6;
		const dist = 66 + (i % 3) * 26;
		const px = devCx + Math.cos(angle) * dist;
		const py = devCy + Math.sin(angle) * (dist * 0.72);
		const alpha = 0.25 + 0.7 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? rgbStr(theme.secondary, alpha.toFixed(2)) : rgbStr(theme.primary, alpha.toFixed(2));
		ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
	}

	const topCx = 40, topCy = 36, topR = 18;
	drawCircleAvatar(ctx, botImg, topCx, topCy, topR, theme.botRing, `rgba(255, 255, 255, ${(0.45 * pulse).toFixed(2)})`, 2);

	ctx.textAlign = "left";
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(botName, "MR ULTIMATUM"), 190, 15, 11, "bold"), topCx + topR + 10, topCy + 5);

	ctx.textAlign = "center";
	ctx.save();
	ctx.shadowColor = rgbStr(theme.secondary, 0.9);
	ctx.shadowBlur = 9 + pulse * 5;
	ctx.fillStyle = rgbStr(theme.secondary, 1);
	ctx.font = "bold 17px Sans";
	ctx.fillText("DEVELOPED BY", w / 2, 78);
	ctx.restore();

	drawCircleAvatar(ctx, devImg, devCx, devCy, devR, rgbStr(theme.secondary, 1), rgbStr(theme.primary, pulse.toFixed(2)), 3);

	ctx.textAlign = "center";
	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 6;
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(creatorName, CREATOR_FALLBACK), w - 60, 19, 13, "bold"), w / 2, devCy + devR + 25);
	ctx.restore();
}
	async function generateCreatorAnimated({ botID, creatorID, creatorName, botName }) {
	const w = 480, h = 225;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
	const theme = pickRandomCreatorTheme();

	let botImg = null, devImg = null;
	try { botImg = await loadImage(await getAvatarBuffer(botID, false)); } catch (_) {}
	try { devImg = await loadImage(await getAvatarBuffer(creatorID, false)); } catch (_) {}

	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	if (!GifEncoder) {
		renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, theme, 0.25);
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
		renderCreatorFrame(ctx, w, h, botImg, devImg, creatorName, botName, theme, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});
	return gifPath;
}

function renderWelcomeFrame(ctx, w, h, img, accent, { displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }, phase) {
	const pulse = 0.6 + 0.3 * Math.sin(phase * Math.PI * 2);
	const grad = ctx.createLinearGradient(0, 0, w, h);
	grad.addColorStop(0, "#080b12");
	grad.addColorStop(0.55, rgbStr(accent, 0.16));
	grad.addColorStop(1, "#06090f");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, w, h);

	const avSize = 112, avX = 32, avY = (h - avSize) / 2;
	const avCx = avX + avSize / 2, avCy = avY + avSize / 2;

	const glow = ctx.createRadialGradient(avCx, avCy, 8, avCx, avCy, 86 + pulse * 10);
	glow.addColorStop(0, rgbStr(accent, (0.34 * pulse).toFixed(2)));
	glow.addColorStop(1, rgbStr(accent, 0));
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 210, h);

	for (let i = 0; i < 12; i++) {
		const px = ((i * 47 + phase * 65) % (w - 24)) + 12;
		const py = h - (((i * 31 + phase * h * 1.15) % (h - 14)) + 7);
		const alpha = 0.22 + 0.58 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${alpha.toFixed(2)})` : rgbStr(accent, alpha.toFixed(2));
		ctx.beginPath(); ctx.arc(px, py, 1.4 + (i % 2), 0, Math.PI * 2); ctx.fill();
	}

	ctx.save();
	ctx.shadowColor = rgbStr(accent, 0.85);
	ctx.shadowBlur = 7 + pulse * 4;
	ctx.strokeStyle = rgbStr(accent, 0.92);
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.restore();

	drawCircleAvatar(ctx, img, avCx, avCy, avSize / 2, "#ffffff", rgbStr(accent, pulse.toFixed(2)), 3);

	const tx = 164, panelW = w - tx - 18, panelH = h - 28;
	ctx.fillStyle = "rgba(6, 10, 18, 0.75)";
	ctx.fillRect(tx - 6, 14, panelW + 6, panelH);

	const maxW = w - tx - 22;
	ctx.textAlign = "right";
	ctx.fillStyle = "#e2e8f0";
	ctx.font = "bold 12px Sans";
	ctx.fillText(cleanCanvasText(timeString, "00:00"), w - 22, 34);

	ctx.textAlign = "left";
	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
	ctx.shadowBlur = 4;
	ctx.fillStyle = rgbStr(accent, 1);
	ctx.font = "bold 20px Sans";
	ctx.fillText("BIENVENUE", tx, 38);
	ctx.restore();

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;
	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitSingleLine(ctx, cleanCanvasText(displayName, "Nouveau membre"), maxW, 21, 14, "bold"), tx, 68);

	ctx.fillStyle = "#f8fafc";
	ctx.fillText(fitSingleLine(ctx, `Groupe : ${cleanCanvasText(threadName, "Groupe")}`, maxW, 13, 11), tx, 98);

	ctx.fillStyle = rgbStr(accent, 1);
	ctx.fillText(fitSingleLine(ctx, `Ajouté par : ${cleanCanvasText(addedByName, "Inconnu")}`, maxW, 13, 11), tx, 125);

	ctx.fillStyle = "#e2e8f0";
	ctx.font = "12px Sans";
	ctx.fillText(fitSingleLine(ctx, `Membre #${memberNumber} • Total : ${totalMembers} • Admins : ${totalAdmins}`, maxW, 12, 10), tx, 154);
	ctx.restore();
}

async function generateWelcomeImage({ userID, displayName, threadName, memberNumber, totalMembers, totalAdmins, addedByName, timeString }) {
	const w = 480, h = 190;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	let img = null;
	try { img = await loadImage(await getAvatarBuffer(userID, true)); } catch (_) {}

	const accent = pickRandomWelcomePalette();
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
		"★════════════════★",
		"  BOT OPÉRATIONNEL",
		"★════════════════★",
		"",
		`  - Préfixe : 【 ${prefix} 】`,
		`  - Aide : tapez ${prefix}help`,
		"★════════════════★"
	].join("\n");
}

async function sendBotAddedSequence(api, usersData, threadID, prefix) {
	await api.sendMessage(buildStylishIntroMessage(prefix), threadID);
	const creatorName = await getCreatorName(usersData, api);
	const botID = api.getCurrentUserID();
	const botName = BOT_NAME || global.GoatBot?.config?.nickNameBot || "MR ULTIMATUM";

	let mediaPath = null;
	try {
		mediaPath = await generateCreatorAnimated({ botID, creatorID: CREATOR_ID, creatorName, botName });
	} catch (err) {
		console.error("Creator card error:", err.message);
	}

	if (mediaPath) {
		await api.sendMessage({ attachment: fs.createReadStream(mediaPath) }, threadID);
		setTimeout(() => fs.existsSync(mediaPath) && fs.unlinkSync(mediaPath), 6000);
	}
}

module.exports = {
	config: { name: "welcome", version: "4.3.0", author: "MR ULTIMATUM", category: "events" },
	langs: { fr: { welcomeMessage: "Bot opérationnel." } },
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
						userID: user.userFbId, displayName: user.fullName,
						threadName: threadData.threadName || "",
						memberNumber: pos > 0 ? pos : totalMembers,
						totalMembers, totalAdmins, addedByName, timeString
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
