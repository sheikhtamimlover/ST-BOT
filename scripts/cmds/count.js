
const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");
const os = require("os");

const TIME_ZONE = "Africa/Kinshasa";
const PER_PAGE = 12;

function getToday() {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: TIME_ZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date());
}

function rounded(ctx, x, y, w, h, r, color) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
	ctx.fillStyle = color;
	ctx.fill();
}

function drawText(ctx, text, x, y, maxWidth) {
	text = String(text || "");
	while (text.length > 2 && ctx.measureText(text).width > maxWidth) {
		text = text.slice(0, -1);
	}
	if (text.length < String(text).length) text += "...";
	ctx.fillText(text, x, y);
}

function createLeaderboard(data, page, totalPages, date, totalMessages, totalMembers) {
	const W = 1100;
	const HEADER = 370;
	const ROW = 84;
	const FOOTER = 100;
	const H = HEADER + data.length * ROW + FOOTER;

	const canvas = createCanvas(W, H);
	const ctx = canvas.getContext("2d");

	// BACKGROUND
	const bg = ctx.createLinearGradient(0, 0, W, H);
	bg.addColorStop(0, "#10071F");
	bg.addColorStop(0.45, "#271044");
	bg.addColorStop(1, "#090511");

	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, W, H);

	// LIGHT EFFECTS
	const glow = ctx.createRadialGradient(850, 100, 10, 850, 100, 500);
	glow.addColorStop(0, "rgba(166,75,255,0.28)");
	glow.addColorStop(1, "rgba(166,75,255,0)");

	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, W, H);

	// HEADER
	rounded(ctx, 35, 30, 1030, 265, 30, "rgba(255,255,255,0.055)");

	ctx.textAlign = "center";
	ctx.fillStyle = "#C38BFF";
	ctx.font = "bold 23px Arial";
	ctx.fillText("✦  GROUP STATISTICS  ✦", W / 2, 78);

	ctx.fillStyle = "#FFFFFF";
	ctx.font = "bold 49px Arial";
	ctx.fillText("DAILY RANKING", W / 2, 145);

	ctx.fillStyle = "#D5B5FF";
	ctx.font = "25px Arial";
	ctx.fillText("CLASSEMENT DES MEMBRES", W / 2, 190);

	ctx.fillStyle = "#A995BE";
	ctx.font = "20px Arial";
	ctx.fillText(`📅 ${date}`, W / 2, 232);

	// STATISTICS CARDS
	const cards = [
		{ x: 55, label: "TOTAL MEMBRES", value: totalMembers },
		{ x: 390, label: "MESSAGES DU JOUR", value: totalMessages },
		{ x: 725, label: "PAGE ACTUELLE", value: `${page}/${totalPages}` }
	];

	for (const card of cards) {
		rounded(ctx, card.x, 315, 320, 95, 18, "rgba(177,105,255,0.13)");

		ctx.textAlign = "center";
		ctx.fillStyle = "#BFA0E8";
		ctx.font = "bold 17px Arial";
		ctx.fillText(card.label, card.x + 160, 350);

		ctx.fillStyle = "#FFFFFF";
		ctx.font = "bold 31px Arial";
		ctx.fillText(String(card.value), card.x + 160, 390);
	}

	// LIST HEADER
	let y = 445;

	ctx.textAlign = "left";
	ctx.fillStyle = "#A98ACB";
	ctx.font = "bold 17px Arial";
	ctx.fillText("RANG", 75, y);
	ctx.fillText("MEMBRE", 200, y);
	ctx.textAlign = "right";
	ctx.fillText("ACTIVITÉ", 1015, y);

	y += 22;

	const maxCount = Math.max(1, ...data.map(u => u.count));

	// MEMBERS
	data.forEach((user, index) => {
		const rank = user.stt;
		const top = rank <= 3;

		rounded(
			ctx,
			55,
			y,
			990,
			70,
			15,
			top
				? "rgba(185,125,255,0.16)"
				: "rgba(255,255,255,0.055)"
		);

		// RANK BADGE
		let rankColor = "#BDA0DE";
		let medal = "";

		if (rank === 1) {
			rankColor = "#FFD45C";
			medal = "👑";
		}
		else if (rank === 2) {
			rankColor = "#DDE7F5";
			medal = "🥈";
		}
		else if (rank === 3) {
			rankColor = "#DFA16E";
			medal = "🥉";
		}

		ctx.textAlign = "left";
		ctx.fillStyle = rankColor;
		ctx.font = "bold 25px Arial";
		ctx.fillText(`#${rank}`, 80, y + 43);

		if (medal) {
			ctx.font = "22px Arial";
			ctx.fillText(medal, 140, y + 42);
		}

		// NAME
		ctx.fillStyle = "#FFFFFF";
		ctx.font = "bold 22px Arial";
		drawText(ctx, user.name, 205, y + 31, 430);

		// PROGRESS BAR
		const barX = 660;
		const barY = y + 24;
		const barW = 185;
		const barH = 12;

		rounded(ctx, barX, barY, barW, barH, 6, "rgba(255,255,255,0.12)");

		if (user.count > 0) {
			const progress = Math.max(8, (user.count / maxCount) * barW);

			const barGradient = ctx.createLinearGradient(barX, 0, barX + barW, 0);
			barGradient.addColorStop(0, "#8E42FF");
			barGradient.addColorStop(1, "#D4A1FF");

			rounded(ctx, barX, barY, progress, barH, 6, barGradient);
		}

		// MESSAGE COUNT
		ctx.textAlign = "right";
		ctx.fillStyle = "#E2C9FF";
		ctx.font = "bold 21px Arial";
		ctx.fillText(`${user.count} msg`, 1015, y + 45);

		y += ROW;
	});

	// FOOTER
	ctx.textAlign = "center";
	ctx.fillStyle = "#B99BD9";
	ctx.font = "bold 19px Arial";
	ctx.fillText(
		"THE EDITORS  •  DAILY GROUP RANKING",
		W / 2,
		H - 55
	);

	ctx.fillStyle = "#76628C";
	ctx.font = "16px Arial";
	ctx.fillText(
		"Classement actualisé automatiquement chaque jour",
		W / 2,
		H - 25
	);

	return canvas.toBuffer("image/png");
}

