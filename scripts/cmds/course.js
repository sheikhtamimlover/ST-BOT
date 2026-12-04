const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

const TOTAL_TURNS = 5;
const BASE_COINS = 2500;
const BASE_EXP = 400;
const NITRO_MULTIPLIER = 1.75;
const PERFECT_RUN_BONUS = 20000;

const FB_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

const LANES = {
	left: {
		key: "left",
		label: "GAUCHE",
		code: "1",
		aliases: ["gauche", "left", "g", "1"],
		x: 245
	},
	center: {
		key: "center",
		label: "CENTRE",
		code: "2",
		aliases: ["centre", "center", "milieu", "c", "m", "2"],
		x: 400
	},
	right: {
		key: "right",
		label: "DROITE",
		code: "3",
		aliases: ["droite", "right", "d", "3"],
		x: 555
	}
};

const OBSTACLE_TYPES = [
	{ name: "BARRAGE NÉON", color: "#f43f5e", glow: "rgba(244, 63, 94, 0.55)" },
	{ name: "DRONE ROUTIER", color: "#fb923c", glow: "rgba(251, 146, 60, 0.55)" },
	{ name: "MINE ÉLECTRIQUE", color: "#c084fc", glow: "rgba(192, 132, 252, 0.55)" }
];

function normalizeInput(str) {
	return String(str || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.trim();
}

function parseMove(body) {
	const clean = normalizeInput(body);
	if (!clean) return null;

	const useNitro = clean.includes("nitro") || clean.includes("boost") || clean.endsWith(" n");
	const cleanedLaneText = clean
		.replace(/\bnitro\b|\bboost\b|\bn\b/g, " ")
		.replace(/\s+/g, " ")
		.trim();

	for (const lane of Object.values(LANES)) {
		if (lane.aliases.includes(cleanedLaneText) || lane.aliases.includes(clean)) {
			return { lane: lane.key, nitro: useNitro };
		}
	}

	if (useNitro) {
		return { lane: "center", nitro: true };
	}

	return null;
}

function pickRandom(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

function generateTurnHazards(turnNumber) {
	const keys = Object.keys(LANES);
	const blockedCount = turnNumber >= 3 && Math.random() < 0.65 ? 2 : 1;
	const shuffled = [...keys].sort(() => Math.random() - 0.5);
	const blockedLanes = shuffled.slice(0, blockedCount);
	const hazardType = pickRandom(OBSTACLE_TYPES);
	return { blockedLanes, hazardType };
}

async function fetchAvatarSafe(uid, usersData) {
	const cleanID = String(uid);
	try {
		let url = null;
		if (typeof usersData?.getAvatarUrl === "function") {
			url = await usersData.getAvatarUrl(cleanID).catch(() => null);
		}
		if (!url) {
			url = `https://graph.facebook.com/${cleanID}/picture?width=256&height=256&access_token=${FB_TOKEN}`;
		}
		const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
		if (!res.ok) return null;
		const buf = Buffer.from(await res.arrayBuffer());
		return await loadImage(buf);
	} catch (_) {
		return null;
	}
}

function drawRoundedRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}

function drawTrack(ctx, w, h, turnNumber, nitroActive) {
	const sky = ctx.createLinearGradient(0, 0, 0, h);
	sky.addColorStop(0, "#030712");
	sky.addColorStop(0.5, nitroActive ? "#170b3b" : "#09152b");
	sky.addColorStop(1, "#040914");
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);

	ctx.strokeStyle = nitroActive ? "rgba(232, 121, 249, 0.16)" : "rgba(56, 189, 248, 0.14)";
	ctx.lineWidth = 1;
	for (let y = 70; y < 190; y += 24) {
		ctx.beginPath();
		ctx.moveTo(0, y);
		ctx.lineTo(w, y);
		ctx.stroke();
	}

	ctx.fillStyle = "#0b1120";
	ctx.beginPath();
	ctx.moveTo(295, 165);
	ctx.lineTo(505, 165);
	ctx.lineTo(710, h);
	ctx.lineTo(90, h);
	ctx.closePath();
	ctx.fill();

	const edgeColor = nitroActive ? "#e879f9" : "#22d3ee";
	ctx.save();
	ctx.shadowColor = edgeColor;
	ctx.shadowBlur = 14;
	ctx.strokeStyle = edgeColor;
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.moveTo(295, 165);
	ctx.lineTo(90, h);
	ctx.moveTo(505, 165);
	ctx.lineTo(710, h);
	ctx.stroke();
	ctx.restore();

	ctx.strokeStyle = "rgba(226, 232, 240, 0.28)";
	ctx.setLineDash([16, 14]);
	ctx.lineWidth = 2;

	ctx.beginPath();
	ctx.moveTo(355, 165);
	ctx.lineTo(315, h);
	ctx.stroke();

	ctx.beginPath();
	ctx.moveTo(445, 165);
	ctx.lineTo(485, h);
	ctx.stroke();
	ctx.setLineDash([]);

	const laneBadges = [
		{ label: "1 • GAUCHE", x: 245 },
		{ label: "2 • CENTRE", x: 400 },
		{ label: "3 • DROITE", x: 555 }
	];
	ctx.font = "bold 12px Sans";
	ctx.textAlign = "center";
	for (const b of laneBadges) {
		ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
		drawRoundedRect(ctx, b.x - 48, 174, 96, 22, 6);
		ctx.fill();
		ctx.fillStyle = "#bae6fd";
		ctx.fillText(b.label, b.x, 189);
	}

	const streakCount = nitroActive ? 22 : 10;
	for (let i = 0; i < streakCount; i++) {
		const sideLeft = i % 2 === 0;
		const sx = sideLeft
			? 20 + ((i * 37 + turnNumber * 29) % 140)
			: w - 160 + ((i * 41 + turnNumber * 31) % 140);
		const sy = 95 + ((i * 53 + turnNumber * 47) % (h - 120));
		ctx.strokeStyle = nitroActive ? "rgba(232, 121, 249, 0.45)" : "rgba(56, 189, 248, 0.25)";
		ctx.lineWidth = nitroActive ? 2.5 : 1.5;
		ctx.beginPath();
		ctx.moveTo(sx, sy);
		ctx.lineTo(sx, sy + (nitroActive ? 34 : 18));
		ctx.stroke();
	}
}

