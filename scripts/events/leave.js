const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

let GifEncoder = null;
try {
	GifEncoder = require("gifencoder");
} catch (_) {}

const LEAVE_PALETTES = [
	{ name: "Corail & Braise", accent: { r: 255, g: 107, b: 107 }, secondary: { r: 255, g: 209, b: 102 }, bgA: "#160a10", bgB: "#090d16" },
	{ name: "Ambre & Cuivre", accent: { r: 251, g: 146, b: 60 }, secondary: { r: 250, g: 204, b: 21 }, bgA: "#180f08", bgB: "#090c12" },
	{ name: "Violet & Rose", accent: { r: 192, g: 132, b: 252 }, secondary: { r: 244, g: 114, b: 182 }, bgA: "#14091e", bgB: "#070b14" },
	{ name: "Bleu Nuit & Cyan", accent: { r: 56, g: 189, b: 248 }, secondary: { r: 251, g: 191, b: 36 }, bgA: "#081422", bgB: "#060911" }
];

const avatarCache = new Map();

async function resolveUserName(usersData, api, userID) {
	if (!userID) return "Unknown User";
	let name = await usersData.getName(userID);
	if (!name || name === `User ${userID}` || /^User \d+$/.test(name)) {
		try {
			const info = await api.getUserInfo(userID);
			const userInfo = info && (info[userID] || info[String(userID)]);
			if (userInfo && userInfo.name) {
				name = userInfo.name;
			}
		} catch (e) {
			// Garde le nom par défaut si l'API échoue
		}
	}
	return name || `User ${userID}`;
}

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

function pickRandomPalette() {
	return LEAVE_PALETTES[Math.floor(Math.random() * LEAVE_PALETTES.length)];
}

function rgba({ r, g, b }, alpha = 1) {
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawSmartText(ctx, text, x, y, maxWidth, {
	startSize,
	minSize,
	weight = "",
	lineHeightRatio = 1.18,
	maxLines = 2
}) {
	const cleanText = String(text || "").trim();
	const prefix = weight ? `${weight} ` : "";
	let fontSize = startSize;
	ctx.font = `${prefix}${fontSize}px Sans`;

	while (fontSize > minSize && ctx.measureText(cleanText).width > maxWidth) {
		fontSize -= 2;
		ctx.font = `${prefix}${fontSize}px Sans`;
	}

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

function renderLeaveFrame(ctx, width, height, avatarImg, palette, { userName, threadName, statusText, timeText }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);

	// Fond dégradé sombre
	const bgGradient = ctx.createLinearGradient(0, 0, width, height);
	bgGradient.addColorStop(0, palette.bgA);
	bgGradient.addColorStop(0.55, rgba(palette.accent, 0.14));
	bgGradient.addColorStop(1, palette.bgB);
	ctx.fillStyle = bgGradient;
	ctx.fillRect(0, 0, width, height);

	// Halos latéraux animés (gauche et droite)
	const leftX = 34 + Math.sin(phase * Math.PI * 2) * 12;
	const rightX = width - 34 - Math.sin(phase * Math.PI * 2) * 12;

	const leftGlow = ctx.createRadialGradient(leftX, height * 0.5, 4, leftX, height * 0.5, 76);
	leftGlow.addColorStop(0, rgba(palette.accent, (0.28 * pulse).toFixed(2)));
	leftGlow.addColorStop(1, rgba(palette.accent, 0));
	ctx.fillStyle = leftGlow;
	ctx.fillRect(0, 0, width * 0.45, height);

	const rightGlow = ctx.createRadialGradient(rightX, height * 0.5, 4, rightX, height * 0.5, 76);
	rightGlow.addColorStop(0, rgba(palette.secondary, (0.24 * pulse).toFixed(2)));
	rightGlow.addColorStop(1, rgba(palette.secondary, 0));
	ctx.fillStyle = rightGlow;
	ctx.fillRect(width * 0.55, 0, width * 0.45, height);

	// Traits dynamiques sur les côtés gauche et droit
	for (let s = 0; s < 4; s++) {
		const yPos = ((s * 54 + phase * height * 1.2) % (height + 24)) - 12;
		const a = 0.16 + 0.24 * Math.abs(Math.sin(phase * Math.PI * 2 + s));

		ctx.strokeStyle = rgba(palette.accent, a.toFixed(2));
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(10, yPos);
		ctx.lineTo(34, yPos - 6);
		ctx.stroke();

		ctx.strokeStyle = rgba(palette.secondary, a.toFixed(2));
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(width - 10, yPos);
		ctx.lineTo(width - 34, yPos - 6);
		ctx.stroke();
	}

	// Particules flottantes sur toute la carte
	for (let i = 0; i < 14; i++) {
		const px = ((i * 41 + phase * 70) % (width - 20)) + 10;
		const py = height - (((i * 29 + phase * height * 1.15) % (height - 14)) + 7);
		const alpha = 0.22 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? rgba(palette.accent, alpha.toFixed(2)) : rgba(palette.secondary, alpha.toFixed(2));
		ctx.beginPath();
		ctx.arc(px, py, 1.4, 0, Math.PI * 2);
		ctx.fill();
	}

	// Bordure lumineuse animée
	ctx.save();
	ctx.shadowColor = rgba(palette.accent, 0.85);
	ctx.shadowBlur = 7 + pulse * 4;
	ctx.strokeStyle = rgba(palette.accent, 0.92);
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, width - 20, height - 20);
	ctx.restore();

	// Avatar circulaire à gauche
	const avatarSize = 112;
	const avatarX = 32;
	const avatarY = (height - avatarSize) / 2;
	const cx = avatarX + avatarSize / 2;
	const cy = avatarY + avatarSize / 2;

	ctx.save();
	ctx.shadowColor = rgba(palette.accent, pulse.toFixed(2));
	ctx.shadowBlur = 12;
	ctx.beginPath();
	ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 3;
	ctx.stroke();
	ctx.restore();

	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
	ctx.closePath();
	ctx.clip();

	if (avatarImg) {
		ctx.drawImage(avatarImg, avatarX, avatarY, avatarSize, avatarSize);
	} else {
		ctx.fillStyle = "#243447";
		ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
	}
	ctx.restore();

	ctx.beginPath();
	ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 3;
	ctx.stroke();

	// Panneau sombre derrière le texte pour une lisibilité nette
	const textX = 164;
	const panelW = width - textX - 18;
	const panelH = height - 28;
	ctx.fillStyle = "rgba(8, 11, 18, 0.78)";
	ctx.fillRect(textX - 6, 14, panelW + 6, panelH);

	const maxTextWidth = width - textX - 22;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;

	// Titre fixe
	ctx.fillStyle = rgba(palette.accent, 1);
	ctx.font = "bold 19px Sans";
	ctx.fillText("MEMBRE PARTI", textX, 38);

	// Nom de la personne
	ctx.fillStyle = "#ffffff";
	let nextY = drawSmartText(ctx, userName || "Membre", textX, 66, maxTextWidth, {
		startSize: 21,
		minSize: 14,
		weight: "bold",
		lineHeightRatio: 1.15,
		maxLines: 2
	});

	// Nom du groupe
	ctx.fillStyle = "#e2e8f0";
	nextY = drawSmartText(ctx, `Groupe : ${threadName || "Groupe"}`, textX, nextY + 6, maxTextWidth, {
		startSize: 13,
		minSize: 11,
		lineHeightRatio: 1.15,
		maxLines: 2
	});

	// Statut
	ctx.fillStyle = rgba(palette.secondary, 1);
	nextY = drawSmartText(ctx, `Statut : ${statusText}`, textX, nextY + 6, maxTextWidth, {
		startSize: 13,
		minSize: 11,
		lineHeightRatio: 1.15,
		maxLines: 2
	});

	// Heure
	ctx.fillStyle = "#cbd5e1";
	ctx.font = "12px Sans";
	ctx.fillText(`Heure : ${timeText}`, textX, Math.min(nextY + 8, height - 22));

	ctx.restore();
}

