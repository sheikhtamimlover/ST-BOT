const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTime } = global.utils;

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
				// Un seul mot plus large que maxWidth : coupe caractère par caractère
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
				// Dernière ligne autorisée : regroupe le reste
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

async function generateLeaveImage({ userID, userName, threadName, statusText, timeText }) {
	const width = 900;
	const height = 420;
	const canvas = createCanvas(width, height);
	const ctx = canvas.getContext("2d");

	// Fond dégradé sombre
	const bgGradient = ctx.createLinearGradient(0, 0, width, height);
	bgGradient.addColorStop(0, "#141e30");
	bgGradient.addColorStop(1, "#243b55");
	ctx.fillStyle = bgGradient;
	ctx.fillRect(0, 0, width, height);

	// Bordure décorative
	ctx.strokeStyle = "#ff6b6b";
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
		ctx.fillStyle = "#3a4f66";
		ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
	}
	ctx.restore();

	// Anneau autour de l'avatar
	ctx.beginPath();
	ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 4;
	ctx.stroke();

	// Zone texte à droite
	const textX = 295;
	const maxTextWidth = width - textX - 36; // 569 px
	ctx.textAlign = "left";

	// Titre fixe
	ctx.fillStyle = "#ff6b6b";
	ctx.font = "bold 34px Sans";
	ctx.fillText("MEMBRE PARTI", textX, 82);

	// Nom de la personne (réduit de 40px -> 20px, puis passe sur 2 lignes max)
	ctx.fillStyle = "#ffffff";
	let nextY = drawSmartText(ctx, userName || "Membre", textX, 134, maxTextWidth, {
		startSize: 40,
		minSize: 20,
		weight: "bold",
		lineHeightRatio: 1.18,
		maxLines: 2
	});

	// Nom du groupe (réduit de 25px -> 16px, puis passe sur 2 lignes max)
	ctx.fillStyle = "#d0d8e0";
	nextY = drawSmartText(ctx, `Groupe : ${threadName || "Groupe"}`, textX, nextY + 12, maxTextWidth, {
		startSize: 25,
		minSize: 16,
		lineHeightRatio: 1.2,
		maxLines: 2
	});

	// Statut (réduit de 23px -> 15px, puis passe sur 2 lignes max)
	ctx.fillStyle = "#ffd166";
	nextY = drawSmartText(ctx, `Statut : ${statusText}`, textX, nextY + 10, maxTextWidth, {
		startSize: 23,
		minSize: 15,
		lineHeightRatio: 1.2,
		maxLines: 2
	});

	// Heure
	ctx.fillStyle = "#a0aec0";
	ctx.font = "21px Sans";
	ctx.fillText(`Heure : ${timeText}`, textX, Math.min(nextY + 14, height - 34));

	// Sauvegarde temporaire
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
	const filePath = path.join(cacheDir, `leave_${Date.now()}_${Math.random().toString(36).slice(2)}.png`);
	const buffer = canvas.toBuffer("image/png");
	fs.writeFileSync(filePath, buffer);
	return filePath;
}

module.exports = {
	config: {
		name: "leave",
		version: "2.6.0",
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
				}, 10000);

				return sent;
			};
	}
};
			
