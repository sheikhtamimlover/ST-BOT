const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

const FB_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";
const WIN_COINS = 6500;
const WIN_EXP = 850;
const BOARD_SIZE_CELLS = 10;
const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

function createBoardWithPieces(pieceCount) {
	const count = Math.max(1, Math.min(24, Number(pieceCount) || 20));
	const board = Array.from({ length: BOARD_SIZE_CELLS }, () =>
		Array(BOARD_SIZE_CELLS).fill(0)
	);

	const topCells = [];
	for (let r = 0; r < 4; r++) {
		for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
			if ((r + c) % 2 === 1) topCells.push({ r, c });
		}
	}
	for (let c = 0; c < BOARD_SIZE_CELLS && topCells.length < 24; c++) {
		if ((4 + c) % 2 === 1) topCells.push({ r: 4, c });
	}

	const bottomCells = [];
	for (let r = 9; r >= 6; r--) {
		for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
			if ((r + c) % 2 === 1) bottomCells.push({ r, c });
		}
	}
	for (let c = 0; c < BOARD_SIZE_CELLS && bottomCells.length < 24; c++) {
		if ((5 + c) % 2 === 1) bottomCells.push({ r: 5, c });
	}

	for (let i = 0; i < count; i++) {
		if (topCells[i]) board[topCells[i].r][topCells[i].c] = -1;
		if (bottomCells[i]) board[bottomCells[i].r][bottomCells[i].c] = 1;
	}

	return { board, actualCount: count };
}

function cloneBoard(board) {
	return board.map((row) => [...row]);
}

function isPlayerPiece(val, side) {
	return side === "p1" ? val > 0 : val < 0;
}

function isEnemyPiece(val, side) {
	return side === "p1" ? val < 0 : val > 0;
}

function isKingPiece(val) {
	return Math.abs(val) === 2;
}

function inBounds(r, c) {
	return r >= 0 && r < BOARD_SIZE_CELLS && c >= 0 && c < BOARD_SIZE_CELLS;
}

function getCapturesFromPos(board, r, c, side) {
	const piece = board[r][c];
	if (!isPlayerPiece(piece, side)) return [];

	const isKing = isKingPiece(piece);
	const dirs = [
		[-1, -1],
		[-1, 1],
		[1, -1],
		[1, 1]
	];

	const captures = [];

	if (!isKing) {
		for (const [dr, dc] of dirs) {
			const mr = r + dr;
			const mc = c + dc;
			const tr = r + dr * 2;
			const tc = c + dc * 2;
			if (!inBounds(tr, tc)) continue;
			if (isEnemyPiece(board[mr][mc], side) && board[tr][tc] === 0) {
				captures.push({
					from: { r, c },
					to: { r: tr, c: tc },
					captured: { r: mr, c: mc }
				});
			}
		}
	} else {
		for (const [dr, dc] of dirs) {
			let cr = r + dr;
			let cc = c + dc;
			let foundEnemy = null;

			while (inBounds(cr, cc)) {
				const cellVal = board[cr][cc];
				if (cellVal === 0) {
					if (foundEnemy) {
						captures.push({
							from: { r, c },
							to: { r: cr, c: cc },
							captured: { ...foundEnemy }
						});
					}
				} else if (isPlayerPiece(cellVal, side)) {
					break;
				} else if (isEnemyPiece(cellVal, side)) {
					if (foundEnemy) break;
					foundEnemy = { r: cr, c: cc };
				}
				cr += dr;
				cc += dc;
			}
		}
	}

	return captures;
}

