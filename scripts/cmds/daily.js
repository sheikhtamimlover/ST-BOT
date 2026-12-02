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

	const url = `https://graph.facebook.com/${key}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
	const res = await fetch(url);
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
	ctx.shadowBlur = 14;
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

function formatRemainingCountdown(ms) {
	const totalSec = Math.max(0, Math.floor(ms / 1000));
	const h = Math.floor(totalSec / 3600);
	const m = Math.floor((totalSec % 3600) / 60);
	const s = totalSec % 60;
	return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

// 1. Carte PNG stylée (non-GIF) pour la récupération du daily
async function generateRewardPngCard({ userID, userName, coinText, expText, streak, chancePercent, isBonus }) {
	const w = 640;
	const h = 250;
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	const accent = isBonus ? "#fbbf24" : "#34d399";
	const secondary = isBonus ? "#f97316" : "#22d3ee";
	const glow = isBonus ? "rgba(251, 191, 36, 0.28)" : "rgba(52, 211, 153, 0.25)";

	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#050811");
	bg.addColorStop(0.5, isBonus ? "#1e1207" : "#071f24");
	bg.addColorStop(1, "#050811");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	// Rayons lumineux subtils derrière l'avatar
	const avSize = 132;
	const avX = 44;
	const avY = (h - avSize) / 2;
	const cx = avX + avSize / 2;
	const cy = avY + avSize / 2;

	ctx.save();
	for (let i = 0; i < 8; i++) {
		const angle = (i * Math.PI) / 4;
		const x2 = cx + Math.cos(angle) * 160;
		const y2 = cy + Math.sin(angle) * 120;
		const rg = ctx.createLinearGradient(cx, cy, x2, y2);
		rg.addColorStop(0, glow);
		rg.addColorStop(1, "rgba(0, 0, 0, 0)");
		ctx.strokeStyle = rg;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(cx, cy);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	}
	ctx.restore();

	const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 125);
	aura.addColorStop(0, glow);
	aura.addColorStop(1, "rgba(0, 0, 0, 0)");
	ctx.fillStyle = aura;
	ctx.fillRect(0, 0, 260, h);

	// Petites étincelles décoratives
	const sparks = [
		[34, 34, 2.2], [185, 38, 1.8], [42, 214, 2], [190, 212, 1.6],
		[605, 42, 2], [595, 210, 1.8]
	];
	for (const [sx, sy, sr] of sparks) {
		ctx.fillStyle = secondary;
		ctx.beginPath();
		ctx.arc(sx, sy, sr, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.save();
	ctx.shadowColor = accent;
	ctx.shadowBlur = 10;
	ctx.strokeStyle = accent;
	ctx.lineWidth = 4;
	ctx.strokeRect(12, 12, w - 24, h - 24);
	ctx.restore();

	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(userID));
	} catch (_) {}
	drawAvatarCircle(ctx, img, cx, cy, avSize / 2, accent, glow);

	// Panneau sombre derrière les écritures pour une lecture parfaite
	const tx = 205;
	const panelW = w - tx - 22;
	const panelH = h - 36;
	ctx.fillStyle = "rgba(6, 10, 18, 0.80)";
	ctx.fillRect(tx - 6, 18, panelW + 6, panelH);

	const maxW = w - tx - 28;
	ctx.textAlign = "left";

	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 5;

	ctx.fillStyle = accent;
	ctx.font = "bold 20px Sans";
	ctx.fillText(isBonus ? "DAILY JACKPOT" : "DAILY REWARD", tx, 50);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitText(ctx, `+${coinText} $`, maxW, 30, 20, "bold"), tx, 94);

	ctx.fillStyle = "#f1f5f9";
	ctx.fillText(fitText(ctx, `Joueur : ${userName || "Membre"} • +${expText} EXP`, maxW, 15, 12), tx, 134);

	ctx.fillStyle = secondary;
	ctx.font = "bold 14px Sans";
	ctx.fillText(fitText(ctx, `Série : x${streak} • Prime : ${chancePercent}% • Cycle : 4h`, maxW, 14, 11, "bold"), tx, 174);

	ctx.restore();

	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
	const filePath = path.join(cacheDir, `daily_win_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
	fs.writeFileSync(filePath, canvas.toBuffer("image/png"));
	return filePath;
}

