const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "ffinfo",
    version: "1.0.0",
    author: "GoatBot Custom",
    countDown: 5,
    role: 0,
    shortDescription: {
      fr: "Affiche les informations détaillées d'un compte Free Fire via l'UID"
    },
    longDescription: {
      fr: "Récupère les statistiques, rangs BR/CS, emblèmes, statut Prime et infos profil d'un joueur Free Fire."
    },
    category: "jeux",
    guide: {
      fr: "   {pn} <uid> [région]\n   Exemple : {pn} 123456789\n   Exemple avec région : {pn} 123456789 sg"
    }
  },

  onStart: async function ({ message, args, prefix }) {
    if (!args[0]) {
      return message.reply(
        `⚠️ Veuillez entrer un UID Free Fire valide.\nUtilisation : ${prefix}ffinfo <uid> [région]\nExemple : ${prefix}ffinfo 123456789 sg`
      );
    }

    const uid = args[0].trim();
    if (!/^\d{5,15}$/.test(uid)) {
      return message.reply("❌ L'UID doit contenir uniquement des chiffres (entre 5 et 15 chiffres).");
    }

    // Région par défaut (modifiable selon votre zone, ex: sg, ind, br, eu, me)
    const defaultRegion = "sg";
    const region = args[1] ? args[1].trim().toLowerCase() : defaultRegion;

    // Remplacez cette URL par l'endpoint de votre API Free Fire active
    // Exemple attendu : GET https://votre-api-ff.exemple.com/info?uid=123456789&region=sg
    const API_URL = `https://YOUR-FF-API-ENDPOINT.example.com/info?uid=${encodeURIComponent(uid)}&region=${encodeURIComponent(region)}`;

    const waitMsg = await message.reply(`🔍 Recherche des informations Free Fire pour l'UID **${uid}** (${region.toUpperCase()})...`);

    let tempImgPath = null;

    try {
      const response = await axios.get(API_URL, { timeout: 15000 });
      const raw = response.data || {};

      // Beaucoup d'API renvoient { data: { ... } } ou directement l'objet racine
      const data = raw.data || raw.info || raw.player || raw;

      if (!data || (!data.nickname && !data.name && !data.uid && !data.accountId)) {
        if (waitMsg?.messageID) await message.unsend(waitMsg.messageID).catch(() => {});
        return message.reply(`❌ Aucun compte trouvé pour l'UID **${uid}** sur la région **${region.toUpperCase()}**.`);
      }

      // Extraction flexible des champs les plus fréquents
      const nickname = data.nickname || data.name || data.playerName || "Inconnu";
      const playerUid = data.uid || data.accountId || uid;
      const playerRegion = (data.region || data.server || region).toUpperCase();
      const level = data.level ?? data.expLevel ?? "N/A";
      const exp = data.exp ?? "N/A";
      const likes = data.likes ?? data.liked ?? "N/A";
      const bio = data.bio || data.signature || "Aucune";
      const lastLogin = data.lastLogin || data.last_login || data.lastActive || "N/A";
      const createdAt = data.createdAt || data.createTime || data.accountCreated || "N/A";

      // Prime / Badges / Emblèmes
      const prime =
        data.prime ??
        data.primeLevel ??
        data.vip ??
        data.prime_status ??
        "N/A";

      const badges =
        data.badges ??
        data.badgeCount ??
        data.badge_cnt ??
        "N/A";

      // Emblèmes / Rangs Battle Royale (BR) & Clash Squad (CS)
      const brRank =
        data.brRank ||
        data.rank ||
        data.br_rank ||
        data.rankingPoints?.br ||
        "N/A";

      const brPoints =
        data.brPoints ??
        data.rankingScore ??
        data.br_score ??
        "N/A";

      const brEmblems =
        data.brEmblems ??
        data.br_emblems ??
        data.brStars ??
        data.br_stars ??
        "N/A";

      const csRank =
        data.csRank ||
        data.cs_rank ||
        data.clashSquadRank ||
        data.rankingPoints?.cs ||
        "N/A";

      const csPoints =
        data.csPoints ??
        data.cs_score ??
        data.csStars ??
        "N/A";

      const csEmblems =
        data.csEmblems ??
        data.cs_emblems ??
        data.csStars ??
        data.cs_stars ??
        "N/A";

      // Guilde & Pet (si fournis par l'API)
      const guildName = data.guild?.name || data.clanName || data.guildName || "Aucune";
      const guildLevel = data.guild?.level || data.clanLevel || null;
      const petName = data.pet?.name || data.petName || "Aucun";

      const infoText = [
        `🎮 **INFOS COMPTE FREE FIRE**`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `👤 **Pseudo :** ${nickname}`,
        `🆔 **UID :** ${playerUid}`,
        `🌍 **Région :** ${playerRegion}`,
        `⭐ **Niveau :** ${level} (EXP : ${exp})`,
        `👍 **Likes :** ${likes}`,
        `👑 **Prime :** ${prime}`,
        `🏅 **Badges :** ${badges}`,
        ``,
        `🏆 **CLASSEMENT BATTLE ROYALE (BR)**`,
        `• **Rang BR :** ${brRank}`,
        `• **Points / Score BR :** ${brPoints}`,
        `• **Emblèmes / Étoiles BR :** ${brEmblems}`,
        ``,
        `⚔️ **CLASSEMENT CLASH SQUAD (CS)**`,
        `• **Rang CS :** ${csRank}`,
        `• **Points / Étoiles CS :** ${csPoints}`,
        `• **Emblèmes / Étoiles CS :** ${csEmblems}`,
        ``,
        `🛡️ **AUTRES INFOS**`,
        `• **Guilde :** ${guildName}${guildLevel ? ` (Niv. ${guildLevel})` : ""}`,
        `• **Pet :** ${petName}`,
        `• **Bio :** ${bio}`,
        `• **Création :** ${createdAt}`,
        `• **Dernière connexion :** ${lastLogin}`,
        `━━━━━━━━━━━━━━━━━━━━`
      ].join("\n");

      // Si l'API fournit une URL d'avatar ou de bannière, on la télécharge temporairement
      const imageUrl = data.avatarUrl || data.avatar || data.bannerUrl || data.banner || null;

      if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
        const cacheDir = path.join(__dirname, "cache");
        await fs.ensureDir(cacheDir);
        tempImgPath = path.join(cacheDir, `ff_${uid}_${Date.now()}.png`);

        const imgRes = await axios.get(imageUrl, {
          responseType: "arraybuffer",
          timeout: 15000
        });
        await fs.writeFile(tempImgPath, Buffer.from(imgRes.data));

        if (waitMsg?.messageID) await message.unsend(waitMsg.messageID).catch(() => {});

        await message.reply({
          body: infoText,
          attachment: fs.createReadStream(tempImgPath)
        });
      } else {
        if (waitMsg?.messageID) await message.unsend(waitMsg.messageID).catch(() => {});
        await message.reply(infoText);
      }
    } catch (err) {
      if (waitMsg?.messageID) await message.unsend(waitMsg.messageID).catch(() => {});
      console.error("[FFINFO ERROR]:", err?.message || err);

      if (err.response && err.response.status === 404) {
        return message.reply(`❌ Compte introuvable pour l'UID **${uid}**.`);
      }

      return message.reply(
        "⚠️ Impossible de récupérer les données Free Fire pour le moment (API indisponible, clé expirée ou UID non trouvé)."
      );
    } finally {
      if (tempImgPath && (await fs.pathExists(tempImgPath))) {
        await fs.remove(tempImgPath).catch(() => {});
      }
    }
  }
};
      