function getSimpleMovesFromPos(board, r, c, side) {
	const piece = board[r][c];
	if (!isPlayerPiece(piece, side)) return [];

	const isKing = isKingPiece(piece);
	const moves = [];

	if (!isKing) {
		const forwardDirs =
			side === "p1"
				? [
						[-1, -1],
						[-1, 1]
				  ]
				: [
						[1, -1],
						[1, 1]
				  ];
		for (const [dr, dc] of forwardDirs) {
			const tr = r + dr;
			const tc = c + dc;
			if (inBounds(tr, tc) && board[tr][tc] === 0) {
				moves.push({
					from: { r, c },
					to: { r: tr, c: tc },
					captured: null
				});
			}
		}
	} else {
		const dirs = [
			[-1, -1],
			[-1, 1],
			[1, -1],
			[1, 1]
		];
		for (const [dr, dc] of dirs) {
			let tr = r + dr;
			let tc = c + dc;
			while (inBounds(tr, tc) && board[tr][tc] === 0) {
				moves.push({
					from: { r, c },
					to: { r: tr, c: tc },
					captured: null
				});
				tr += dr;
				tc += dc;
			}
		}
	}

	return moves;
}

function getAllValidMoves(board, side) {
	const allCaptures = [];
	const allSimple = [];

	for (let r = 0; r < BOARD_SIZE_CELLS; r++) {
		for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
			if (!isPlayerPiece(board[r][c], side)) continue;
			allCaptures.push(...getCapturesFromPos(board, r, c, side));
			allSimple.push(...getSimpleMovesFromPos(board, r, c, side));
		}
	}

	return allCaptures.length > 0 ? allCaptures : allSimple;
}

function parseCoord(token) {
	const clean = String(token || "")
		.toUpperCase()
		.replace(/[^A-J0-9]/g, "");
	const match = clean.match(/^([A-J])(10|[1-9])$/);
	if (!match) return null;
	const c = COLS.indexOf(match[1]);
	const rowNum = Number(match[2]);
	const r = BOARD_SIZE_CELLS - rowNum;
	if (c < 0 || r < 0 || r >= BOARD_SIZE_CELLS) return null;
	return { r, c };
}

function formatCoord(pos) {
	if (!pos) return "";
	return `${COLS[pos.c]}${BOARD_SIZE_CELLS - pos.r}`;
}

function parseMoveInput(body) {
	const parts = String(body || "")
		.toUpperCase()
		.match(/\b[A-J](?:10|[1-9])\b/g);
	if (!parts || parts.length < 2) return null;
	const from = parseCoord(parts[0]);
	const to = parseCoord(parts[1]);
	if (!from || !to) return null;
	return { from, to };
}

function applySingleMove(board, move, side) {
	const next = cloneBoard(board);
	let piece = next[move.from.r][move.from.c];
	next[move.from.r][move.from.c] = 0;

	if (move.captured) {
		next[move.captured.r][move.captured.c] = 0;
	}

	if (side === "p1" && move.to.r === 0 && piece === 1) {
		piece = 2;
	} else if (side === "p2" && move.to.r === BOARD_SIZE_CELLS - 1 && piece === -1) {
		piece = -2;
	}

	next[move.to.r][move.to.c] = piece;
	return next;
}

function applyFullTurnMove(board, chosenMove, side) {
	let currentBoard = applySingleMove(board, chosenMove, side);
	let currentPos = { ...chosenMove.to };
	let totalCaptures = chosenMove.captured ? 1 : 0;
	const pathCoords = [formatCoord(chosenMove.from), formatCoord(chosenMove.to)];

	if (chosenMove.captured) {
		while (true) {
			const chain = getCapturesFromPos(currentBoard, currentPos.r, currentPos.c, side);
			if (chain.length === 0) break;
			const nextStep = chain[Math.floor(Math.random() * chain.length)];
			currentBoard = applySingleMove(currentBoard, nextStep, side);
			currentPos = { ...nextStep.to };
			totalCaptures += 1;
			pathCoords.push(formatCoord(nextStep.to));
		}
	}

	return {
		board: currentBoard,
		from: chosenMove.from,
		to: currentPos,
		totalCaptures,
		notation: pathCoords.join(" -> ")
	};
}

function countPieces(board) {
	let p1Count = 0;
	let p2Count = 0;
	for (let r = 0; r < BOARD_SIZE_CELLS; r++) {
		for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
			const v = board[r][c];
			if (v > 0) p1Count += 1;
			if (v < 0) p2Count += 1;
		}
	}
	return { p1Count, p2Count };
}