// 2. GIF animé avec compte à rebours jusqu'au prochain daily
function renderCooldownFrame(ctx, w, h, img, { userName, nextTimeStr, remainingMs, stepSec }, phase) {
	const pulse = 0.65 + 0.35 * Math.sin(phase * Math.PI * 2);
	const accent = "#fb7185";
	const timerColor = "#fbbf24";

	const bg = ctx.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, "#090b14");
	bg.addColorStop(0.55, "#1b0d18");
	bg.addColorStop(1, "#060911");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const avSize = 112;
	const avX = 34;
	const avY = (h - avSize) / 2;
	const cx = avX + avSize / 2;
	const cy = avY + avSize / 2;

	// Anneau de compte à rebours pulsant autour de l'avatar
	ctx.strokeStyle = `rgba(251, 191, 36, ${(0.35 + 0.45 * pulse).toFixed(2)})`;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(cx, cy, avSize / 2 + 8 + pulse * 3, 0, Math.PI * 2);
	ctx.stroke();

	// Particules animées sur toute la carte (dont les côtés)
	for (let i = 0; i < 14; i++) {
		const px = ((i * 41 + phase * 65) % (w - 20)) + 10;
		const py = h - (((i * 29 + phase * h * 1.15) % (h - 14)) + 7);
		const a = 0.25 + 0.65 * Math.abs(Math.sin(phase * Math.PI * 2 + i));
		ctx.fillStyle = i % 2 === 0 ? `rgba(251, 113, 133, ${a.toFixed(2)})` : `rgba(251, 191, 36, ${a.toFixed(2)})`;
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

	drawAvatarCircle(ctx, img, cx, cy, avSize / 2, accent, `rgba(251, 113, 133, ${(0.5 * pulse).toFixed(2)})`);

	const tx = 166;
	const panelW = w - tx - 18;
	const panelH = h - 28;
	ctx.fillStyle = "rgba(6, 10, 18, 0.80)";
	ctx.fillRect(tx - 6, 14, panelW + 6, panelH);

	const maxW = w - tx - 22;
	const liveMs = Math.max(0, remainingMs - stepSec * 1000);
	const countdownText = formatRemainingCountdown(liveMs);

	ctx.textAlign = "left";
	ctx.save();
	ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
	ctx.shadowBlur = 4;

	ctx.fillStyle = accent;
	ctx.font = "bold 18px Sans";
	ctx.fillText("DAILY EN ATTENTE", tx, 40);

	ctx.fillStyle = timerColor;
	ctx.fillText(fitText(ctx, `Compte à rebours : ${countdownText}`, maxW, 19, 14, "bold"), tx, 72);

	ctx.fillStyle = "#ffffff";
	ctx.fillText(fitText(ctx, `Joueur : ${userName || "Membre"}`, maxW, 14, 11), tx, 102);

	ctx.fillStyle = "#e2e8f0";
	ctx.fillText(fitText(ctx, `Prochain cadeau : ${nextTimeStr}`, maxW, 13, 11), tx, 130);

	ctx.fillStyle = "#cbd5e1";
	ctx.font = "12px Sans";
	ctx.fillText(fitText(ctx, "Cycle automatique : toutes les 4 heures", maxW, 12, 10), tx, 156);

	ctx.restore();
}