function drawObstacle(ctx, laneKey, hazardType, yPos = 245) {
	const lane = LANES[laneKey] || LANES.center;
	const x = lane.x;

	ctx.save();
	ctx.shadowColor = hazardType.glow;
	ctx.shadowBlur = 16;
	ctx.fillStyle = hazardType.color;
	drawRoundedRect(ctx, x - 44, yPos - 18, 88, 36, 8);
	ctx.fill();

	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = "#090d16";
	ctx.font = "bold 11px Sans";
	ctx.textAlign = "center";
	ctx.fillText(hazardType.name, x, yPos + 4);
	ctx.restore();
}

function drawPlayerCar(ctx, laneKey, avatarImg, nitroActive, crashed) {
	const lane = LANES[laneKey] || LANES.center;
	const x = lane.x;
	const y = 345;

	ctx.save();

	if (nitroActive && !crashed) {
		ctx.fillStyle = "#38bdf8";
		ctx.beginPath();
		ctx.moveTo(x - 16, y + 36);
		ctx.lineTo(x, y + 66);
		ctx.lineTo(x + 16, y + 36);
		ctx.closePath();
		ctx.fill();
	}

	ctx.shadowColor = crashed ? "#ef4444" : nitroActive ? "#e879f9" : "#38bdf8";
	ctx.shadowBlur = 18;
	ctx.fillStyle = crashed ? "#991b1b" : nitroActive ? "#c026d3" : "#0284c7";
	drawRoundedRect(ctx, x - 28, y - 34, 56, 70, 12);
	ctx.fill();

	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 2.5;
	ctx.stroke();

	if (avatarImg) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y - 2, 16, 0, Math.PI * 2);
		ctx.closePath();
		ctx.clip();
		ctx.drawImage(avatarImg, x - 16, y - 18, 32, 32);
		ctx.restore();
	}

	ctx.restore();
}