function chooseBotMove(board) {
	const moves = getAllValidMoves(board, "p2");
	if (moves.length === 0) return null;
	const captures = moves.filter((m) => Boolean(m.captured));
	if (captures.length > 0) {
		return captures[Math.floor(Math.random() * captures.length)];
	}
	return moves[Math.floor(Math.random() * moves.length)];
}

async function fetchAvatarSafe(uid, usersData) {
	if (!uid) return null;
	try {
		let url = null;
		if (typeof usersData?.getAvatarUrl === "function") {
			url = await usersData.getAvatarUrl(String(uid)).catch(() => null);
		}
		if (!url) {
			url = `https://graph.facebook.com/${String(uid)}/picture?width=256&height=256&access_token=${FB_TOKEN}`;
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

function drawAvatarChip(ctx, avatarImg, x, y, label, active) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, 28, 0, Math.PI * 2);
	ctx.fillStyle = "#0f172a";
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.strokeStyle = active ? "#38bdf8" : "#475569";
	ctx.stroke();

	if (avatarImg) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y, 25, 0, Math.PI * 2);
		ctx.closePath();
		ctx.clip();
		ctx.drawImage(avatarImg, x - 25, y - 25, 50, 50);
		ctx.restore();
	}

	ctx.font = "bold 11px Sans";
	ctx.fillStyle = active ? "#7dd3fc" : "#cbd5e1";
	ctx.textAlign = "center";
	ctx.fillText(label, x, y + 43);
	ctx.restore();
}

