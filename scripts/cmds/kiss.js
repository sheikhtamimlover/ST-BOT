
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const { Readable } = require("stream");

module.exports = {
  config: {
    name: "kiss",
    version: "11.0.0",
    author: "PEDRI",
    countDown: 5,
    role: 0,
    description: "Generate a romantic kissing illustration",
    category: "funny",
    guide: "{p}kiss @mention | {p}kiss UID | reply with {p}kiss",
    usePrefix: true,
    premium: false
  },

  onStart: async function ({ api, message, event, usersData, args = [] }) {
    const senderID = String(event.senderID);
    let targetID = null;

    // FIND TARGET
    const mentions = Object.keys(event.mentions || {});

    if (mentions.length > 0) {
      targetID = String(mentions[0]);
    } else if (event.messageReply?.senderID) {
      targetID = String(event.messageReply.senderID);
    } else {
      const uid = args.find(arg => /^\d{5,}$/.test(String(arg).trim()));
      if (uid) targetID = String(uid).trim();
    }

    if (!targetID) {
      return message.reply(
        "💋 KISS COMMAND\n\n" +
        "1. !kiss @mention\n" +
        "2. !kiss UID\n" +
        "3. Reply to a member's message with !kiss\n\n" +
        "❤️ Create your romantic moment!"
      );
    }

    if (targetID === senderID) {
      return message.reply("😂 Tu ne peux pas t'embrasser toi-même !");
    }

    // GET USER INFORMATION
    const getUser = async uid => {
      let data = {};

      try {
        if (usersData && typeof usersData.get === "function") {
          data = await usersData.get(uid) || {};
        }
      } catch (error) {
        console.log("[KISS USER DATA]", error.message);
      }

      if (!data.name && api && typeof api.getUserInfo === "function") {
        try {
          const result = await api.getUserInfo([uid]);
          data = { ...data, ...(result?.[uid] || {}) };
        } catch (error) {
          console.log("[KISS USER INFO]", error.message);
        }
      }

      return data || {};
    };

    // DETECT GENDER
    const detectGender = info => {
      const values = [
        info.gender,
        info.sex,
        info.genderIdentity,
        info.gender_identity
      ];

      for (const value of values) {
        if (value === undefined || value === null) continue;

        const gender = String(value).toLowerCase().trim();

        if ([
          "male", "man", "homme", "masculin",
          "m", "1"
        ].includes(gender)) {
          return "male";
        }

        if ([
          "female", "woman", "femme", "féminin",
          "feminin", "f", "2"
        ].includes(gender)) {
          return "female";
        }
      }

      return "unknown";
    };

    // GET AVATAR
    const getAvatar = async (uid, info) => {
      let url = null;

      try {
        if (usersData && typeof usersData.getAvatarUrl === "function") {
          url = await usersData.getAvatarUrl(uid);
        }
      } catch (_) {}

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
        headers: { "User-Agent": "Mozilla/5.0" }
      });

      const buffer = Buffer.from(response.data);

      if (!buffer.length) {
        throw new Error("Photo de profil vide : " + uid);
      }

      return await loadImage(buffer);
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

    // ROUNDED RECTANGLE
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

    // CLEAN NAME
    const cleanName = (name, fallback) => {
      if (!name || typeof name !== "string") return fallback;
      return name.trim().replace(/\s+/g, " ").slice(0, 18) || fallback;
    };

    // DRAW FACE
    const drawFace = (ctx, img, x, y, rotation, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      ctx.shadowColor = color;
      ctx.shadowBlur = 35;

      ctx.beginPath();
      ctx.ellipse(0, 0, 110, 137, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      ctx.beginPath();
      ctx.ellipse(0, 0, 103, 130, 0, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(206 / img.width, 260 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;

      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      ctx.beginPath();
      ctx.ellipse(0, 0, 104, 131, 0, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 25;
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
      ctx.shadowBlur = 15;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(size / img.width, size / img.height);

      ctx.drawImage(
        img,
        x - img.width * scale / 2,
        y - img.height * scale / 2,
        img.width * scale,
        img.height * scale
      );

      ctx.restore();
    };

    // DRAW NAME
    const drawName = (ctx, name, x, y, color) => {
      ctx.save();
      ctx.font = "bold 25px Arial";

      let displayName = name;

      while (
        displayName.length > 4 &&
        ctx.measureText(displayName).width > 210
      ) {
        displayName = displayName.slice(0, -1);
      }

      if (displayName !== name) displayName += "...";

      roundedPath(ctx, x - 120, y - 28, 240, 56, 18);
      ctx.fillStyle = "rgba(20,5,40,0.95)";
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillText(displayName, x, y);

      ctx.restore();
    };

    // CREATE KISS IMAGE
    const createKiss = (avatar1, avatar2, name1, name2) => {
      const W = 1000;
      const H = 1100;

      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      // BACKGROUND
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#10051F");
      bg.addColorStop(0.5, "#54105F");
      bg.addColorStop(1, "#160522");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // GLOW
      const glow = ctx.createRadialGradient(
        500, 470, 20, 500, 470, 620
      );

      glow.addColorStop(0, "rgba(255,40,210,0.35)");
      glow.addColorStop(1, "rgba(100,0,180,0)");

      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // MOON
      ctx.save();
      ctx.shadowColor = "#FF8BFF";
      ctx.shadowBlur = 60;
      ctx.beginPath();
      ctx.arc(790, 185, 85, 0, Math.PI * 2);
      ctx.fillStyle = "#FFE4FA";
      ctx.fill();
      ctx.restore();

      // STARS
      for (let i = 0; i < 90; i++) {
        const x = (i * 137 + 41) % W;
        const y = (i * 83 + 29) % 850;

        drawStar(ctx, x, y, i % 4 === 0 ? 3 : 1.5);
      }

      // HEARTS
      drawHeart(ctx, 110, 260, 55, "#FF3DBD", -0.3);
      drawHeart(ctx, 880, 300, 50, "#FF65DC", 0.3);
      drawHeart(ctx, 125, 690, 38, "#FF91E8", -0.2);
      drawHeart(ctx, 870, 690, 45, "#FF48C9", 0.2);
      drawHeart(ctx, 500, 245, 40, "#FFB5F3");

      // TITLE
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "#FF00E5";
      ctx.shadowBlur = 25;
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 70px Arial";
      ctx.fillText("KISS MOMENT", 500, 100);

      ctx.shadowBlur = 0;
      ctx.font = "italic 23px Arial";
      ctx.fillStyle = "#FFB7F1";
      ctx.fillText("TWO HEARTS • ONE KISS", 500, 145);
      ctx.restore();

      // BOY BODY - LEFT
      ctx.save();

      const boyGradient = ctx.createLinearGradient(
        150, 570, 470, 1030
      );

      boyGradient.addColorStop(0, "#5369B0");
      boyGradient.addColorStop(1, "#11152F");

      ctx.beginPath();
      ctx.moveTo(70, 1040);
      ctx.bezierCurveTo(95, 720, 220, 580, 405, 580);
      ctx.bezierCurveTo(475, 590, 490, 780, 495, 1040);
      ctx.closePath();

      ctx.fillStyle = boyGradient;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(400, 605);
      ctx.lineTo(495, 1040);
      ctx.lineTo(290, 1040);
      ctx.closePath();

      ctx.fillStyle = "#26345F";
      ctx.fill();

      ctx.strokeStyle = "#8FA8FF";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(405, 630);
      ctx.lineTo(455, 1000);
      ctx.stroke();

      ctx.restore();

      // GIRL DRESS - RIGHT
      ctx.save();

      const girlGradient = ctx.createLinearGradient(
        550, 570, 850, 1040
      );

      girlGradient.addColorStop(0, "#FF82D3");
      girlGradient.addColorStop(1, "#78104F");

      ctx.beginPath();
      ctx.moveTo(595, 580);
      ctx.bezierCurveTo(780, 580, 900, 720, 930, 1040);
      ctx.lineTo(505, 1040);
      ctx.bezierCurveTo(510, 780, 525, 590, 595, 580);
      ctx.closePath();

      ctx.fillStyle = girlGradient;
      ctx.fill();

      ctx.strokeStyle = "#FFC4ED";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(570, 690);
      ctx.quadraticCurveTo(720, 790, 860, 680);
      ctx.stroke();

      ctx.restore();

      // NECKS
      ctx.fillStyle = "#C98975";
      ctx.fillRect(365, 510, 75, 125);
      ctx.fillRect(560, 510, 75, 125);

      // BOY HAIR
      ctx.save();
      ctx.fillStyle = "#171126";
      ctx.shadowColor = "#9D7BFF";
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.ellipse(415, 405, 120, 150, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // GIRL HAIR
      ctx.save();
      ctx.fillStyle = "#38112F";
      ctx.shadowColor = "#FF60DB";
      ctx.shadowBlur = 22;

      ctx.beginPath();
      ctx.ellipse(585, 410, 125, 165, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // GIRL HAIR LOCKS
      ctx.save();
      ctx.fillStyle = "#38112F";

      ctx.beginPath();
      ctx.moveTo(510, 340);
      ctx.bezierCurveTo(500, 450, 520, 550, 550, 630);
      ctx.lineTo(575, 610);
      ctx.bezierCurveTo(550, 480, 560, 400, 575, 340);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // FACES
      // AVATAR1 = BOY
      // AVATAR2 = GIRL
      drawFace(ctx, avatar1, 420, 415, 0.18, "#A58BFF");
      drawFace(ctx, avatar2, 580, 415, -0.18, "#FF75D9");

      // KISSING POINT
      ctx.save();
      ctx.shadowColor = "#FF00D9";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#FF56B9";

      ctx.beginPath();
      ctx.ellipse(500, 438, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // KISS SPARKLES
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "#FF00E5";
      ctx.shadowBlur = 20;

      ctx.beginPath();
      ctx.arc(500, 390, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(480, 420, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(520, 420, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // HEARTS ABOVE COUPLE
      drawHeart(ctx, 500, 285, 42, "#FF35C6");
      drawHeart(ctx, 465, 325, 20, "#FFFFFF", -0.3);
      drawHeart(ctx, 535, 325, 20, "#FF8AE5", 0.3);

      // ROMANTIC MESSAGE
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "#FF00D9";
      ctx.shadowBlur = 25;
      ctx.font = "bold 48px Arial";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("MUAHHH !", 500, 805);

      ctx.shadowBlur = 0;
      ctx.font = "italic 24px Arial";
      ctx.fillStyle = "#FFC4F1";
      ctx.fillText("A MOMENT TO REMEMBER", 500, 850);

      ctx.restore();

      // BOTTOM PANEL
      roundedPath(ctx, 45, 910, 910, 145, 28);
      ctx.fillStyle = "rgba(18,5,35,0.96)";
      ctx.fill();

      roundedPath(ctx, 45, 910, 910, 145, 28);
      ctx.strokeStyle = "#F34BFF";
      ctx.lineWidth = 3;
      ctx.stroke();

      // BOY AVATAR LEFT
      drawSmallAvatar(ctx, avatar1, 135, 982, 85, "#A58BFF");

      // GIRL AVATAR RIGHT
      drawSmallAvatar(ctx, avatar2, 865, 982, 85, "#FF75D9");

      // NAMES
      drawName(ctx, name1, 350, 982, "#A58BFF");
      drawName(ctx, name2, 650, 982, "#FF75D9");

      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "45px Arial";
      ctx.fillStyle = "#FF50CE";
      ctx.fillText("♥", 500, 998);
      ctx.restore();

      return canvas.toBuffer("image/png");
    };

    // MAIN EXECUTION
    try {
      const [senderInfo, targetInfo] = await Promise.all([
        getUser(senderID),
        getUser(targetID)
      ]);

      // DETECT GENDER
      const senderGender = detectGender(senderInfo);
      const targetGender = detectGender(targetInfo);

      // LOAD BOTH PROFILE PHOTOS
      const [senderAvatar, targetAvatar] = await Promise.all([
        getAvatar(senderID, senderInfo),
        getAvatar(targetID, targetInfo)
      ]);

      // GET NAMES
      const senderName = cleanName(
        senderInfo.name || senderInfo.firstName,
        "Joueur1"
      );

      const targetName = cleanName(
        targetInfo.name || targetInfo.firstName,
        "Joueur2"
      );

      // AUTOMATIC POSITION
      // LEFT = BOY
      // RIGHT = GIRL

      let avatar1;
      let avatar2;
      let name1;
      let name2;

      if (
        senderGender === "female" &&
        targetGender === "male"
      ) {
        // GIRL COMMANDS BOY
        // PUT BOY ON LEFT AND GIRL ON RIGHT

        avatar1 = targetAvatar;
        avatar2 = senderAvatar;

        name1 = targetName;
        name2 = senderName;

      } else if (
        senderGender === "male" &&
        targetGender === "female"
      ) {
        // BOY COMMANDS GIRL
        // BOY LEFT AND GIRL RIGHT

        avatar1 = senderAvatar;
        avatar2 = targetAvatar;

        name1 = senderName;
        name2 = targetName;

      } else {
        // SAME GENDER OR UNKNOWN
        // KEEP ORIGINAL ORDER

        avatar1 = senderAvatar;
        avatar2 = targetAvatar;

        name1 = senderName;
        name2 = targetName;
      }

      // GENERATE IMAGE
      const buffer = createKiss(
        avatar1,
        avatar2,
        name1,
        name2
      );

      if (!Buffer.isBuffer(buffer) || buffer.length < 100) {
        throw new Error("Canvas n'a pas créé une image valide.");
      }

      // SEND IMAGE
      const imageStream = Readable.from([buffer]);

      imageStream.path = "kiss.png";
      imageStream.name = "kiss.png";
      imageStream.filename = "kiss.png";
      imageStream.mimeType = "image/png";
      imageStream.contentType = "image/png";

      await message.reply({
        body: `💋 ${name1} ❤️ ${name2}\nMUAHHH ! 😘💕`,
        attachment: imageStream
      });

    } catch (error) {
      console.error("[KISS ERROR]", error);

      return message.reply(
        "❌ ERREUR KISS\n\n" +
        (error.message || "Erreur inconnue.")
      );
    }
  }
};
	