module.exports = {
	config: {
		name: "count",
		version: "3.0",
		author: "国︱PEDRI ぐ條",
		countDown: 5,
		role: 0,
		description: "Classement journalier des membres en images Canvas",
		category: "box chat",
		guide: {
			en: "{pn}: Première page du classement\n{pn} 2: Deuxième page\n{pn} all: Toutes les pages"
		}
	},

	onStart: async function ({ args, threadsData, message, event, api }) {
		try {
			const { threadID } = event;
			const today = getToday();

			const threadData = await threadsData.get(threadID);
			const members = threadData.members || [];

			const info = await api.getThreadInfo(threadID);
			const participantIDs = info.participantIDs || [];

			let ranking = members
				.filter(u => participantIDs.includes(u.userID))
				.map(u => ({
					uid: u.userID,
					name: u.name || `UID: ${u.userID}`,
					count: u.dailyDate === today ? (u.dailyCount || 0) : 0
				}));

			// ADD MISSING MEMBERS
			for (const uid of participantIDs) {
				if (!ranking.some(u => u.uid == uid)) {
					ranking.push({
						uid,
						name: `UID: ${uid}`,
						count: 0
					});
				}
			}

			// SORT RANKING
			ranking.sort((a, b) =>
				b.count - a.count || a.name.localeCompare(b.name)
			);

			ranking.forEach((u, i) => {
				u.stt = i + 1;
			});

			const totalMembers = ranking.length;
			const totalMessages = ranking.reduce((sum, u) => sum + u.count, 0);

			const totalPages = Math.max(
				1,
				Math.ceil(totalMembers / PER_PAGE)
			);

			const requested = (args[0] || "1").toLowerCase();

			let pages = [];

			if (requested === "all") {
				for (let i = 1; i <= totalPages; i++) {
					pages.push(i);
				}
			}
			else {
				const page = parseInt(requested);

				if (
					isNaN(page) ||
					page < 1 ||
					page > totalPages
				) {
					return message.reply(
						`❌ Page invalide ! Pages disponibles : 1 à ${totalPages}`
					);
				}

				pages.push(page);
			}

			// SEND REAL PNG FILES
			for (const page of pages) {
				const start = (page - 1) * PER_PAGE;
				const pageData = ranking.slice(start, start + PER_PAGE);

				const image = createLeaderboard(
					pageData,
					page,
					totalPages,
					today,
					totalMessages,
					totalMembers
				);

				const filePath = path.join(
					os.tmpdir(),
					`count_${threadID}_${Date.now()}_${page}.png`
				);

				await fs.promises.writeFile(filePath, image);

				const attachment = fs.createReadStream(filePath);

				attachment.once("close", () => {
					fs.promises.unlink(filePath).catch(() => {});
				});

				try {
					await message.reply({
						body: `🏆 CLASSEMENT JOURNALIER • PAGE ${page}/${totalPages}`,
						attachment
					});
				}
				catch (err) {
					attachment.destroy();
					await fs.promises.unlink(filePath).catch(() => {});
					throw err;
				}
			}
		}
		catch (err) {
			console.error("[COUNT ERROR]", err);
			message.reply(
				"❌ Erreur pendant la création ou l'envoi du classement Canvas."
			);
		}
	},

	onChat: async function ({ usersData, threadsData, event }) {
		const { senderID, threadID } = event;
		const today = getToday();

		const members = await threadsData.get(threadID, "members") || [];

		let user = members.find(u => u.userID == senderID);

		if (!user) {
			user = {
				userID: senderID,
				name: await usersData.getName(senderID),
				nickname: null,
				inGroup: true,
				count: 0,
				dailyCount: 0,
				dailyDate: today
			};

			members.push(user);
		}

		// DAILY RESET
		if (user.dailyDate !== today) {
			user.dailyDate = today;
			user.dailyCount = 0;
		}

		user.dailyCount = (user.dailyCount || 0) + 1;
		user.count = (user.count || 0) + 1;

		await threadsData.set(threadID, members, "members");
	}
};
														 
