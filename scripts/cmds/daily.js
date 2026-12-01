
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "daily",
		aliases: ["quotidien", "bonus"],
		version: "3.0",
		author: "Pedro",
		countDown: 5,
		role: 0,
		description: "Récupérer sa récompense quotidienne",
		category: "game",
		guide: {
			fr: "{pn} : Récupérer ton cadeau\n{pn} info : Voir les récompenses"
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
		usersData,
		getLang
	}) {
		try {
			// CONFIGURATION DES RECOMPENSES
			const coinBase = 1000000;
			const maxBonusCoin = 2500000;
			const bonusChance = 0.25;
			const streakBonusStep = 0.05;
			const maxBonusChance = 0.75;
			const expBase = 500;

			// COOLDOWN DE 12 HEURES
			const cooldown = 12 * 60 * 60 * 1000;

			// SERIE CONSERVEE PENDANT 24 HEURES
			const streakWindow = 24 * 60 * 60 * 1000;

			const moneyFormat = n =>
				Number(n).toLocaleString("fr-FR");

			const getEffectiveBonusChance = streak => {
				return Math.min(
					bonusChance +
					Math.max(0, streak - 1) * streakBonusStep,
					maxBonusChance
				);
			};

			// INFORMATIONS DAILY
			if (args[0] === "info") {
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
					"┃ ⏰ Cooldown : 12 heures\n" +
					"┃ 🌍 Fuseau : Kinshasa\n" +
					"┃\n" +
					"╰━━━━━━━━━━━━━━━━━━━━━━━━╯";

				return message.reply(msg);
			}

			const { senderID } = event;
			const userData = await usersData.get(senderID);

			const now = moment.tz("Africa/Kinshasa").valueOf();

			const lastGet = userData.data?.lastTimeGetReward;

			// VERIFICATION DU COOLDOWN
			if (
				typeof lastGet === "number" &&
				now - lastGet < cooldown
			) {
				const nextTime = moment
					.tz(lastGet + cooldown, "Africa/Kinshasa")
					.format("DD/MM/YYYY à HH:mm:ss");

				return message.reply(
					getLang("alreadyReceived", nextTime)
				);
			}

			// CALCUL DE LA SERIE
			let nextStreak = 1;

			if (
				typeof lastGet === "number" &&
				now - lastGet <= streakWindow
			) {
				nextStreak =
					(userData.data?.dailyStreak || 0) + 1;
			}

			// CALCUL DE LA PRIME
			const currentChance =
				getEffectiveBonusChance(nextStreak);

			let getCoin = coinBase;
			let isBonus = false;

			if (Math.random() < currentChance) {
				isBonus = true;

				const rawCoin =
					coinBase +
					Math.random() * (maxBonusCoin - coinBase);

				getCoin = Math.round(rawCoin / 10000) * 10000;
				getCoin = Math.min(getCoin, maxBonusCoin);
			}

			const getExp = expBase;

			// SAUVEGARDE DES DONNEES
			const userDataInfo = userData.data || {};

			userDataInfo.lastTimeGetReward = now;
			userDataInfo.dailyStreak = nextStreak;

			await usersData.set(senderID, {
				money: Number(userData.money || 0) + getCoin,
				exp: Number(userData.exp || 0) + getExp,
				data: userDataInfo
			});

			// MESSAGE FINAL
			const chancePercent =
				Math.round(currentChance * 100);

			const replyText = isBonus
				? getLang(
					"receivedBonus",
					moneyFormat(getCoin),
					moneyFormat(getExp),
					nextStreak,
					chancePercent
				)
				: getLang(
					"received",
					moneyFormat(getCoin),
					moneyFormat(getExp),
					nextStreak,
					chancePercent
				);

			return message.reply(replyText);

		} catch (error) {
			console.error("DAILY ERROR:", error);

			return message.reply(
				"❌ Une erreur est survenue pendant la récupération du DAILY."
			);
		}
	}
};
					