async function renderCheckersCanvas({ board, turn, currentTurn, p1, p2, lastMove, bannerText }) {
	const w = 860;
	const h = 560;
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext("2d");

	const bg = ctx.createLinearGradient(0, 0, 0, h);
	bg.addColorStop(0, "#050a18");
	bg.addColorStop(0.5, "#0f172a");
	bg.addColorStop(1, "#060913");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, w, h);

	const { p1Count, p2Count } = countPieces(board);

	ctx.fillStyle = "rgba(2, 6, 23, 0.9)";
	drawRoundedRect(ctx, 22, 14, w - 44, 44, 10);
	ctx.fill();
	ctx.strokeStyle = "#38bdf8";
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.font = "bold 15px Sans";
	ctx.fillStyle = "#f8fafc";
	ctx.textAlign = "left";
	ctx.fillText(`DAMES 10×10 • TOUR ${turn}`, 40, 42);

	ctx.textAlign = "center";
	ctx.fillStyle = "#38bdf8";
	ctx.fillText(
		`P1 (${p1.name}) : ${p1Count}  |  ${p2.name} : ${p2Count}`,
		w / 2,
		42
	);

	ctx.textAlign = "right";
	ctx.fillStyle = "#facc15";
	ctx.fillText(
		currentTurn === "p1" ? `TOUR DE ${p1.name}` : `TOUR DE ${p2.name}`,
		w - 40,
		42
	);

	const boardSize = 420;
	const cell = boardSize / BOARD_SIZE_CELLS;
	const bx = Math.round((w - boardSize) / 2);
	const by = 72;

	ctx.strokeStyle = "#38bdf8";
	ctx.lineWidth = 3;
	drawRoundedRect(ctx, bx - 6, by - 6, boardSize + 12, boardSize + 12, 8);
	ctx.stroke();

	for (let r = 0; r < BOARD_SIZE_CELLS; r++) {
		for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
			const x = bx + c * cell;
			const y = by + r * cell;
			const dark = (r + c) % 2 === 1;

			ctx.fillStyle = dark ? "#1e293b" : "#e2e8f0";
			ctx.fillRect(x, y, cell, cell);

			if (
				lastMove &&
				((lastMove.from.r === r && lastMove.from.c === c) ||
					(lastMove.to.r === r && lastMove.to.c === c))
			) {
				ctx.fillStyle = "rgba(250, 204, 21, 0.28)";
				ctx.fillRect(x, y, cell, cell);
			}

			const val = board[r][c];
			if (val !== 0) {
				const isP1 = val > 0;
				const isKing = Math.abs(val) === 2;
				const cx = x + cell / 2;
				const cy = y + cell / 2;
				const rad = cell * 0.36;

				ctx.save();
				ctx.shadowColor = isP1
					? "rgba(56, 189, 248, 0.55)"
					: "rgba(244, 63, 94, 0.55)";
				ctx.shadowBlur = 8;
				ctx.beginPath();
				ctx.arc(cx, cy, rad, 0, Math.PI * 2);
				ctx.fillStyle = isP1 ? "#0284c7" : "#e11d48";
				ctx.fill();
				ctx.lineWidth = 2.2;
				ctx.strokeStyle = isKing ? "#facc15" : "#ffffff";
				ctx.stroke();

				if (isKing) {
					ctx.shadowBlur = 0;
					ctx.font = "bold 14px Sans";
					ctx.fillStyle = "#fde047";
					ctx.textAlign = "center";
					ctx.fillText("♛", cx, cy + 5);
				}
				ctx.restore();
			}
		}
	}

	ctx.font = "bold 11px Sans";
	ctx.fillStyle = "#94a3b8";
	ctx.textAlign = "center";
	for (let c = 0; c < BOARD_SIZE_CELLS; c++) {
		const cx = bx + c * cell + cell / 2;
		ctx.fillText(COLS[c], cx, by + boardSize + 16);
	}
	ctx.textAlign = "right";
	for (let r = 0; r < BOARD_SIZE_CELLS; r++) {
		const cy = by + r * cell + cell / 2 + 4;
		ctx.fillText(String(BOARD_SIZE_CELLS - r), bx - 10, cy);
	}

	drawAvatarChip(ctx, p1.avatarImg, 84, 245, "P1 (BLEU)", currentTurn === "p1");
	drawAvatarChip(
		ctx,
		p2.avatarImg,
		w - 84,
		245,
		p2.isBot ? "BOT (ROUGE)" : "P2 (ROUGE)",
		currentTurn === "p2"
	);

	ctx.fillStyle = "rgba(2, 6, 23, 0.9)";
	drawRoundedRect(ctx, 22, 514, w - 44, 34, 8);
	ctx.fill();
	ctx.font = "bold 13px Sans";
	ctx.fillStyle = "#f8fafc";
	ctx.textAlign = "center";
	ctx.fillText(
		String(bannerText || "Ex : B4 C5 pour déplacer (A1 à J10) — Tape FIN pour arrêter.").slice(
			0,
			106
		),
		w / 2,
		536
	);

	const cacheDir = path.join(__dirname, "cache");
	if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

	const filePath = path.join(
		cacheDir,
		`dames10_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`
	);
	await fs.promises.writeFile(filePath, canvas.toBuffer("image/png"));
	return filePath;
		}
async function saveCheckersStats(usersData, userID, won, coinsEarned) {
	if (!userID || !usersData) return;
	const u = await usersData.get(String(userID)).catch(() => null);
	const data = { ...(u?.data || {}) };
	data.damesWins = Number(data.damesWins || 0) + (won ? 1 : 0);
	data.damesPoints = Number(data.damesPoints || 0) + (won ? 120 : 25);
	data.damesCoins = Number(data.damesCoins || 0) + coinsEarned;
	await usersData.set(String(userID), { data });
}