async function generateLeaveImage({ userID, userName, threadName, statusText, timeText }) {
	const width = 480;
	const height = 195;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	const palette = pickRandomPalette();
	let avatarImg = null;
	try {
		const avatarBuffer = await getAvatarBuffer(userID);
		avatarImg = await loadImage(avatarBuffer);
	} catch (e) {
		// Repli visuel géré dans renderLeaveFrame
	}

	const canvas = createCanvas(width, height);
	const ctx = canvas.getContext("2d");
	const payload = { userName, threadName, statusText, timeText };

	if (!GifEncoder) {
		renderLeaveFrame(ctx, width, height, avatarImg, palette, payload, 0.25);
		const filePath = path.join(cacheDir, `leave_${Date.now()}_${Math.random().toString(36).slice(2)}.png`);
		fs.writeFileSync(filePath, canvas.toBuffer("image/png"));
		return filePath;
	}

	const gifPath = path.join(cacheDir, `leave_${Date.now()}_${Math.random().toString(36).slice(2)}.gif`);
	const encoder = new GifEncoder(width, height);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(110);
	encoder.setQuality(20);

	const frames = 5;
	for (let f = 0; f < frames; f++) {
		renderLeaveFrame(ctx, width, height, avatarImg, palette, payload, f / frames);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

module.exports = {
	config: {
		name: "leave",
		version: "2.7.0",
		author: "NTKhang | enhanced by ST",
		category: "events"
	},

	langs: {
		fr: {
			statusSelf: "A quitté le groupe",
			statusRemoved: "Retiré par {authorName}"
		},
		en: {
			statusSelf: "Left the group",
			statusRemoved: "Removed by {authorName}"
		}
	},

	onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
		if (event.logMessageType == "log:unsubscribe")
			return async function () {
				const { threadID } = event;
				const threadData = await threadsData.get(threadID);

				if (threadData.settings && threadData.settings.sendLeaveMessage === false)
					return;

				const { leftParticipantFbId } = event.logMessageData;
				if (leftParticipantFbId == api.getCurrentUserID())
					return;

				const threadName = threadData.threadName || "";
				const userName = await resolveUserName(usersData, api, leftParticipantFbId);
				const isSelfLeave = leftParticipantFbId == event.author;
				const authorName = isSelfLeave
					? userName
					: await resolveUserName(usersData, api, event.author);

				const statusText = (isSelfLeave ? getLang("statusSelf") : getLang("statusRemoved"))
					.replace(/\{authorName\}/g, authorName);
				const timeText = getTime("HH:mm");

				const imgPath = await generateLeaveImage({
					userID: leftParticipantFbId,
					userName,
					threadName,
					statusText,
					timeText
				});

				const stream = fs.createReadStream(imgPath);
				const sent = await message.send({
					attachment: stream
				});

				setTimeout(() => {
					if (fs.existsSync(imgPath)) {
						fs.unlinkSync(imgPath);
					}
				}, 8000);

				return sent;
			};
	}
};
		