function drawHud(ctx, w, { turnNumber, score, hits, nitroUsed, mode, passed }) {
	ctx.fillStyle = "rgba(2, 6, 23, 0.86)";
	drawRoundedRect(ctx, 36, 14, w - 72, 46, 10);
	ctx.fill();

	ctx.strokeStyle = mode === "result" ? (passed ? "#22c55e" : "#ef4444") : "#38bdf8";
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.font = "bold 16px Sans";
	ctx.textAlign = "left";
	ctx.fillStyle = "#ffffff";
	const titleText =
		mode === "ready"
			? `COURSE • VIRAGE ${turnNumber}/${TOTAL_TURNS} — CHOISIS 1, 2 OU 3 (+ NITRO)`
			: passed
			? `VIRAGE ${turnNumber}/${TOTAL_TURNS} : ESQUIVE RÉUSSIE !`
			: `VIRAGE ${turnNumber}/${TOTAL_TURNS} : COLLISION !`;
	ctx.fillText(titleText, 54, 43);

	ctx.textAlign = "right";
	ctx.fillStyle = "#38bdf8";
	ctx.fillText(`SCORE : ${score} | CHOCS : ${hits}/2`, w - 54, 43);

	ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
	drawRoundedRect(ctx, 210, 386, 380, 24, 8);
	ctx.fill();

	for (let i = 0; i < TOTAL_TURNS; i++) {
		const bx = 265 + i * 67;
		const by = 398;
		ctx.beginPath();
		ctx.arc(bx, by, 7, 0, Math.PI * 2);
		if (i < turnNumber - 1) {
			ctx.fillStyle = "#22c55e";
		} else if (i === turnNumber - 1) {
			ctx.fillStyle = nitroUsed ? "#e879f9" : "#38bdf8";
		} else {
			ctx.fillStyle = "#334155";
		}
		ctx.fill();
	}
}

async function renderRaceCanvas(payload) {
	const w = 800;
	const h = 420;
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	drawTrack(ctx, w, h, payload.turnNumber, Boolean(payload.nitroActive));

	for (const bLane of payload.blockedLanes || []) {
		drawObstacle(
			ctx,
			bLane,
			payload.hazardType || OBSTACLE_TYPES[0],
			payload.mode === "result" ? 275 : 230
		);
	}

	drawPlayerCar(
		ctx,
		payload.playerLane || "center",
		payload.avatarImg || null,
		Boolean(payload.nitroActive),
		Boolean(payload.crashed)
	);

	drawHud(ctx, w, payload);

	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	const filePath = path.join(
		cacheDir,
		`course_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`
	);
	await fs.promises.writeFile(filePath, canvas.toBuffer("image/png"));
	return filePath;
}

async function addReward(usersData, userID, coins, exp) {
	if (coins > 0) {
		if (typeof usersData.addMoney === "function") {
			await usersData.addMoney(userID, coins);
		} else {
			const u = await usersData.get(userID);
			await usersData.set(userID, { money: Number(u?.money || 0) + coins });
		}
	}
	if (exp > 0) {
		if (typeof usersData.addExp === "function") {
			await usersData.addExp(userID, exp);
		} else {
			const u = await usersData.get(userID);
			await usersData.set(userID, { exp: Number(u?.exp || 0) + exp });
		}
	}
}

async function savePilotStats(usersData, userID, pointsEarned, coinsEarned) {
	const u = await usersData.get(userID);
	const data = { ...(u?.data || {}) };
	data.driftScore = Number(data.driftScore || 0) + pointsEarned;
	data.driftCoins = Number(data.driftCoins || 0) + coinsEarned;
	data.driftRaces = Number(data.driftRaces || 0) + 1;
	await usersData.set(userID, { data });
}