async function showCheckersTop({ api, event, usersData }) {
	try {
		const all = typeof usersData?.getAll === "function" ? await usersData.getAll() : [];
		const list = Array.isArray(all) ? all : Object.values(all || {});
		const ranked = list
			.map((u) => ({
				name: u.name || "Joueur",
				wins: Number(u?.data?.damesWins || 0),
				points: Number(u?.data?.damesPoints || 0),
				coins: Number(u?.data?.damesCoins || 0)
			}))
			.filter((p) => p.wins > 0 || p.points > 0 || p.coins > 0)
			.sort((a, b) => b.wins - a.wins || b.points - a.points || b.coins - a.coins)
			.slice(0, 10);

		if (ranked.length === 0) {
			return api.sendMessage(
				"♟️ **DAMES TOP**\nAucun score enregistré pour l'instant. Lance `dames` !",
				event.threadID,
				event.messageID
			);
		}

		const medals = ["🥇", "🥈", "🥉"];
		const lines = ranked.map((p, i) => {
			const badge = medals[i] || `#${i + 1}`;
			return `${badge} **${p.name}** — ${p.wins} victoires | ${p.points} pts | ${p.coins.toLocaleString("fr-FR")} coins`;
		});

		return api.sendMessage(
			`♟️ **CLASSEMENT DAMES TOP**\n\n${lines.join("\n")}`,
			event.threadID,
			event.messageID
		);
	} catch (err) {
		console.error("DAMES TOP ERROR:", err);
		return api.sendMessage(
			"❌ Impossible de charger le classement dames top.",
			event.threadID,
			event.messageID
		);
	}
}

async function sendBoardMessage({ api, event, attachmentPath, text, replyState }) {
	const msg = {
		body: text,
		attachment: fs.createReadStream(attachmentPath)
	};
	return new Promise((resolve, reject) => {
		api.sendMessage(
			msg,
			event.threadID,
			async (err, info) => {
				fs.promises.unlink(attachmentPath).catch(() => {});
				if (err) return reject(err);
				if (replyState && global.GoatBot?.onReply && info?.messageID) {
					global.GoatBot.onReply.set(info.messageID, {
						commandName: module.exports.config.name,
						messageID: info.messageID,
						author: event.senderID,
						...replyState
					});
				}
				resolve(info);
			},
			event.messageID
		);
	});
}

