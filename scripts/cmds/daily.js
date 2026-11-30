const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "daily",
		version: "1.6",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Nhận quà hàng ngày",
			en: "Receive daily gift"
		},
		category: "game",
		guide: {
			vi: "   {pn}: Nhận quà hàng ngày"
				+ "\n   {pn} info: Xem thông tin quà hàng ngày",
			en: "   {pn}"
				+ "\n   {pn} info: View daily gift information"
		},
		envConfig: {
			rewardFirstDay: {
				coin: 1000000,         // Montant de base (1 000 000 $)
				maxBonusCoin: 2500000, // Plafond maximum avec prime (2 500 000 $)
				bonusChance: 0.25,     // Chance de base d'avoir une prime (25%)
				streakBonusStep: 0.05, // +5% de chance de prime par jour de série
				maxBonusChance: 0.75,  // Plafond max de chance de prime (75%)
				exp: 500               // EXP fixe chaque jour
			}
		}
	},

	langs: {
		vi: {
			monday: "Thứ 2",
			tuesday: "Thứ 3",
			wednesday: "Thứ 4",
			thursday: "Thứ 5",
			friday: "Thứ 6",
			saturday: "Thứ 7",
			sunday: "Chủ nhật",
			alreadyReceived: "Bạn đã nhận quà rồi. Vui lòng quay lại lúc %1 (giờ Kinshasa)",
			received: "Bạn đã nhận được %1$ và %2 exp (Chuỗi: %3 ngày)",
			receivedBonus: "🔥 Tiền thưởng! Bạn đã nhận được %1$ và %2 exp (Chuỗi: %3 ngày)"
		},
		en: {
			monday: "Monday",
			tuesday: "Tuesday",
			wednesday: "Wednesday",
			thursday: "Thursday",
			friday: "Friday",
			saturday: "Saturday",
			sunday: "Sunday",
			alreadyReceived: "Tu as déjà récupéré ton daily ! Reviens le %1 (heure de Kinshasa).",
			received: "Tu as reçu %1$ et %2 exp (Série : %3 j | Chance prime : %4%).",
			receivedBonus: "🔥 PRIME ! Tu as eu de la chance et reçu %1$ et %2 exp (Série : %3 j | Chance prime : %4%) !"
		}
	},

	onStart: async function ({ args, message, event, envCommands, usersData, commandName, getLang }) {
		const reward = envCommands[commandName]?.rewardFirstDay || {};
		const coinBase = reward.coin ?? 1000000;
		const maxBonusCoin = reward.maxBonusCoin ?? 2500000;
		const bonusChance = reward.bonusChance ?? 0.25;
		const streakBonusStep = reward.streakBonusStep ?? 0.05;
		const maxBonusChance = reward.maxBonusChance ?? 0.75;
		const expBase = reward.exp ?? 500;

		const getEffectiveBonusChance = (streak) => {
			const rawChance = bonusChance + Math.max(0, streak - 1) * streakBonusStep;
			return Math.min(rawChance, maxBonusChance);
		};

		const calcReward = (currentChance) => {
			let getCoin = coinBase;
			let isBonus = false;

			if (Math.random() < currentChance && maxBonusCoin > coinBase) {
				isBonus = true;
				const minExtra = 100000;
				const maxTotal = Math.max(coinBase + minExtra, maxBonusCoin);
				const rawCoin = coinBase + Math.random() * (maxTotal - coinBase);
				getCoin = Math.round(rawCoin / 10000) * 10000;
			}

			return { getCoin, getExp: expBase, isBonus };
		};

		if (args[0] == "info") {
			let msg = `Base : ${coinBase.toLocaleString("en-US")}$ | Prime max : ${maxBonusCoin.toLocaleString("en-US")}$\n`;
			msg += `Chance prime : ${Math.round(bonusChance * 100)}% (+${Math.round(streakBonusStep * 100)}%/j, max ${Math.round(maxBonusChance * 100)}%)\n\n`;
			const days = [
				getLang("monday"),
				getLang("tuesday"),
				getLang("wednesday"),
				getLang("thursday"),
				getLang("friday"),
				getLang("saturday"),
				getLang("sunday")
			];

			for (let i = 0; i < 7; i++) {
				msg += `${days[i]}: ${coinBase.toLocaleString("en-US")}$ (jusqu'à ${maxBonusCoin.toLocaleString("en-US")}$) , ${expBase.toLocaleString("en-US")} exp\n`;
			}
			return message.reply(msg);
		}

		const { senderID } = event;
		const userData = await usersData.get(senderID);

		const now = moment.tz("Africa/Kinshasa").valueOf();
		const cooldown = 24 * 60 * 60 * 1000; // 24 heures
		const streakWindow = 48 * 60 * 60 * 1000; // 48 heures max pour garder la série
		const lastGet = userData.data.lastTimeGetReward;

		if (typeof lastGet === "number" && (now - lastGet) < cooldown) {
			const nextTime = moment.tz(lastGet + cooldown, "Africa/Kinshasa").format("DD/MM/YYYY à HH:mm:ss");
			return message.reply(getLang("alreadyReceived", nextTime));
		}

		let nextStreak = 1;
		if (typeof lastGet === "number" && (now - lastGet) <= streakWindow) {
			nextStreak = (userData.data.dailyStreak || 0) + 1;
		}

		const currentChance = getEffectiveBonusChance(nextStreak);
		const { getCoin, getExp, isBonus } = calcReward(currentChance);

		userData.data.lastTimeGetReward = now;
		userData.data.dailyStreak = nextStreak;

		await usersData.set(senderID, {
			money: userData.money + getCoin,
			exp: userData.exp + getExp,
			data: userData.data
		});

		const chancePercent = Math.round(currentChance * 100);
		const replyText = isBonus
			? getLang("receivedBonus", getCoin.toLocaleString("en-US"), getExp.toLocaleString("en-US"), nextStreak, chancePercent)
			: getLang("received", getCoin.toLocaleString("en-US"), getExp.toLocaleString("en-US"), nextStreak, chancePercent);

		message.reply(replyText);
	}
};
		
