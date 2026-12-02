const fs = require("fs");
const path = require("path");
const moment = require("moment-timezone");
const { createCanvas, loadImage } = require("canvas");

let GifEncoder = null;
try {
	GifEncoder = require("gifencoder");
} catch (_) {}

const avatarCache = new Map();

async function getAvatarBuffer(userID) {
	const key = String(userID);
	if (avatarCache.has(key)) return avatarCache.get(key);

	const url = `https://graph.facebook.com/${key}/picture?width=256&height=256&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
	if (!res.ok) throw new Error("Impossible de charger l'avatar");
	const buf = Buffer.from(await res.arrayBuffer());

	avatarCache.set(key, buf);
	setTimeout(() => avatarCache.delete(key), 60000);
	return buf;
}

function fitText(ctx, text, maxWidth, startSize, minSize, weight = "") {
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

function drawAvatarCircle(ctx, img, cx, cy, radius, borderColor, glowColor) {
	ctx.save();
	ctx.shadowColor = glowColor;
	ctx.shadowBlur = 12;
	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.strokeStyle = borderColor;
	ctx.lineWidth = 3;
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
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 3;
	ctx.stroke();
}

async function encodeGifFromFrames(w, h, prefix, totalFrames, drawFrameFn) {
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	if (!GifEncoder) {
		drawFrameFn(ctx, 0.25, 0);
		const pngPath = path.join(cacheDir, `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
		await fs.promises.writeFile(pngPath, canvas.toBuffer("image/png"));
		return pngPath;
	}

	const gifPath = path.join(cacheDir, `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
	const encoder = new GifEncoder(w, h);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(75);
	encoder.setQuality(25);

	for (let f = 0; f < totalFrames; f++) {
		drawFrameFn(ctx, f / totalFrames, f);
		encoder.addFrame(ctx);
	}
	encoder.finish();

	await new Promise((resolve, reject) => {
		outStream.on("finish", resolve);
		outStream.on("error", reject);
	});

	return gifPath;
}

// 1. GIF cadeau bleu nuit / bleu électrique / cyan avec effets animés
function renderGiftRewardFrame(ctx, w, h, img, { userName, coinText, expText, streak, chancePercent, isBonus }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);
	const borderCol = isBonus ? "#7dd3fc" : "#38bdf8";
	const accentCol = isBonus ? "#93c5fd" : "#38bdf8";
	const glowRgba = isBonus ? `rgba(125, 211, 252, ${(0.34 * pulse).toFixed(2)})` : `rgba(56, 189, 248, ${(0.30 * pulse).toFixed(2)})`;

	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#040916");
	bg.addColorStop(0.5, isBonus ? "#0b2847" : "#071d3a");
	bg.addColorStop(1, "#040812");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const avSize = 116;
	const avX = 36;
	const avY = (h - avSize) / 2;
	const cx = avX + avSize / 2;
	const cy = avY + avSize / 2;

	// Rayons lumineux tournants autour de l'avatar
	ctx.save();
	for (let i = 0; i < 8; i++) {
		const angle = (i * Math.PI) / 4 + phase * Math.PI * 0.5;
		const x2 = cx + Math.cos(angle) * 145;
		const y2 = cy + Math.sin(angle) * 110;
		const rg = ctx.createLinearGradient(cx, cy, x2, y2);
		rg.addColorStop(0, glowRgba);
		rg.addColorStop(1, "rgba(0, 0, 0, 0)");
		ctx.strokeStyle = rg;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(cx, cy);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	}
	ctx.restore();

	// Particules et étincelles animées sur toute la carte
	for (let i = 0; i < 14; i++) {
		const px = ((i * 43 + phase * 75) % (w - 20)) + 10;
		const py = h - (((i * 29 + phase * h * 1.15) % (h - 14)) + 7);
		const a = 0.25 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(56, 189, 248, ${a.toFixed(2)})` : `rgba(147, 197, 253, ${a.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, 1.5 + (i % 2) * 0.5, 0, Math.PI * 2);
		ctx.fill();
	}

	// Bordure bleue lumineuse pulsée
	ctx.save();
	ctx.shadowColor = borderCol;
	ctx.shadowBlur = 9 + pulse * 4;
	ctx.strokeStyle = borderCol;
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.restore();

	drawAvatarCircle(ctx, img, cx, cy, avSize / 2, borderCol, glowRgba);

	const tx = 172;
	const panelW = w - tx - 18;
	const panelH = h - 28;
	ctx.fillStyle = "rgba(5, 10, 22, 0.80)";
	ctx.fillRect(tx - 6, 14, panelW + 6, panelH);

	const maxW = w - tx - 24;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;

	ctx.fillStyle = borderCol;
	ctx.font = "bold 17px Sans";
	ctx.fillText(isBonus ? "GIFT JACKPOT • PRIME" : "GIFT QUOTIDIEN", tx, 38);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitText(ctx, `+${coinText} $`, maxW, 25, 18, "bold"), tx, 74);

	ctx.fillStyle = "#f1f5f9";
	ctx.fillText(fitText(ctx, `Joueur : ${userName || "Membre"} • +${expText} EXP`, maxW, 13, 11), tx, 106);

	ctx.fillStyle = accentCol;
	ctx.font = "bold 13px Sans";
	ctx.fillText(fitText(ctx, `Série : x${streak} • Prime : ${chancePercent}% • Cycle : 24h`, maxW, 13, 10, "bold"), tx, 136);

	ctx.fillStyle = "#93c5fd";
	ctx.font = "12px Sans";
	ctx.fillText(fitText(ctx, "Récompense ajoutée à ton compte • MR ULTIMATUM", maxW, 12, 10), tx, 162);

	ctx.restore();
}

async function generateGiftRewardGif(payload) {
	const w = 520;
	const h = 190;
	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(payload.userID));
	} catch (_) {}

	return encodeGifFromFrames(w, h, "daily_gift", 3, (ctx, phase) => {
		renderGiftRewardFrame(ctx, w, h, img, payload, phase);
	});
}

// 2. GIF cadeau déjà récupéré avec effets animés
function renderGiftAlreadyFrame(ctx, w, h, img, { userName, nextTimeStr }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);
	const accent = "#fb7185";
	const glow = `rgba(251, 113, 133, ${(0.30 * pulse).toFixed(2)})`;

	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#080a14");
	bg.addColorStop(0.55, "#1d0d1c");
	bg.addColorStop(1, "#060811");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const avSize = 112;
	const avX = 36;
	const avY = (h - avSize) / 2;
	const cx = avX + avSize / 2;
	const cy = avY + avSize / 2;

	for (let i = 0; i < 12; i++) {
		const px = ((i * 41 + phase * 65) % (w - 20)) + 10;
		const py = h - (((i * 29 + phase * h * 1.15) % (h - 14)) + 7);
		const a = 0.22 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(251, 113, 133, ${a.toFixed(2)})` : `rgba(253, 164, 175, ${a.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, 1.5, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.save();
	ctx.shadowColor = accent;
	ctx.shadowBlur = 8 + pulse * 4;
	ctx.strokeStyle = accent;
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.restore();

	drawAvatarCircle(ctx, img, cx, cy, avSize / 2, accent, glow);

	const tx = 168;
	const panelW = w - tx - 18;
	const panelH = h - 28;
	ctx.fillStyle = "rgba(6, 10, 18, 0.80)";
	ctx.fillRect(tx - 6, 14, panelW + 6, panelH);

	const maxW = w - tx - 24;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;

	ctx.fillStyle = accent;
	ctx.font = "bold 17px Sans";
	ctx.fillText("GIFT DÉJÀ RÉCUPÉRÉ", tx, 40);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitText(ctx, `Joueur : ${userName || "Membre"}`, maxW, 17, 13, "bold"), tx, 74);

	ctx.fillStyle = "#fda4af";
	ctx.fillText(fitText(ctx, `Prochain gift : ${nextTimeStr}`, maxW, 14, 11, "bold"), tx, 108);

	ctx.fillStyle = "#cbd5e1";
	ctx.font = "12px Sans";
	ctx.fillText(fitText(ctx, "Cycle automatique : toutes les 24 heures", maxW, 12, 10), tx, 138);

	ctx.fillStyle = "#94a3b8";
	ctx.font = "12px Sans";
	ctx.fillText(fitText(ctx, "Reviens à l'heure indiquée pour ton prochain gift.", maxW, 12, 10), tx, 160);

	ctx.restore();
}

async function generateGiftAlreadyGif(payload) {
	const w = 520;
	const h = 190;
	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(payload.userID));
	} catch (_) {}

	return encodeGifFromFrames(w, h, "daily_already", 3, (ctx, phase) => {
		renderGiftAlreadyFrame(ctx, w, h, img, payload, phase);
	});
}

// 3. GIF réinitialisation du daily avec effets animés et message
function renderGiftResetFrame(ctx, w, h, img, { userName }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);
	const accent = "#22d3ee";
	const glow = `rgba(34, 211, 238, ${(0.30 * pulse).toFixed(2)})`;

	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#050b16");
	bg.addColorStop(0.55, "#092638");
	bg.addColorStop(1, "#050811");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const avSize = 112;
	const avX = 36;
	const avY = (h - avSize) / 2;
	const cx = avX + avSize / 2;
	const cy = avY + avSize / 2;

	for (let i = 0; i < 12; i++) {
		const px = ((i * 43 + phase * 70) % (w - 20)) + 10;
		const py = h - (((i * 29 + phase * h * 1.15) % (h - 14)) + 7);
		const a = 0.22 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(34, 211, 238, ${a.toFixed(2)})` : `rgba(103, 232, 249, ${a.toFixed(2)})`;
		ctx.beginPath();
		ctx.arc(px, py, 1.5, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.save();
	ctx.shadowColor = accent;
	ctx.shadowBlur = 8 + pulse * 4;
	ctx.strokeStyle = accent;
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.restore();

	drawAvatarCircle(ctx, img, cx, cy, avSize / 2, accent, glow);

	const tx = 168;
	const panelW = w - tx - 18;
	const panelH = h - 28;
	ctx.fillStyle = "rgba(5, 10, 22, 0.80)";
	ctx.fillRect(tx - 6, 14, panelW + 6, panelH);

	const maxW = w - tx - 24;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;

	ctx.fillStyle = accent;
	ctx.font = "bold 17px Sans";
	ctx.fillText("GIFT RÉINITIALISÉ", tx, 40);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitText(ctx, `Joueur : ${userName || "Membre"}`, maxW, 17, 13, "bold"), tx, 74);

	ctx.fillStyle = "#e2e8f0";
	ctx.fillText(fitText(ctx, "Compteur daily remis à zéro avec succès !", maxW, 13, 11), tx, 108);

	ctx.fillStyle = "#67e8f9";
	ctx.font = "bold 13px Sans";
	ctx.fillText(fitText(ctx, "Tu peux récupérer ton gift maintenant.", maxW, 13, 11, "bold"), tx, 138);

	ctx.fillStyle = "#93c5fd";
	ctx.font = "12px Sans";
	ctx.fillText(fitText(ctx, "Prochain cycle automatique : toutes les 24h", maxW, 12, 10), tx, 160);

	ctx.restore();
}