async function showLeaderboard({ api, event, usersData }) {
	try {
		const all = typeof usersData.getAll === "function" ? await usersData.getAll() : [];
		const list = Array.isArray(all) ? all : Object.values(all || {});
		const top = list
			.map((u) => ({
				name: u.name || "Pilote",
				score: Number(u?.data?.driftScore || 0),
				coins: Number(u?.data?.driftCoins || 0),
				races: Number(u?.data?.driftRaces || 0)
			}))
			.filter((p) => p.score > 0 || p.coins > 0)
			.sort((a, b) => b.score - a.score || b.coins - a.coins)
			.slice(0, 10);

		if (top.length === 0) {
			return api.sendMessage(
				"🏁 **COURSE TOP**\nAucun score enregistré pour le moment. Lance `course` !",
				event.threadID,
				event.messageID
			);
		}

		const medals = ["🥇", "🥈", "🥉"];
		const lines = top.map((p, i) => {
			const badge = medals[i] || `#${i + 1}`;
			return `${badge} **${p.name}** — ${p.score} pts | ${p.coins.toLocaleString("fr-FR")} coins (${p.races} courses)`;
		});

		return api.sendMessage(
			`🏁 **CLASSEMENT COURSE TOP**\n\n${lines.join("\n")}`,
			event.threadID,
			event.messageID
		);
	} catch (err) {
		console.error("COURSE TOP ERROR:", err);
		return api.sendMessage(
			"❌ Impossible de charger le classement.",
			event.threadID,
			event.messageID
		);
	}
}

async function sendTurnPrompt({ api, threadID, replyToMessageID, author, turnNumber, score, hits, avatarImg }) {
	const { blockedLanes, hazardType } = generateTurnHazards(turnNumber);
	const imgPath = await renderRaceCanvas({
		mode: "ready",
		turnNumber,
		score,
		hits,
		playerLane: "center",
		blockedLanes,
		hazardType,
		avatarImg,
		nitroActive: false,
		crashed: false
	});

	const blockedNames = blockedLanes.map((k) => LANES[k].label).join(" & ");

	api.sendMessage(
		{
			body:
				`🏎️ **COURSE — VIRAGE ${turnNumber}/${TOTAL_TURNS}**\n` +
				`⚠️ Danger sur : **${blockedNames}** (${hazardType.name})\n` +
				`Réponds avec ta voie : **1 / gauche**, **2 / centre**, **3 / droite**\n` +
				`⚡ Ajoute **nitro** (ex: \`1 nitro\`) pour un multiplicateur x1.75 !\n` +
				`⏳ 30 secondes.`,
			attachment: fs.createReadStream(imgPath)
		},
		threadID,
		(err, info) => {
			setTimeout(() => {
				if (imgPath && fs.existsSync(imgPath)) {
					fs.unlink(imgPath, () => {});
				}
			}, 8000);

			if (err || !info) return;

			const timeoutId = setTimeout(async () => {
				if (global.GoatBot.onReply.has(info.messageID)) {
					global.GoatBot.onReply.delete(info.messageID);
					try {
						await api.unsendMessage(info.messageID);
					} catch (_) {}
				}
			}, 30000);

			global.GoatBot.onReply.set(info.messageID, {
				commandName: module.exports.config.name,
				type: "reply",
				messageID: info.messageID,
				author,
				turnNumber,
				score,
				hits,
				blockedLanes,
				hazardType,
				avatarImg,
				timeoutId
			});
		},
		replyToMessageID
	);
}

