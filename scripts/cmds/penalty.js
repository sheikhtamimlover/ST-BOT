const fs = require("fs");
const path = require("path");
const { createCanvas } = require("canvas");

const TOTAL_SHOTS = 5;
const GOAL_COINS = 5000;
const GOAL_EXP = 750;
const WIN_BONUS_COINS = 10000;
const PERFECT_BONUS_COINS = 25000;

const ZONES = {
	left: {
		key: "left",
		label: "GAUCHE",
		aliases: ["gauche", "left", "g", "1"],
		ballX: 225,
		ballY: 165
	},
	center: {
		key: "center",
		label: "CENTRE",
		aliases: ["centre", "center", "milieu", "c", "m", "2"],
		ballX: 400,
		ballY: 165
	},
	right: {
		key: "right",
		label: "DROITE",
		aliases: ["droite", "right", "d", "3"],
		ballX: 575,
		ballY: 165
	}
};

function parseShotZone(body) {
	const clean = String(body || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.trim();

	for (const zone of Object.values(ZONES)) {
		if (zone.aliases.includes(clean)) {
			return zone.key;
		}
	}
	return null;
}

// Gardien redoutable : anticipe les répétitions, lit bien le centre et a de bons réflexes
function chooseSmartKeeperZone(shotZone, history) {
	const zoneKeys = Object.keys(ZONES);
	const lastShot = history.length > 0 ? history[history.length - 1].shotZone : null;

	// 1. Si le joueur répète sa zone précédente, le gardien l'anticipe à 75%
	if (lastShot && lastShot === shotZone && Math.random() < 0.75) {
		return shotZone;
	}

	// 2. Compte la fréquence de chaque zone tirée par le joueur
	const counts = { left: 0, center: 0, right: 0 };
	for (const item of history) {
		if (counts[item.shotZone] !== undefined) counts[item.shotZone]++;
	}
	const mostUsedZone = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];

	// 3. Lecture de la zone la plus fréquente à 60%
	if (mostUsedZone && counts[mostUsedZone] >= 1 && Math.random() < 0.60) {
		return mostUsedZone;
	}

	// 4. Réflexe global : le gardien couvre la zone choisie ~52% du temps même sans historique fort
	if (Math.random() < 0.52) {
		return shotZone;
	}

	const others = zoneKeys.filter((k) => k !== shotZone);
	return others[Math.floor(Math.random() * others.length)];
}

function getKeeperPos(keeperZone) {
	if (keeperZone === "left") return { x: 245, y: 172, diveAngle: -0.28 };
	if (keeperZone === "right") return { x: 555, y: 172, diveAngle: 0.28 };
	return { x: 400, y: 170, diveAngle: 0 };
}

function drawPitchAndGoal(ctx, w, h) {
	const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
	sky.addColorStop(0, "#050d1a");
	sky.addColorStop(1, "#0b223d");
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h * 0.62);

	const grass = ctx.createLinearGradient(0, h * 0.55, 0, h);
	grass.addColorStop(0, "#15803d");
	grass.addColorStop(1, "#14532d");
	ctx.fillStyle = grass;
	ctx.fillRect(0, h * 0.55, w, h * 0.45);

	ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
	for (let y = Math.floor(h * 0.58); y < h; y += 36) {
		ctx.fillRect(0, y, w, 18);
	}

	ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(90, h);
	ctx.lineTo(190, h * 0.64);
	ctx.lineTo(w - 190, h * 0.64);
	ctx.lineTo(w - 90, h);
	ctx.stroke();

	ctx.fillStyle = "#ffffff";
	ctx.beginPath();
	ctx.arc(w / 2, h * 0.84, 5, 0, Math.PI * 2);
	ctx.fill();

	const goalX = 165;
	const goalY = 75;
	const goalW = 470;
	const goalH = 145;

	ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
	ctx.fillRect(goalX, goalY, goalW, goalH);

	ctx.strokeStyle = "rgba(226, 232, 240, 0.22)";
	ctx.lineWidth = 1;
	for (let gx = goalX + 20; gx < goalX + goalW; gx += 20) {
		ctx.beginPath();
		ctx.moveTo(gx, goalY);
		ctx.lineTo(gx, goalY + goalH);
		ctx.stroke();
	}
	for (let gy = goalY + 20; gy < goalY + goalH; gy += 20) {
		ctx.beginPath();
		ctx.moveTo(goalX, gy);
		ctx.lineTo(goalX + goalW, gy);
		ctx.stroke();
	}

	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = 7;
	ctx.lineJoin = "round";
	ctx.strokeRect(goalX, goalY, goalW, goalH);

	const zoneLabels = [
		{ text: "1 • GAUCHE", x: goalX + goalW * 0.16, y: goalY + 28 },
		{ text: "2 • CENTRE", x: goalX + goalW * 0.5, y: goalY + 28 },
		{ text: "3 • DROITE", x: goalX + goalW * 0.84, y: goalY + 28 }
	];

	ctx.font = "bold 13px Sans";
	ctx.textAlign = "center";
	for (const z of zoneLabels) {
		ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
		ctx.fillRect(z.x - 52, z.y - 15, 104, 22);
		ctx.fillStyle = "#e2e8f0";
		ctx.fillText(z.text, z.x, z.y);
	}
}