async function generateGiftResetGif(payload) {
	const w = 520;
	const h = 190;
	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(payload.userID));
	} catch (_) {}

	return encodeGifFromFrames(w, h, "daily_reset", 3, (ctx, phase) => {
		renderGiftResetFrame(ctx, w, h, img, payload, phase);
	});
}

module.exports = {
	config: {
		name: "daily",
		aliases: ["quotidien", "bonus"],
		version: "3.8",
		author: "Pedro",
		countDown: 2,
		role: 0,
		description: "Récupérer sa récompense quotidienne (24h)",
		category: "game",
		guide: {
			fr: "{pn} : Récupérer ton cadeau\n{pn} info : Voir les récompenses\n{pn} reset : Réinitialiser ton compteur"
		}
	},

	langs: {
		fr: {
			alreadyReceived:
				"╭━━〔 🎁 DAILY GIFT 〕━━╮\n" +
				"┃\n" +
				"┃ ❌ Gift déjà pris !\n" +
				"┃ ⏳ Reviens : %1\n" +
				"┃\n" +
				"╰━━━━━━━━━━━━━━━━━━━━╯",

			received:
				"╭━━〔 🎁 DAILY GIFT 〕━━╮\n" +
				"┃\n" +
				"┃ 💰 Argent : +%1 $\n" +
				"┃ ⭐ EXP : +%2 EXP\n" +
				"┃ 🔥 Série : %3 fois\n" +
				"┃ 🎯 Prime : %4%\n" +
				"┃\n" +
				"┃ ✅ Gift récupéré !\n" +
				"╰━━━━━━━━━━━━━━━━━━━━╯",

			receivedBonus:
				"╭━━〔 🔥 GIFT PRIME 〕━━╮\n" +
				"┃\n" +
				"┃ 🎉 FÉLICITATIONS !\n" +
				"┃\n" +
				"┃ 💰 Argent : +%1 $\n" +
				"┃ ⭐ EXP : +%2 EXP\n" +
				"┃ 🔥 Série : %3 fois\n" +
				"┃ 🎯 Prime : %4%\n" +
				"┃\n" +
				"┃ 👑 Bonus débloqué !\n" +
				"╰━━━━━━━━━━━━━━━━━━━━╯"
		}
	},

	onStart: async function ({
		args,
		message,
		event,
		api,
		usersData,
		getLang
	}) {
		const fallbackLangs = module.exports.langs.fr;

		const formatTemplate = (tpl, params) => {
			let out = String(tpl || "");
			params.forEach((val, idx) => {
				out = out.replace(new RegExp(`%${idx + 1}`, "g"), String(val));
			});
			return out;
		};

		const safeGetLang = (key, ...params) => {
			try {
				if (typeof getLang === "function") {
					const res = getLang(key, ...params);
					if (typeof res === "string" && res.trim() && !res.includes("not found")) {
						return res;
					}
				}
			} catch (_) {}
			return formatTemplate(fallbackLangs[key] || "", params);
		};

		const resolvePlayerName = async (uid, fallbackName) => {
			if (fallbackName && fallbackName !== "Unknown") return fallbackName;
			try {
				const n = await usersData.getName(uid);
				if (n && n !== "Unknown") return n;
			} catch (_) {}
			try {
				if (typeof api?.getUserInfo === "function") {
					const info = await Promise.race([
						api.getUserInfo(uid),
						new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1200))
					]);
					if (info?.[uid]?.name) return info[uid].name;
				}
			} catch (_) {}
			return "Membre";
		};

		try {
			const coinBase = 1000000;
			const maxBonusCoin = 2500000;
			const bonusChance = 0.25;
			const streakBonusStep = 0.05;
			const maxBonusChance = 0.75;
			const expBase = 500;

			// Cycle de 24 heures
			const cooldown = 24 * 60 * 60 * 1000;
			const streakWindow = 48 * 60 * 60 * 1000;

			const moneyFormat = (n) => Number(n).toLocaleString("fr-FR");

			const getEffectiveBonusChance = (streak) => {
				return Math.min(
					bonusChance + Math.max(0, streak - 1) * streakBonusStep,
					maxBonusChance
				);
			};

			const { senderID } = event;
			const subCmd = (args[0] || "").toLowerCase();

			// Reset : texte + GIF animé rapide
			if (["reset", "clear", "restart"].includes(subCmd)) {
				const userData = await usersData.get(senderID);
				const userDataInfo = { ...(userData?.data || {}) };
				delete userDataInfo.lastTimeGetReward;
				userDataInfo.dailyStreak = 0;

				await usersData.set(senderID, {
					data: userDataInfo
				});

				const resetText =
					"╭━━〔 🔄 DAILY RESET 〕━━╮\n" +
					"┃\n" +
					"┃ ✅ Compteur remis à zéro !\n" +
					"┃ 🎁 Gift prêt maintenant.\n" +
					"┃\n" +
					"╰━━━━━━━━━━━━━━━━━━━━╯";

				const playerName = await resolvePlayerName(senderID, userData?.name);
				let gifPath = null;
				try {
					gifPath = await generateGiftResetGif({ userID: senderID, userName: playerName });
				} catch (e) {
					console.error("DAILY RESET GIF ERROR:", e.message);
				}

				if (gifPath) {
					const sent = await message.reply({
						body: resetText,
						attachment: fs.createReadStream(gifPath)
					});
					setTimeout(() => {
						if (fs.existsSync(gifPath)) fs.unlink(gifPath, () => {});
					}, 8000);
					return sent;
				}

				return message.reply(resetText);
			}

			// Info : cadre calibré pour Facebook / Messenger
			if (subCmd === "info") {
				const msg =
					"╭━━〔 🎁 DAILY INFO 〕━━╮\n" +
					"┃\n" +
					"┃ 💰 Min : " + moneyFormat(coinBase) + " $\n" +
					"┃ 💎 Prime : " + moneyFormat(maxBonusCoin) + " $\n" +
					"┃ ⭐ EXP : +" + moneyFormat(expBase) + "\n" +
					"┃ 🎯 Chance : 25% -> 75%\n" +
					"┃ 🔥 Série : +5% / tour\n" +
					"┃ ⏰ Cycle : 24 heures\n" +
					"┃ 🌍 Zone : Kinshasa\n" +
					"┃\n" +
					"╰━━━━━━━━━━━━━━━━━━━━╯";

				return message.reply(msg);
			}

			const userData = await usersData.get(senderID);
			const now = moment.tz("Africa/Kinshasa").valueOf();
			const lastGet = userData?.data?.lastTimeGetReward;

			// Déjà récupéré : texte + GIF animé rapide
			if (typeof lastGet === "number" && now - lastGet < cooldown) {
				const targetTs = lastGet + cooldown;
				const nextTimeStr = moment
					.tz(targetTs, "Africa/Kinshasa")
					.format("DD/MM à HH:mm");
				const alreadyText = safeGetLang("alreadyReceived", nextTimeStr);
				const playerName = await resolvePlayerName(senderID, userData?.name);

				let gifPath = null;
				try {
					gifPath = await generateGiftAlreadyGif({
						userID: senderID,
						userName: playerName,
						nextTimeStr
					});
				} catch (e) {
					console.error("DAILY ALREADY GIF ERROR:", e.message);
				}

				if (gifPath) {
					const sent = await message.reply({
						body: alreadyText,
						attachment: fs.createReadStream(gifPath)
					});
					setTimeout(() => {
						if (fs.existsSync(gifPath)) fs.unlink(gifPath, () => {});
					}, 8000);
					return sent;
				}

				return message.reply(alreadyText);
			}

			// Récupération du gift : texte + GIF bleu animé rapide
			let nextStreak = 1;
			if (typeof lastGet === "number" && now - lastGet <= streakWindow) {
				nextStreak = Number(userData?.data?.dailyStreak || 0) + 1;
			}

			const currentChance = getEffectiveBonusChance(nextStreak);

			let getCoin = coinBase;
			let isBonus = false;

			if (Math.random() < currentChance) {
				isBonus = true;
				const rawCoin = coinBase + Math.random() * (maxBonusCoin - coinBase);
				getCoin = Math.round(rawCoin / 10000) * 10000;
				getCoin = Math.max(coinBase, Math.min(getCoin, maxBonusCoin));
			}

			const getExp = expBase;

			const userDataInfo = { ...(userData?.data || {}) };
			userDataInfo.lastTimeGetReward = now;
			userDataInfo.dailyStreak = nextStreak;

			const currentMoney = Number(userData?.money || 0);
			const currentExp = Number(userData?.exp || 0);

			// Mise à jour base de données et résolution du nom en parallèle
			const dbTasks = [
				usersData.set(senderID, { data: userDataInfo }),
				typeof usersData.addMoney === "function"
					? usersData.addMoney(senderID, getCoin)
					: usersData.set(senderID, { money: currentMoney + getCoin }),
				typeof usersData.addExp === "function"
					? usersData.addExp(senderID, getExp)
					: usersData.set(senderID, { exp: currentExp + getExp })
			];

			const [, , , playerName] = await Promise.all([
				...dbTasks,
				resolvePlayerName(senderID, userData?.name)
			]);

			const chancePercent = Math.round(currentChance * 100);
			const coinText = moneyFormat(getCoin);
			const expText = moneyFormat(getExp);
			const replyText = isBonus
				? safeGetLang("receivedBonus", coinText, expText, nextStreak, chancePercent)
				: safeGetLang("received", coinText, expText, nextStreak, chancePercent);

			let gifPath = null;
			try {
				gifPath = await generateGiftRewardGif({
					userID: senderID,
					userName: playerName,
					coinText,
					expText,
					streak: nextStreak,
					chancePercent,
					isBonus
				});
			} catch (e) {
				console.error("DAILY GIFT GIF ERROR:", e.message);
			}

			if (gifPath) {
				const sent = await message.reply({
					body: replyText,
					attachment: fs.createReadStream(gifPath)
				});
				setTimeout(() => {
					if (fs.existsSync(gifPath)) fs.unlink(gifPath, () => {});
				}, 8000);
				return sent;
			}

			return message.reply(replyText);
		} catch (error) {
			console.error("DAILY ERROR:", error);
			return message.reply(
				"❌ Une erreur est survenue pendant la récupération du DAILY."
			);
		}
	}
};
		 