module.exports = {
	config: {
		name: "course",
		aliases: ["drift", "turbo", "run"],
		version: "1.0.0",
		author: "Pedro",
		countDown: 5,
		role: 0,
		category: "game",
		guide: {
			fr: "{pn} : Lance une course de 5 virages néon\n{pn} top : Voir le classement des meilleurs pilotes"
		}
	},

	onReply: async function ({ api, event, Reply, usersData }) {
		const {
			author,
			messageID,
			timeoutId,
			turnNumber,
			score,
			hits,
			blockedLanes,
			hazardType,
			avatarImg
		} = Reply;

		if (event.senderID !== author) {
			return api.sendMessage(
				"⛔ Cette course ne t'appartient pas ! Lance la tienne avec `course`.",
				event.threadID,
				event.messageID
			);
		}

		const move = parseMove(event.body);
		if (!move) {
			return api.sendMessage(
				"🏎️ Réponds avec **1 / gauche**, **2 / centre** ou **3 / droite** (optionnel : ajoute **nitro**).",
				event.threadID,
				event.messageID
			);
		}

		if (timeoutId) clearTimeout(timeoutId);
		global.GoatBot.onReply.delete(messageID);

		try {
			await api.unsendMessage(messageID);
		} catch (_) {}

		const crashed = blockedLanes.includes(move.lane);
		const passed = !crashed;
		const nextHits = hits + (crashed ? 1 : 0);
		const turnPoints = passed ? (move.nitro ? 350 : 200) : 0;
		const nextScore = score + turnPoints;

		let resultImgPath = null;
		try {
			resultImgPath = await renderRaceCanvas({
				mode: "result",
				turnNumber,
				score: nextScore,
				hits: nextHits,
				playerLane: move.lane,
				blockedLanes,
				hazardType,
				avatarImg,
				nitroActive: move.nitro && passed,
				crashed
			});

			const statusLine = passed
				? `✅ **VIRAGE ${turnNumber}/${TOTAL_TURNS} PASSÉ !** Voie **${LANES[move.lane].label}**${move.nitro ? " avec **NITRO** ⚡" : ""} (+${turnPoints} pts)`
				: `💥 **BOUM !** Tu as percuté un obstacle sur **${LANES[move.lane].label}** (Chocs : ${nextHits}/2).`;

			await api.sendMessage(
				{ body: statusLine, attachment: fs.createReadStream(resultImgPath) },
				event.threadID,
				event.messageID
			);

			setTimeout(() => {
				if (resultImgPath && fs.existsSync(resultImgPath)) {
					fs.unlink(resultImgPath, () => {});
				}
			}, 8000);

			if (nextHits < 2 && turnNumber < TOTAL_TURNS) {
				await sendTurnPrompt({
					api,
					threadID: event.threadID,
					replyToMessageID: event.messageID,
					author,
					turnNumber: turnNumber + 1,
					score: nextScore,
					hits: nextHits,
					avatarImg
				});
				return;
			}

			const cleanTurns = Math.max(0, turnNumber - nextHits);
			const rawCoins = Math.round(
				cleanTurns * BASE_COINS * (move.nitro ? NITRO_MULTIPLIER : 1)
			);
			const perfectBonus = nextHits === 0 && turnNumber === TOTAL_TURNS ? PERFECT_RUN_BONUS : 0;
			const totalCoins = rawCoins + perfectBonus;
			const totalExp = cleanTurns * BASE_EXP;

			await addReward(usersData, author, totalCoins, totalExp);
			await savePilotStats(usersData, author, nextScore, totalCoins);

			const endHeader =
				nextHits >= 2
					? "🛑 **COURSE TERMINÉE (VOITURE ENDOMMAGÉE)**"
					: "🏆 **ARRIVÉE COURSE TERMINÉE !**";

			const bonusMsg =
				perfectBonus > 0
					? `\n👑 **COURSE PARFAITE (0 CHOC) !** Bonus : +${perfectBonus.toLocaleString("fr-FR")} coins !`
					: "";

			return api.sendMessage(
				`${endHeader}\n` +
					`• Score final : **${nextScore} pts**\n` +
					`• Gains : **+${totalCoins.toLocaleString("fr-FR")} coins** | **+${totalExp.toLocaleString("fr-FR")} exp**${bonusMsg}`,
				event.threadID,
				event.messageID
			);
		} catch (err) {
			if (resultImgPath && fs.existsSync(resultImgPath)) {
				fs.unlink(resultImgPath, () => {});
			}
			console.error("COURSE REPLY ERROR:", err);
			return api.sendMessage(
				"❌ Erreur pendant la course.",
				event.threadID,
				event.messageID
			);
		}
	},

	onStart: async function ({ api, event, args, usersData }) {
		const sub = normalizeInput(args[0] || "");
		if (sub === "top" || sub === "lb" || sub === "leaderboard") {
			return showLeaderboard({ api, event, usersData });
		}

		try {
			const avatarImg = await fetchAvatarSafe(event.senderID, usersData);
			await sendTurnPrompt({
				api,
				threadID: event.threadID,
				replyToMessageID: event.messageID,
				author: event.senderID,
				turnNumber: 1,
				score: 0,
				hits: 0,
				avatarImg
			});
		} catch (err) {
			console.error("COURSE START ERROR:", err);
			return api.sendMessage(
				"❌ Impossible de démarrer la course.",
				event.threadID,
				event.messageID
			);
		}
	}
};
  