async function generateCooldownGif({ userID, userName, nextTimeStr, remainingMs }) {
	const w = 480;
	const h = 190;
	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	let img = null;
	try {
		img = await loadImage(await getAvatarBuffer(userID));
	} catch (_) {}

	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");
	const payload = { userName, nextTimeStr, remainingMs };

	if (!GifEncoder) {
		renderCooldownFrame(ctx, w, h, img, { ...payload, stepSec: 0 }, 0.25);
		const pngPath = path.join(cacheDir, `daily_cd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
		fs.writeFileSync(pngPath, canvas.toBuffer("image/png"));
		return pngPath;
	}

	const gifPath = path.join(cacheDir, `daily_cd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
	const encoder = new GifEncoder(w, h);
	const outStream = fs.createWriteStream(gifPath);

	encoder.createReadStream().pipe(outStream);
	encoder.start();
	encoder.setRepeat(0);
	encoder.setDelay(110);
	encoder.setQuality(20);

	const frames = 5;
	for (let f = 0; f < frames; f++) {
		renderCooldownFrame(ctx, w, h, img, { ...payload, stepSec: f }, f / frames);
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
		name: "daily",
		aliases: ["quotidien", "bonus"],
		version: "3.5",
		author: "Pedro",
		countDown: 5,
		role: 0,
		description: "Récupérer sa récompense quotidienne",
		category: "game",
		guide: {
			fr: "{pn} : Récupérer ton cadeau\n{pn} info : Voir les récompenses\n{pn} reset : Réinitialiser ton compteur"
		}
	},

	langs: {
		fr: {
			alreadyReceived:
				"╭━━━〔 🎁 DAILY REWARD 〕━━━╮\n" +
				"┃\n" +
				"┃ ❌ Tu as déjà récupéré ton cadeau !\n" +
				"┃ ⏳ Reviens le : %1\n" +
				"┃\n" +
				"╰━━━━━━━━━━━━━━━━━━━━╯",

			received:
				"╭━━━〔 🎁 DAILY REWARD 〕━━━╮\n" +
				"┃\n" +
				"┃ 💰 Argent : +%1 $\n" +
				"┃ ⭐ Expérience : +%2 EXP\n" +
				"┃ 🔥 Série : %3 fois\n" +
				"┃ 🎯 Chance de prime : %4%\n" +
				"┃\n" +
				"┃ ✅ Récompense récupérée !\n" +
				"╰━━━━━━━━━━━━━━━━━━━━╯",

			receivedBonus:
				"╭━━━〔 🔥 DAILY JACKPOT 〕━━━╮\n" +
				"┃\n" +
				"┃ 🎉 FÉLICITATIONS ! PRIME !\n" +
				"┃\n" +
				"┃ 💰 Argent : +%1 $\n" +
				"┃ ⭐ Expérience : +%2 EXP\n" +
				"┃ 🔥 Série : %3 fois\n" +
				"┃ 🎯 Chance de prime : %4%\n" +
				"┃\n" +
				"┃ 👑 Tu as obtenu une récompense bonus !\n" +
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
					const info = await api.getUserInfo(uid);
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

			const cooldown = 4 * 60 * 60 * 1000;
			const streakWindow = 8 * 60 * 60 * 1000;

			const moneyFormat = (n) => Number(n).toLocaleString("fr-FR");

			const getEffectiveBonusChance = (streak) => {
				return Math.min(
					bonusChance + Math.max(0, streak - 1) * streakBonusStep,
					maxBonusChance
				);
			};

			const { senderID } = event;
			const subCmd = (args[0] || "").toLowerCase();

			// Reset : texte seul, sans image
			if (["reset", "clear", "restart"].includes(subCmd)) {
				const userData = await usersData.get(senderID);
				const userDataInfo = { ...(userData?.data || {}) };
				delete userDataInfo.lastTimeGetReward;
				userDataInfo.dailyStreak = 0;

				await usersData.set(senderID, {
					data: userDataInfo
				});

				return message.reply(
					"╭━━━〔 🔄 DAILY RESET 〕━━━╮\n" +
					"┃\n" +
					"┃ ✅ Ton compteur daily a été réinitialisé !\n" +
					"┃ 🎁 Tu peux récupérer ta récompense maintenant.\n" +
					"┃\n" +
					"╰━━━━━━━━━━━━━━━━━━━━╯"
				);
			}

			// Info : texte seul, sans image
			if (subCmd === "info") {
				const msg =
					"╭━━━〔 🎁 DAILY INFORMATION 〕━━━╮\n" +
					"┃\n" +
					"┃ 💰 Récompense minimum : " +
					moneyFormat(coinBase) + " $\n" +
					"┃ 💎 Prime maximum : " +
					moneyFormat(maxBonusCoin) + " $\n" +
					"┃ ⭐ EXP quotidienne : " +
					moneyFormat(expBase) + "\n" +
					"┃ 🎯 Chance initiale : 25%\n" +
					"┃ 🔥 Bonus de série : +5%\n" +
					"┃ 🏆 Chance maximale : 75%\n" +
					"┃ ⏰ Cooldown : 4 heures\n" +
					"┃ 🌍 Fuseau : Kinshasa\n" +
					"┃\n" +
					"╰━━━━━━━━━━━━━━━━━━━━━━━━╯";

				return message.reply(msg);
			}

			const userData = await usersData.get(senderID);
			const now = moment.tz("Africa/Kinshasa").valueOf();
			const lastGet = userData?.data?.lastTimeGetReward;

			// Cas 1 : déjà récupéré -> GIF compte à rebours
			if (typeof lastGet === "number" && now - lastGet < cooldown) {
				const targetTs = lastGet + cooldown;
				const nextTimeStr = moment
					.tz(targetTs, "Africa/Kinshasa")
					.format("DD/MM/YYYY à HH:mm:ss");
				const remainingMs = Math.max(0, targetTs - now);
				const alreadyText = safeGetLang("alreadyReceived", nextTimeStr);
				const playerName = await resolvePlayerName(senderID, userData?.name);

				let gifPath = null;
				try {
					gifPath = await generateCooldownGif({
						userID: senderID,
						userName: playerName,
						nextTimeStr,
						remainingMs
					});
				} catch (e) {
					console.error("DAILY COUNTDOWN GIF ERROR:", e.message);
				}

				if (gifPath) {
					const sent = await message.reply({
						body: alreadyText,
						attachment: fs.createReadStream(gifPath)
					});
					setTimeout(() => {
						if (fs.existsSync(gifPath)) fs.unlinkSync(gifPath);
					}, 8000);
					return sent;
				}

				return message.reply(alreadyText);
			}

			// Cas 2 : récupération du daily -> carte PNG stylée (non-GIF)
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

			await usersData.set(senderID, {
				data: userDataInfo
			});

			const currentMoney = Number(userData?.money || 0);
			if (typeof usersData.addMoney === "function") {
				await usersData.addMoney(senderID, getCoin);
			} else {
				await usersData.set(senderID, {
					money: currentMoney + getCoin
				});
			}

			const currentExp = Number(userData?.exp || 0);
			if (typeof usersData.addExp === "function") {
				await usersData.addExp(senderID, getExp);
			} else {
				await usersData.set(senderID, {
					exp: currentExp + getExp
				});
			}

			const chancePercent = Math.round(currentChance * 100);
			const coinText = moneyFormat(getCoin);
			const expText = moneyFormat(getExp);
			const replyText = isBonus
				? safeGetLang("receivedBonus", coinText, expText, nextStreak, chancePercent)
				: safeGetLang("received", coinText, expText, nextStreak, chancePercent);

			const playerName = await resolvePlayerName(senderID, userData?.name);

			let pngPath = null;
			try {
				pngPath = await generateRewardPngCard({
					userID: senderID,
					userName: playerName,
					coinText,
					expText,
					streak: nextStreak,
					chancePercent,
					isBonus
				});
			} catch (e) {
				console.error("DAILY PNG CARD ERROR:", e.message);
			}

			if (pngPath) {
				const sent = await message.reply({
					body: replyText,
					attachment: fs.createReadStream(pngPath)
				});
				setTimeout(() => {
					if (fs.existsSync(pngPath)) fs.unlinkSync(pngPath);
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
						   