module.exports = {
	config: {
		name: "dames",
		aliases: ["checkers", "dames10"],
		version: "1.0.0",
		author: "Assistant",
		countDown: 3,
		role: 0,
		description: "Jeu de dames 10x10 contre le bot avec classement",
		category: "jeux",
		guide: {
			fr: "   {pn} [1-24] : démarre une partie (20 pions par défaut)\n   {pn} top : affiche le classement"
		}
	},

	onStart: async function ({ api, event, args, usersData }) {
		if (args[0] && args[0].toLowerCase() === "top") {
			return showCheckersTop({ api, event, usersData });
		}

		const pieceCount = args[0] ? Number(args[0]) : 20;
		const { board, actualCount } = createBoardWithPieces(pieceCount);

		const p1User = await usersData?.get(String(event.senderID)).catch(() => null);
		const p1 = {
			id: String(event.senderID),
			name: p1User?.name || "Joueur 1",
			isBot: false,
			avatarImg: await fetchAvatarSafe(event.senderID, usersData)
		};

		const botId = api.getCurrentUserID ? api.getCurrentUserID() : null;
		const p2 = {
			id: botId ? String(botId) : "bot",
			name: "BOT",
			isBot: true,
			avatarImg: botId ? await fetchAvatarSafe(botId, usersData) : null
		};

		const imgPath = await renderCheckersCanvas({
			board,
			turn: 1,
			currentTurn: "p1",
			p1,
			p2,
			lastMove: null,
			bannerText: `Partie lancée (${actualCount} pions). Réponds ex : B4 C5 ou FIN.`
		});

		await sendBoardMessage({
			api,
			event,
			attachmentPath: imgPath,
			text: `♟️ **DAMES 10×10** (${actualCount} pions/joueur)\nTour 1 — À toi de jouer (**${p1.name}**). Réponds à ce message avec un coup (ex: \`B4 C5\`) ou \`FIN\`.`,
			replyState: {
				board,
				turn: 1,
				p1,
				p2,
				lastMove: null
			}
		});
	},

	onReply: async function ({ api, event, Reply, usersData }) {
		if (String(event.senderID) !== String(Reply.author)) return;

		const raw = String(event.body || "").trim();
		if (/^fin$/i.test(raw)) {
			if (global.GoatBot?.onReply) {
				global.GoatBot.onReply.delete(Reply.messageID);
			}
			return api.sendMessage("🛑 Partie de dames arrêtée.", event.threadID, event.messageID);
		}

		const parsed = parseMoveInput(raw);
		if (!parsed) {
			return api.sendMessage(
				"⚠️ Format invalide. Réponds avec deux cases de `A1` à `J10` (ex: `B4 C5`) ou `FIN`.",
				event.threadID,
				event.messageID
			);
		}

		let board = cloneBoard(Reply.board);
		let turn = Number(Reply.turn || 1);
		const { p1, p2 } = Reply;

		const validMoves = getAllValidMoves(board, "p1");
		const mustCapture = validMoves.some((m) => Boolean(m.captured));
		const chosen = validMoves.find(
			(m) =>
				m.from.r === parsed.from.r &&
				m.from.c === parsed.from.c &&
				m.to.r === parsed.to.r &&
				m.to.c === parsed.to.c
		);

		if (!chosen) {
			return api.sendMessage(
				mustCapture
					? "❌ Une **prise est obligatoire** ce tour-ci. Choisis un coup de capture valide."
					: "❌ Coup non autorisé sur ce plateau.",
				event.threadID,
				event.messageID
			);
		}

		const p1Result = applyFullTurnMove(board, chosen, "p1");
		board = p1Result.board;
		let lastMove = { from: p1Result.from, to: p1Result.to };

		const afterP1Counts = countPieces(board);
		const botPossibleMovesAfterP1 = getAllValidMoves(board, "p2");

		if (afterP1Counts.p2Count === 0 || botPossibleMovesAfterP1.length === 0) {
			await saveCheckersStats(usersData, p1.id, true, WIN_COINS);
			const endImg = await renderCheckersCanvas({
				board,
				turn,
				currentTurn: "p1",
				p1,
				p2,
				lastMove,
				bannerText: `Victoire de ${p1.name} ! +${WIN_COINS} coins, +${WIN_EXP} EXP.`
			});
			return sendBoardMessage({
				api,
				event,
				attachmentPath: endImg,
				text: `🏆 **Victoire de ${p1.name} !** Coup : \`${p1Result.notation}\`\nRécompenses : +${WIN_COINS.toLocaleString("fr-FR")} coins & +${WIN_EXP} EXP.`
			});
		}

		const botChosen = chooseBotMove(board);
		let botNotation = "";
		if (botChosen) {
			const p2Result = applyFullTurnMove(board, botChosen, "p2");
			board = p2Result.board;
			lastMove = { from: p2Result.from, to: p2Result.to };
			botNotation = p2Result.notation;
		}

		turn += 1;
		const afterBotCounts = countPieces(board);
		const p1PossibleMoves = getAllValidMoves(board, "p1");

		if (afterBotCounts.p1Count === 0 || p1PossibleMoves.length === 0) {
			await saveCheckersStats(usersData, p1.id, false, 150);
			const loseImg = await renderCheckersCanvas({
				board,
				turn,
				currentTurn: "p2",
				p1,
				p2,
				lastMove,
				bannerText: `Victoire de ${p2.name}. Réessaie avec la commande dames !`
			});
			return sendBoardMessage({
				api,
				event,
				attachmentPath: loseImg,
				text: `💀 **${p2.name} remporte la partie.** Dernier coup du bot : \`${botNotation}\`.`
			});
		}

		const nextImg = await renderCheckersCanvas({
			board,
			turn,
			currentTurn: "p1",
			p1,
			p2,
			lastMove,
			bannerText: `P1 : ${p1Result.notation} | BOT : ${botNotation}`
		});

		await sendBoardMessage({
			api,
			event,
			attachmentPath: nextImg,
			text: `♟️ **Tour ${turn}** — Ton coup : \`${p1Result.notation}\` | BOT : \`${botNotation}\`\nÀ toi de jouer (**${p1.name}**).`,
			replyState: {
				board,
				turn,
				p1,
				p2,
				lastMove
			}
		});
	}
};
																  
