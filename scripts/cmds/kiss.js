const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const { Readable } = require("stream");

module.exports = {
  config: {
    name: "kiss",
    version: "18.0.0",
    author: "PEDRI",
    countDown: 5,
    role: 0,
    description: "Generate a romantic kissing illustration",
    category: "funny",
    guide:
      "{p}kiss @mention | {p}kiss UID | reply with {p}kiss | {p}kiss @m1 @m2 | {p}kiss UID1 UID2",
    usePrefix: true,
    premium: false
  },

  onStart: async function ({ api, message, event, usersData, args = [] }) {
    const senderID = String(event.senderID);
    let firstID = null;
    let secondID = null;

    // FIND TARGETS (2 MENTIONS, 2 UIDS, OR 1 TARGET WITH SENDER)
    const mentions = Object.keys(event.mentions || {});
    const uidArgs = args
      .map(arg => String(arg).trim())
      .filter(arg => /^\d{5,}$/.test(arg));

    if (mentions.length >= 2) {
      firstID = String(mentions[0]);
      secondID = String(mentions[1]);
    } else if (uidArgs.length >= 2) {
      firstID = uidArgs[0];
      secondID = uidArgs[1];
    } else if (mentions.length === 1) {
      firstID = senderID;
      secondID = String(mentions[0]);
    } else if (event.messageReply?.senderID) {
      firstID = senderID;
      secondID = String(event.messageReply.senderID);
    } else if (uidArgs.length === 1) {
      firstID = senderID;
      secondID = uidArgs[0];
    }

    if (!firstID || !secondID) {
      const p = event.body?.[0] || "!";
      return message.reply(
        "╔══════════════════════════╗\n" +
        "   💋 ＫＩＳＳ • ＨＥＬＰ 💋\n" +
        "╚══════════════════════════╝\n\n" +
        "✦ 𝗠𝗢𝗗𝗘𝗦 𝗗'𝗨𝗧𝗜𝗟𝗜𝗦𝗔𝗧𝗜𝗢𝗡\n" +
        `  ▸ 1. ${p}kiss @mention\n` +
        `  ▸ 2. ${p}kiss UID\n` +
        `  ▸ 3. Répondre à un message avec ${p}kiss\n` +
        `  ▸ 4. ${p}kiss @mention1 @mention2\n` +
        `  ▸ 5. ${p}kiss UID1 UID2\n\n` +
        "♡ 𝗖𝗿é𝗲 𝘁𝗼𝗻 𝗺𝗼𝗺𝗲𝗻𝘁 𝗿𝗼𝗺𝗮𝗻𝘁𝗶𝗾𝘂𝗲 ♡"
      );
    }

    if (firstID === secondID) {
      return message.reply("😂 Tu ne peux pas faire un kiss avec la même personne !");
    }

    // GET USER INFORMATION
    const getUser = async uid => {
      let databaseData = {};
      let apiData = {};

      try {
        if (usersData && typeof usersData.get === "function") {
          databaseData = (await usersData.get(uid)) || {};
        }
      } catch (error) {
        console.log("[KISS DATABASE]", error.message);
      }

      try {
        if (api && typeof api.getUserInfo === "function") {
          const result = await api.getUserInfo([uid]);
          apiData = result?.[uid] || {};
        }
      } catch (error) {
        console.log("[KISS API]", error.message);
      }

      return {
        ...apiData,
        ...databaseData,
        name:
          databaseData.name ||
          apiData.name ||
          apiData.firstName ||
          databaseData.firstName,
        firstName: databaseData.firstName || apiData.firstName
      };
    };

    // GET PROFILE PHOTO
    const getAvatar = async (uid, info) => {
      let url = null;

      try {
        if (usersData && typeof usersData.getAvatarUrl === "function") {
          url = await usersData.getAvatarUrl(uid);
        }
      } catch (error) {
        console.log("[KISS AVATAR]", error.message);
      }

      if (!url) {
        url =
          info.thumbSrc ||
          info.profileUrl ||
          info.avatarUrl ||
          info.photoUrl ||
          null;
      }

      if (!url) {
        throw new Error("Photo de profil introuvable pour UID " + uid);
      }

      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 25000,
        maxContentLength: 15 * 1024 * 1024,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      const buffer = Buffer.from(response.data);

      if (!buffer.length) {
        throw new Error("Photo de profil vide : " + uid);
      }

      return loadImage(buffer);
    };

    // ROUNDED PATH
    const roundedPath = (ctx, x, y, w, h, r) => {
      r = Math.min(r, w / 2, h / 2);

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
    };

    // DRAW HEART
    const drawHeart = (ctx, x, y, size, color, rotation = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.scale(size / 50, size / 50);

      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-45, -20, -55, 25, 0, 55);
      ctx.bezierCurveTo(55, 25, 45, -20, 0, 15);

      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.restore();
    };

    // DRAW STAR
    const drawStar = (ctx, x, y, size) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "#FF8BFA";
      ctx.shadowBlur = 15;
      ctx.fill();
      ctx.restore();
    };

    // CLEAN NAME
    const cleanName = (name, fallback) => {
      if (!name || typeof name !== "string") return fallback;
      return name.trim().replace(/\s+/g, " ").slice(0, 18) || fallback;
    };

    // DRAW CHARACTER FACE
    const drawFace = (ctx, img, x, y, rotation, glowColor, borderColor) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 35;
      ctx.beginPath();
      ctx.ellipse(0, 0, 114, 146, 0, 0, Math.PI * 2);
      ctx.fillStyle = borderColor;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.beginPath();
      ctx.ellipse(0, 0, 106, 138, 0, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(212 / img.width, 276 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;

      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.beginPath();
      ctx.ellipse(0, 0, 107, 139, 0, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#F5D7FF";
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 20;
      ctx.stroke();
      ctx.restore();
    };

    // DRAW SMALL AVATAR
    const drawSmallAvatar = (ctx, img, x, y, size, color) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size / 2 + 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(size / img.width, size / img.height);

      ctx.drawImage(
        img,
        x - (img.width * scale) / 2,
        y - (img.height * scale) / 2,
        img.width * scale,
        img.height * scale
      );
      ctx.restore();
    };

    // DRAW NAME
    const drawName = (ctx, name, x, y, color) => {
      ctx.save();
      ctx.font = "bold 26px Arial";

      let displayName = name;

      while (
        displayName.length > 4 &&
        ctx.measureText(displayName).width > 220
      ) {
        displayName = displayName.slice(0, -1);
      }

      if (displayName !== name) displayName += "...";

      roundedPath(ctx, x - 125, y - 28, 250, 56, 18);
      ctx.fillStyle = "rgba(22, 6, 44, 0.95)";
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillText(displayName, x, y);

      ctx.restore();
    };

    // CREATE KISS IMAGE
    // left = FIRST / BLUE SIDE
    // right = SECOND / PINK SIDE
    const createKiss = (leftAvatar, rightAvatar, leftName, rightName) => {
      const W = 1000;
      const H = 1100;

      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#1D0738");
      bg.addColorStop(0.5, "#5A1269");
      bg.addColorStop(1, "#22073D");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(500, 460, 20, 500, 460, 620);
      glow.addColorStop(0, "rgba(255, 70, 215, 0.32)");
      glow.addColorStop(1, "rgba(100, 0, 180, 0)");

      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.shadowColor = "#FF8BFF";
      ctx.shadowBlur = 55;
      ctx.beginPath();
      ctx.arc(790, 185, 85, 0, Math.PI * 2);
      ctx.fillStyle = "#F7D9F8";
      ctx.fill();
      ctx.restore();

      for (let i = 0; i < 85; i++) {
        const x = (i * 137 + 41) % W;
        const y = (i * 83 + 29) % 860;
        drawStar(ctx, x, y, i % 4 === 0 ? 3 : 1.5);
      }

      drawHeart(ctx, 115, 265, 58, "#F257C8", -0.25);
      drawHeart(ctx, 880, 300, 52, "#F257C8", 0.25);
      drawHeart(ctx, 130, 690, 42, "#F257C8", -0.2);
      drawHeart(ctx, 875, 690, 48, "#F257C8", 0.2);

      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "#FF2EE6";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 70px Arial";
      ctx.fillText("KISS MOMENT", 500, 102);

      ctx.shadowBlur = 0;
      ctx.font = "italic 23px Arial";
      ctx.fillStyle = "#E9B8F0";
      ctx.fillText("TWO HEARTS • ONE KISS", 500, 145);
      ctx.restore();

      // LEFT BODY - BLUE
      ctx.save();
      const leftGradient = ctx.createLinearGradient(140, 560, 460, 1040);
      leftGradient.addColorStop(0, "#435899");
      leftGradient.addColorStop(1, "#202A52");

      ctx.beginPath();
      ctx.moveTo(75, 1040);
      ctx.bezierCurveTo(105, 720, 230, 575, 410, 575);
      ctx.bezierCurveTo(475, 585, 490, 780, 495, 1040);
      ctx.closePath();

      ctx.fillStyle = leftGradient;
      ctx.fill();

      ctx.strokeStyle = "#6C8AE8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(402, 620);
      ctx.lineTo(458, 1040);
      ctx.stroke();
      ctx.restore();

      // RIGHT BODY - PINK
      ctx.save();
      const rightGradient = ctx.createLinearGradient(540, 560, 860, 1040);
      rightGradient.addColorStop(0, "#EB74C4");
      rightGradient.addColorStop(1, "#9C377E");

      ctx.beginPath();
      ctx.moveTo(590, 575);
      ctx.bezierCurveTo(770, 575, 895, 720, 925, 1040);
      ctx.lineTo(505, 1040);
      ctx.bezierCurveTo(510, 780, 525, 585, 590, 575);
      ctx.closePath();

      ctx.fillStyle = rightGradient;
      ctx.fill();

      ctx.strokeStyle = "#F5AEE0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(540, 710);
      ctx.quadraticCurveTo(730, 810, 885, 690);
      ctx.stroke();
      ctx.restore();

      // NECKS
      ctx.fillStyle = "#D49B85";
      ctx.fillRect(382, 515, 52, 75);
      ctx.fillRect(566, 515, 52, 75);

      // FACES
      drawFace(ctx, leftAvatar, 415, 410, 0.16, "#8B7BFF", "#6878D6");
      drawFace(ctx, rightAvatar, 585, 410, -0.16, "#FF64D8", "#D957B8");

      // HEARTS ABOVE KISS POINT
      drawHeart(ctx, 500, 275, 42, "#F257C8");
      drawHeart(ctx, 500, 325, 54, "#F257C8");

      // ROMANTIC MESSAGE
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "#FF2EE6";
      ctx.shadowBlur = 18;
      ctx.font = "bold 48px Arial";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("MUAHHH !", 500, 805);

      ctx.shadowBlur = 0;
      ctx.font = "italic 23px Arial";
      ctx.fillStyle = "#E8B7F0";
      ctx.fillText("A MOMENT TO REMEMBER", 500, 850);
      ctx.restore();

      // BOTTOM PANEL
      roundedPath(ctx, 45, 910, 910, 145, 28);
      ctx.fillStyle = "rgba(20, 6, 38, 0.96)";
      ctx.fill();

      roundedPath(ctx, 45, 910, 910, 145, 28);
      ctx.strokeStyle = "#E94CE8";
      ctx.lineWidth = 3;
      ctx.stroke();

      drawSmallAvatar(ctx, leftAvatar, 135, 982, 84, "#8B7BFF");
      drawName(ctx, leftName, 350, 982, "#8B7BFF");

      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "42px Arial";
      ctx.fillStyle = "#F257C8";
      ctx.fillText("♥", 500, 996);
      ctx.restore();

      drawName(ctx, rightName, 650, 982, "#FF64D8");
      drawSmallAvatar(ctx, rightAvatar, 865, 982, 84, "#FF64D8");

      return canvas.toBuffer("image/png");
    };

    // MAIN EXECUTION
    try {
      const [firstInfo, secondInfo] = await Promise.all([
        getUser(firstID),
        getUser(secondID)
      ]);

      const [firstAvatar, secondAvatar] = await Promise.all([
        getAvatar(firstID, firstInfo),
        getAvatar(secondID, secondInfo)
      ]);

      const firstName = cleanName(
        firstInfo.name || firstInfo.firstName,
        "Joueur1"
      );
      const secondName = cleanName(
        secondInfo.name || secondInfo.firstName,
        "Joueur2"
      );

      const buffer = createKiss(
        firstAvatar,
        secondAvatar,
        firstName,
        secondName
      );

      if (!Buffer.isBuffer(buffer) || buffer.length < 100) {
        throw new Error("Canvas n'a pas créé une image valide.");
      }

      const imageStream = Readable.from([buffer]);
      imageStream.path = "kiss.png";
      imageStream.name = "kiss.png";
      imageStream.filename = "kiss.png";
      imageStream.mimeType = "image/png";
      imageStream.contentType = "image/png";

      await message.reply({
        body:
          `💋 ${firstName} ❤️ ${secondName}\n` +
          "MUAHHH ! 😘💕",
        attachment: imageStream
      });
    } catch (error) {
      console.error("[KISS ERROR]", error);

      return message.reply(
        "❌ ERREUR KISS\n\n" + (error.message || "Erreur inconnue.")
      );
    }
  }
};
	  
