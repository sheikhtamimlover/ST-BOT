
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const { Readable } = require("stream");

module.exports = {
  config: {
    name: "kiss",
    version: "5.0.0",
    author: "Jerby",
    countDown: 5,
    role: 0,
    description: "Generate a romantic kissing illustration",
    category: "funny",
    guide: "{p}kiss @mention | {p}kiss UID | reply with kiss",
    usePrefix: true,
    premium: false
  },

  onStart: async function ({
    api,
    message,
    event,
    usersData,
    args = []
  }) {
    const senderID = String(event.senderID);

    // FIND TARGET
    let targetID = null;
    const mentions = Object.keys(event.mentions || {});

    if (mentions.length) {
      targetID = String(mentions[0]);
    } else if (event.type === "message_reply" &&
               event.messageReply?.senderID) {
      targetID = String(event.messageReply.senderID);
    } else {
      const uid = args.find(arg =>
        /^\d{5,}$/.test(String(arg).trim())
      );

      if (uid) targetID = String(uid).trim();
    }

    if (!targetID) {
      return message.reply(
        "💋 KISS COMMAND\n\n" +
        "• kiss @mention\n" +
        "• kiss 1000123456789\n" +
        "• Reply to a message with kiss"
      );
    }

    if (targetID === senderID) {
      return message.reply("😂 Tu ne peux pas t'embrasser toi-même !");
    }

    // GET USER INFORMATION
    const getUser = async uid => {
      let data = null;

      if (usersData && typeof usersData.get === "function") {
        try {
          data = await usersData.get(uid);
        } catch (_) {}
      }

      if (!data && api && typeof api.getUserInfo === "function") {
        try {
          const result = await api.getUserInfo([uid]);
          data = result?.[uid] || null;
        } catch (_) {}
      }

      return data || {};
    };

    // GET AVATAR
    const getAvatar = async (uid, info) => {
      let url = null;

      if (usersData &&
          typeof usersData.getAvatarUrl === "function") {
        try {
          url = await usersData.getAvatarUrl(uid);
        } catch (_) {}
      }

      if (!url) {
        url = info.thumbSrc ||
              info.profileUrl ||
              info.avatarUrl ||
              null;
      }

      if (!url) {
        throw new Error("Photo de profil introuvable pour " + uid);
      }

      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 20000,
        maxContentLength: 15 * 1024 * 1024,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      const buffer = Buffer.from(response.data);

      if (!buffer.length) {
        throw new Error("Photo de profil vide.");
      }

      return loadImage(buffer);
    };

    // DRAW HELPERS
    const roundedRect = (ctx, x, y, w, h, r) => {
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

    const heart = (ctx, x, y, size, color, rotation = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.scale(size / 50, size / 50);
      ctx.fillStyle = color;

      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-45, -20, -55, 25, 0, 55);
      ctx.bezierCurveTo(55, 25, 45, -20, 0, 15);
      ctx.fill();
      ctx.restore();
    };

    const coverAvatar = (ctx, img, x, y, w, h) => {
      const ratio = img.width / img.height;
      const target = w / h;

      let dw = w;
      let dh = h;

      if (ratio > target) {
        dh = h;
        dw = h * ratio;
      } else {
        dw = w;
        dh = w / ratio;
      }

      ctx.drawImage(img, x - dw / 2, y - dh / 2, dw, dh);
    };

    const drawFace = (ctx, img, x, y, side) => {
      ctx.save();

      // Face shadow
      ctx.shadowColor = "rgba(80, 20, 50, 0.25)";
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.ellipse(x, y, 105, 132, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.restore();

      // Avatar crop
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, 101, 128, 0, 0, Math.PI * 2);
      ctx.clip();

      // Slight crop shift toward the outside
      const offset = side === "left" ? -8 : 8;
      ctx.translate(offset, 0);
      coverAvatar(ctx, img, x, y, 202, 256);
      ctx.restore();

      // Face outline
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, 101, 128, 0, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    };

    const drawBody = (ctx, x, side, color) => {
      ctx.save();

      // Neck
      ctx.fillStyle = color;
      ctx.fillRect(x - 35, 475, 70, 110);

      // Shoulders and body
      ctx.beginPath();

      if (side === "left") {
        ctx.moveTo(x - 35, 555);
        ctx.bezierCurveTo(
          x - 150, 560,
          x - 200, 680,
          x - 210, 850
        );
        ctx.lineTo(x + 140, 850);
        ctx.bezierCurveTo(
          x + 120, 680,
          x + 90, 580,
          x + 35, 555
        );
      } else {
        ctx.moveTo(x - 35, 555);
        ctx.bezierCurveTo(
          x - 90, 580,
          x - 120, 680,
          x - 140, 850
        );
        ctx.lineTo(x + 210, 850);
        ctx.bezierCurveTo(
          x + 200, 680,
          x + 150, 560,
          x + 35, 555
        );
      }

      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.restore();
    };

    const drawKiss = ctx => {
      ctx.save();

      // Contact between the two faces
      ctx.fillStyle = "#e91e63";
      ctx.beginPath();
      ctx.ellipse(475, 421, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(455, 421);
      ctx.quadraticCurveTo(475, 430, 495, 421);
      ctx.stroke();

      // Kiss hearts
      heart(ctx, 475, 315, 43, "#ff1744");
      heart(ctx, 430, 350, 23, "#ff5b91", -0.3);
      heart(ctx, 520, 350, 23, "#ff5b91", 0.3);

      ctx.restore();
    };

    const drawName = (ctx, name, x, y) => {
      ctx.save();

      ctx.fillStyle = "#ffffff";
      roundedRect(ctx, x - 100, y - 25, 200, 50, 18);
      ctx.fill();

      ctx.strokeStyle = "#ed2874";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#bd1554";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name, x, y, 180);

      ctx.restore();
    };

    const cleanName = (name, fallback) => {
      if (!name || typeof name !== "string") return fallback;

      const result = name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\x20-\x7E]/g, "")
        .trim()
        .split(/\s+/)[0]
        .replace(/[^a-zA-Z0-9_-]/g, "");

      return result
        ? result.slice(0, 12)
        : fallback;
    };

    // MAIN
    try {
      await message.reply(
        "💋 Préparation de votre scène romantique...\n" +
        "❤️ Récupération des photos de profil."
      );

      const [senderInfo, targetInfo] = await Promise.all([
        getUser(senderID),
        getUser(targetID)
      ]);

      const [avatar1, avatar2] = await Promise.all([
        getAvatar(senderID, senderInfo),
        getAvatar(targetID, targetInfo)
      ]);

      const senderName = cleanName(senderInfo.name, "Joueur1");
      const targetName = cleanName(targetInfo.name, "Joueur2");

      // CANVAS
      const canvas = createCanvas(950, 950);
      const ctx = canvas.getContext("2d");

      // BACKGROUND
      const bg = ctx.createLinearGradient(0, 0, 950, 950);
      bg.addColorStop(0, "#ffe2ed");
      bg.addColorStop(0.5, "#ffb0ce");
      bg.addColorStop(1, "#f86caa");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 950, 950);

      // Background decorations
      heart(ctx, 150, 180, 65, "#ff6b9e");
      heart(ctx, 800, 180, 65, "#ff6b9e");
      heart(ctx, 120, 650, 45, "#ffffff");
      heart(ctx, 830, 650, 45, "#ffffff");

      // Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 65px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("LOVE MOMENT", 475, 115);

      // Bodies behind heads
      drawBody(ctx, 395, "left", "#8c3f64");
      drawBody(ctx, 555, "right", "#563d75");

      // Two avatars
      drawFace(ctx, avatar1, 395, 375, "left");
      drawFace(ctx, avatar2, 555, 375, "right");

      // Central kiss details
      drawKiss(ctx);

      // Romantic subtitle
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 35px sans-serif";
      ctx.fillText("MUAHHH! 💋", 475, 735);

      // Names
      drawName(ctx, senderName, 270, 825);
      drawName(ctx, targetName, 680, 825);

      // Footer
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("Made with love ❤️", 475, 905);

      // EXPORT
      const buffer = canvas.toBuffer("image/png");

      if (!buffer || buffer.length === 0) {
        throw new Error("Impossible de créer l'image.");
      }

      // Send without temporary image files
      await message.reply({
        body: `💋 ${senderName} ❤️ ${targetName}\nCHUUUU! 😘`,
        attachment: Readable.from(buffer)
      });

    } catch (error) {
      console.error("KISS ERROR:", error);

      return message.reply(
        "❌ Une erreur est survenue :\n" +
        (error.message || "Erreur inconnue.")
      );
    }
  }
};
		  