function drawGoalkeeper(ctx, x, y, diveAngle) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(diveAngle);

	ctx.fillStyle = "#ef4444";
	ctx.beginPath();
	ctx.roundRect(-18, -22, 36, 44, 8);
	ctx.fill();

	ctx.fillStyle = "#38bdf8";
	ctx.beginPath();
	ctx.arc(-26, -8, 8, 0, Math.PI * 2);
	ctx.arc(26, -8, 8, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "#fde68a";
	ctx.beginPath();
	ctx.arc(0, -34, 12, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = "#0f172a";
	ctx.lineWidth = 7;
	ctx.lineCap = "round";
	ctx.beginPath();
	ctx.moveTo(-8, 22);
	ctx.lineTo(-14, 45);
	ctx.moveTo(8, 22);
	ctx.lineTo(14, 45);
	ctx.stroke();

	ctx.restore();
}

function drawBall(ctx, x, y, radius = 14) {
	ctx.save();
	ctx.fillStyle = "#ffffff";
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = "#0f172a";
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = "#0f172a";
	ctx.beginPath();
	ctx.arc(x, y, radius * 0.36, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawScoreboard(ctx, w, history, currentShotIndex) {
	// Barre de score en bas de l'image pour les 5 tirs
	ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
	ctx.fillRect(190, 382, 420, 30);

	const startX = 270;
	const gap = 65;
	for (let i = 0; i < TOTAL_SHOTS; i++) {
		const cx = startX + i * gap;
		const cy = 397;
		const shot = history[i];

		ctx.beginPath();
		ctx.arc(cx, cy, 10, 0, Math.PI * 2);
		if (shot) {
			ctx.fillStyle = shot.isGoal ? "#22c55e" : "#ef4444";
		} else if (i === currentShotIndex) {
			ctx.fillStyle = "#38bdf8";
		} else {
			ctx.fillStyle = "#334155";
		}
		ctx.fill();
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}
}

async function renderPenaltyImage({ mode, shotZone, keeperZone, isGoal, shotNumber, goals, history }) {
	const w = 800;
	const h = 420;
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	drawPitchAndGoal(ctx, w, h);

	if (mode === "ready") {
		drawGoalkeeper(ctx, 400, 170, 0);
		drawBall(ctx, 400, 355, 16);

		ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
		ctx.fillRect(110, 16, 580, 40);
		ctx.fillStyle = "#38bdf8";
		ctx.font = "bold 17px Sans";
		ctx.textAlign = "center";
		ctx.fillText(
			`TIR ${shotNumber}/${TOTAL_SHOTS} • BUTS : ${goals}/${TOTAL_SHOTS} — CHOISIS (1, 2 OU 3)`,
			w / 2,
			42
		);
	} else {
		const keeper = getKeeperPos(keeperZone);
		drawGoalkeeper(ctx, keeper.x, keeper.y, keeper.diveAngle);

		const target = ZONES[shotZone] || ZONES.center;
		ctx.save();
		ctx.setLineDash([8, 6]);
		ctx.strokeStyle = isGoal ? "#4ade80" : "#f87171";
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(400, 355);
		ctx.lineTo(target.ballX, target.ballY);
		ctx.stroke();
		ctx.restore();

		drawBall(ctx, target.ballX, target.ballY, 15);

		const bannerColor = isGoal ? "#16a34a" : "#dc2626";
		const bannerText = isGoal
			? `TIR ${shotNumber}/${TOTAL_SHOTS} : BUT ! (${target.label} vs GARDIEN ${ZONES[keeperZone].label})`
			: `TIR ${shotNumber}/${TOTAL_SHOTS} : ARRÊT ! (${target.label} vs GARDIEN ${ZONES[keeperZone].label})`;

		ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
		ctx.fillRect(85, 16, 630, 40);
		ctx.strokeStyle = bannerColor;
		ctx.lineWidth = 2;
		ctx.strokeRect(85, 16, 630, 40);

		ctx.fillStyle = isGoal ? "#86efac" : "#fca5a5";
		ctx.font = "bold 16px Sans";
		ctx.textAlign = "center";
		ctx.fillText(bannerText, w / 2, 42);
	}

	drawScoreboard(ctx, w, history || [], (shotNumber || 1) - 1);

	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	const filePath = path.join(
		cacheDir,
		`penalty_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`
	);
	await fs.promises.writeFile(filePath, canvas.toBuffer("image/png"));
	return filePath;
}

async function awardPlayer(usersData, userID, coins, exp) {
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

async function recordPenaltyStats(usersData, userID, goalsInSeries, coinsEarnedInSeries) {
	const u = await usersData.get(userID);
	const currentData = { ...(u?.data || {}) };
	const prevGoals = Number(currentData.penaltyGoals || 0);
	const prevCoins = Number(currentData.penaltyCoins || 0);
	const prevGames = Number(currentData.penaltyGames || 0);

	currentData.penaltyGoals = prevGoals + goalsInSeries;
	currentData.penaltyCoins = prevCoins + coinsEarnedInSeries;
	currentData.penaltyGames = prevGames + 1;

	await usersData.set(userID, { data: currentData });
}

async function handlePenaltyTop({ api, event, usersData }) {
	try {
		const allUsers = typeof usersData.getAll === "function" ? await usersData.getAll() : [];
		const list = Array.isArray(allUsers) ? allUsers : Object.values(allUsers || {});

		const ranked = list
			.map((u) => ({
				userID: u.userID || u.id,
				name: u.name || "Joueur",
				goals: Number(u?.data?.penaltyGoals || 0),
				earned: Number(u?.data?.penaltyCoins || 0),
				games: Number(u?.data?.penaltyGames || 0)
			}))
			.filter((entry) => entry.goals > 0 || entry.earned > 0)
			.sort((a, b) => b.goals - a.goals || b.earned - a.earned)
			.slice(0, 10);

		if (ranked.length === 0) {
			return api.sendMessage(
				"🏆 **PENALTY TOP**\nAucun joueur n'a encore marqué de but au penalty.",
				event.threadID,
				event.messageID
			);
		}

		const medals = ["🥇", "🥈", "🥉"];
		const lines = ranked.map((p, idx) => {
			const prefix = medals[idx] || `#${idx + 1}`;
			return `${prefix} **${p.name}** — ${p.goals} buts | ${p.earned.toLocaleString("fr-FR")} coins (${p.games} séries)`;
		});

		return api.sendMessage(
			`🏆 **CLASSEMENT PENALTY TOP**\n\n${lines.join("\n")}`,
			event.threadID,
			event.messageID
		);
	} catch (err) {
		console.error("PENALTY TOP ERROR:", err);
		return api.sendMessage(
			"❌ Impossible de charger le classement penalty top.",
			event.threadID,
			event.messageID
		);
	}
}

async function sendNextShotPrompt({ api, threadID, replyToMessageID, author, shotNumber, goals, history }) {
	const imgPath = await renderPenaltyImage({
		mode: "ready",
		shotNumber,
		goals,
		history
	});

	api.sendMessage(
		{
			body: `⚽ **PENALTY — TIR ${shotNumber}/${TOTAL_SHOTS}** (Buts : ${goals}/${TOTAL_SHOTS})\nChoisis ta zone : **1 / gauche**, **2 / centre**, **3 / droite**\n⏳ 30 secondes pour tirer.`,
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
				shotNumber,
				goals,
				history,
				timeoutId
			});
		},
		replyToMessageID
	);
}

module.exports = {
	config: {
		name: "penalty",
		aliases: ["pen", "shootout"],
		version: "2.0.0",
		author: "Pedro",
		countDown: 5,
		role: 0,
		category: "game",
		guide: {
			fr: "{pn} : Lance une série de 5 tirs au but\n{pn} top : Voir les meilleurs joueurs"
		}
	},

	onReply: async function ({ api, event, Reply, usersData }) {
		const { author, messageID, timeoutId, shotNumber, goals, history } = Reply;

		if (event.senderID !== author) {
			return api.sendMessage(
				"⛔ Ce tir au but ne t'appartient pas ! Lance ta propre partie avec `penalty`.",
				event.threadID,
				event.messageID
			);
		}

		const shotZone = parseShotZone(event.body);
		if (!shotZone) {
			return api.sendMessage(
				"⚽ Réponds avec **1 / gauche**, **2 / centre** ou **3 / droite** !",
				event.threadID,
				event.messageID
			);
		}

		if (timeoutId) clearTimeout(timeoutId);
		global.GoatBot.onReply.delete(messageID);

		try {
			await api.unsendMessage(messageID);
		} catch (_) {}

		const keeperZone = chooseSmartKeeperZone(shotZone, history);
		const isGoal = shotZone !== keeperZone;
		const nextGoals = goals + (isGoal ? 1 : 0);
		const updatedHistory = [...history, { shotNumber, shotZone, keeperZone, isGoal }];

		let shotImgPath = null;
		try {
			shotImgPath = await renderPenaltyImage({
				mode: "result",
				shotZone,
				keeperZone,
				isGoal,
				shotNumber,
				goals: nextGoals,
				history: updatedHistory
			});

			const shotSummary = isGoal
				? `✅ **TIR ${shotNumber}/${TOTAL_SHOTS} : BUUUT !** (${ZONES[shotZone].label} contre un gardien en ${ZONES[keeperZone].label}) • +${GOAL_COINS.toLocaleString("fr-FR")} coins | +${GOAL_EXP} exp`
				: `🧤 **TIR ${shotNumber}/${TOTAL_SHOTS} : ARRÊT DU GARDIEN !** Il a lu ton tir en ${ZONES[shotZone].label} et a plongé en ${ZONES[keeperZone].label} !`;

			await api.sendMessage(
				{ body: shotSummary, attachment: fs.createReadStream(shotImgPath) },
				event.threadID,
				event.messageID
			);

			setTimeout(() => {
				if (shotImgPath && fs.existsSync(shotImgPath)) {
					fs.unlink(shotImgPath, () => {});
				}
			}, 8000);

			// S'il reste des tirs dans la série des 5
			if (shotNumber < TOTAL_SHOTS) {
				await sendNextShotPrompt({
					api,
					threadID: event.threadID,
					replyToMessageID: event.messageID,
					author,
					shotNumber: shotNumber + 1,
					goals: nextGoals,
					history: updatedHistory
				});
				return;
			}

			// Fin des 5 tirs : calcul des récompenses totales et bonus
			let totalCoins = nextGoals * GOAL_COINS;
			const totalExp = nextGoals * GOAL_EXP;
			let bonusText = "";

			if (nextGoals === TOTAL_SHOTS) {
				totalCoins += PERFECT_BONUS_COINS;
				bonusText = `\n👑 **SANS-FAUTE 5/5 !** Bonus parfait : +${PERFECT_BONUS_COINS.toLocaleString("fr-FR")} coins !`;
			} else if (nextGoals >= 3) {
				totalCoins += WIN_BONUS_COINS;
				bonusText = `\n🏆 **SÉRIE GAGNÉE (${nextGoals}/5) !** Bonus victoire : +${WIN_BONUS_COINS.toLocaleString("fr-FR")} coins !`;
			}

			await awardPlayer(usersData, author, totalCoins, totalExp);
			await recordPenaltyStats(usersData, author, nextGoals, totalCoins);

			return api.sendMessage(
				`📊 **FIN DE LA SÉRIE (5 TIRS)**\n• Buts marqués : **${nextGoals}/${TOTAL_SHOTS}**\n• Gains totaux : **+${totalCoins.toLocaleString("fr-FR")} coins** | **+${totalExp.toLocaleString("fr-FR")} exp**${bonusText}`,
				event.threadID,
				event.messageID
			);
		} catch (err) {
			if (shotImgPath && fs.existsSync(shotImgPath)) {
				fs.unlink(shotImgPath, () => {});
			}
			console.error("PENALTY REPLY ERROR:", err);
			return api.sendMessage(
				"❌ Erreur lors du traitement du tir au but.",
				event.threadID,
				event.messageID
			);
		}
	},

	onStart: async function ({ api, event, args, usersData }) {
		const subCmd = (args[0] || "").toLowerCase();
		if (subCmd === "top" || subCmd === "lb" || subCmd === "leaderboard") {
			return handlePenaltyTop({ api, event, usersData });
		}

		try {
			await sendNextShotPrompt({
				api,
				threadID: event.threadID,
				replyToMessageID: event.messageID,
				author: event.senderID,
				shotNumber: 1,
				goals: 0,
				history: []
			});
		} catch (err) {
			console.error("PENALTY START ERROR:", err);
			return api.sendMessage(
				"❌ Impossible de lancer la série de penalty.",
				event.threadID,
				event.messageID
			);
		}
	}
};
              
