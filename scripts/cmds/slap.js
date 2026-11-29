
const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const os = require("os");

module.exports = {
  config: {
    name: "slap",
    aliases: ["gifle"],
    version: "4.0",
    author: "国︱PEDRI ぐ條",
    countDown: 5,
    role: 0,
    description: "Gifle avec des couleurs intelligentes",
    category: "fun",
    guide: "{pn} @mention | UID | reply"
  },

  onStart: async function ({ event, args, message, usersData }) {
    let filePath;

    try {
      const senderID = event.senderID;
      let targetID = null;

      // CIBLE
      if (event.mentions && Object.keys(event.mentions).length) {
        targetID = Object.keys(event.mentions)[0];
      } else if (event.messageReply) {
        targetID = event.messageReply.senderID;
      } else if (args[0] && /^\d+$/.test(args[0])) {
        targetID = args[0];
      }

      if (!targetID) {
        return message.reply(
          "😂 Tu veux gifler qui ?\n\n" +
          "• !slap @mention\n" +
          "• !slap UID\n" +
          "• Réponds à un message avec !slap"
        );
      }

      if (targetID === senderID) {
        return message.reply("🤣 Tu ne peux pas te gifler toi-même !");
      }

      // INFORMATIONS
      const senderName = await usersData.getName(senderID);
      const targetName = await usersData.getName(targetID);

      const senderAvatar = await usersData.getAvatarUrl(senderID);
      const targetAvatar = await usersData.getAvatarUrl(targetID);

      if (!senderAvatar || !targetAvatar) {
        return message.reply("❌ Impossible de récupérer les avatars.");
      }

      // CHARGEMENT DES PHOTOS
      async function getAvatar(url) {
        const response = await axios.get(url, {
          responseType: "arraybuffer",
          timeout: 20000
        });

        return loadImage(Buffer.from(response.data));
      }

      const [avatar1, avatar2] = await Promise.all([
        getAvatar(senderAvatar),
        getAvatar(targetAvatar)
      ]);

      // =================================
      // ANALYSE AUTOMATIQUE DES COULEURS
      // =================================

      function getDominantColor(img) {
        const sample = createCanvas(40, 40);
        const sctx = sample.getContext("2d");

        sctx.drawImage(img, 0, 0, 40, 40);

        const pixels = sctx.getImageData(0, 0, 40, 40).data;

        let r = 0, g = 0, b = 0, count = 0;

        for (let i = 0; i < pixels.length; i += 4) {
          const alpha = pixels[i + 3];

          if (alpha < 128) continue;

          const pr = pixels[i];
          const pg = pixels[i + 1];
          const pb = pixels[i + 2];

          // Éviter les pixels trop sombres
          if (pr < 15 && pg < 15 && pb < 15) continue;

          r += pr;
          g += pg;
          b += pb;
          count++;
        }

        if (!count) return "#4169e1";

        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);

        // Garder une couleur visible pour les vêtements
        const brightness = (r + g + b) / 3;

        if (brightness < 65) {
          const factor = 100 / Math.max(brightness, 1);
          r = Math.min(255, Math.round(r * factor));
          g = Math.min(255, Math.round(g * factor));
          b = Math.min(255, Math.round(b * factor));
        }

        if (brightness > 205) {
          r = Math.round(r * 0.75);
          g = Math.round(g * 0.75);
          b = Math.round(b * 0.75);
        }

        return `rgb(${r},${g},${b})`;
      }

      function parseRGB(color) {
        const values = color.match(/\d+/g).map(Number);
        return { r: values[0], g: values[1], b: values[2] };
      }

      function darken(color, factor = 0.35) {
        const c = parseRGB(color);

        return `rgb(
          ${Math.round(c.r * factor)},
          ${Math.round(c.g * factor)},
          ${Math.round(c.b * factor)}
        )`;
      }

      function mixColors(a, b) {
        const c1 = parseRGB(a);
        const c2 = parseRGB(b);

        return `rgb(
          ${Math.round((c1.r + c2.r) / 2)},
          ${Math.round((c1.g + c2.g) / 2)},
          ${Math.round((c1.b + c2.b) / 2)}
        )`;
      }

      const color1 = getDominantColor(avatar1);
      const color2 = getDominantColor(avatar2);

      const background1 = darken(color1, 0.38);
      const background2 = darken(color2, 0.30);

      const backgroundMiddle = mixColors(
        background1,
        background2
      );

      // =================================
      // CRÉATION CANVAS
      // =================================

      const width = 1000;
      const height = 800;

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // FOND ADAPTÉ AUX AVATARS
      const bg = ctx.createLinearGradient(0, 0, width, height);

      bg.addColorStop(0, background1);
      bg.addColorStop(0.5, backgroundMiddle);
      bg.addColorStop(1, background2);

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // LUMIÈRES
      for (let i = 0; i < 100; i++) {
        ctx.beginPath();

        ctx.arc(
          Math.random() * width,
          Math.random() * height,
          Math.random() * 4 + 1,
          0,
          Math.PI * 2
        );

        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fill();
      }

      // TITRE
      ctx.textAlign = "center";
      ctx.font = "bold 76px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = color1;
      ctx.shadowBlur = 25;
      ctx.fillText("SLAP !!!", 500, 90);
      ctx.shadowBlur = 0;

      // =================================
      // FONCTIONS DE DESSIN
      // =================================

      function limb(x1, y1, x2, y2, color, size = 30) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = "#17101e";
        ctx.lineWidth = size + 9;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // PERSONNAGE COMPLET
      function drawBody(x, y, shirtColor, lean = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(lean);

        // Cou
        ctx.fillStyle = "#c88c68";
        ctx.fillRect(-17, -35, 34, 45);

        // Torse
        ctx.beginPath();
        ctx.roundRect(-65, 0, 130, 175, 28);
        ctx.fillStyle = shirtColor;
        ctx.fill();

        ctx.strokeStyle = "#17101e";
        ctx.lineWidth = 7;
        ctx.stroke();

        // Détail du vêtement
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, 160);
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 4;
        ctx.stroke();

        // Ceinture
        ctx.fillStyle = "#171717";
        ctx.fillRect(-60, 150, 120, 15);

        // Jambes
        limb(-32, 165, -45, 325, "#24242c", 39);
        limb(32, 165, 45, 325, "#24242c", 39);

        // Chaussures
        ctx.fillStyle = "#101014";

        ctx.beginPath();
        ctx.ellipse(-55, 330, 43, 19, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(55, 330, 43, 19, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // VISAGE : AVATAR DU MEMBRE
      function drawHead(img, x, y, size, rotation = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        // Contour
        ctx.beginPath();
        ctx.arc(0, 0, size / 2 + 9, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        // Photo
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.clip();

        const scale = Math.max(
          size / img.width,
          size / img.height
        );

        const w = img.width * scale;
        const h = img.height * scale;

        ctx.drawImage(img, -w / 2, -h / 2, w, h);

        ctx.restore();
      }

      // =================================
      // PERSONNAGES
      // =================================

      // GIFLEUR : COULEUR EXTRAITE DE SON AVATAR
      drawBody(260, 365, color1, 0);

      // VICTIME : COULEUR EXTRAITE DE SON AVATAR
      drawBody(750, 365, color2, 0.16);

      // BRAS ARRIÈRE
      limb(310, 410, 355, 475, color1, 29);

      // BRAS QUI GIFLE
      limb(310, 405, 435, 340, color1, 34);
      limb(435, 340, 615, 270, color1, 32);

      // MAIN
      ctx.save();
      ctx.translate(640, 265);
      ctx.rotate(-0.35);

      ctx.fillStyle = "#ffbd91";
      ctx.strokeStyle = "#874733";
      ctx.lineWidth = 6;

      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Doigts
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.roundRect(-43 + i * 25, -75, 21, 78, 11);
        ctx.fill();
        ctx.stroke();
      }

      // Pouce
      ctx.beginPath();
      ctx.ellipse(48, 12, 23, 39, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // BRAS DE LA VICTIME
      limb(700, 420, 655, 350, color2, 28);
      limb(800, 420, 850, 340, color2, 28);

      // AVATARS
      drawHead(avatar1, 260, 235, 135);
      drawHead(avatar2, 750, 235, 135, 0.30);

      // IMPACT
      ctx.textAlign = "center";
      ctx.font = "bold 85px Arial";
      ctx.fillStyle = "#ffff00";
      ctx.shadowColor = color2;
      ctx.shadowBlur = 25;
      ctx.fillText("POW!", 500, 555);
      ctx.shadowBlur = 0;

      // EFFETS
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;

      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(690 + i * 13, 150 - i * 10);
        ctx.lineTo(725 + i * 13, 125 - i * 10);
        ctx.stroke();
      }

      // NOMS
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 29px Arial";

      ctx.fillText(
        String(senderName || "Inconnu").slice(0, 20),
        260,
        735
      );

      ctx.fillText(
        String(targetName || "Inconnu").slice(0, 20),
        750,
        735
      );

      // STATUTS
      ctx.font = "bold 23px Arial";

      ctx.fillStyle = "#00ffff";
      ctx.fillText("LE BOSS 👑", 260, 770);

      ctx.fillStyle = "#ffb6c1";
      ctx.fillText("LA VICTIME 😂", 750, 770);

      // =================================
      // EXPORT PNG
      // =================================

      const buffer = canvas.toBuffer("image/png");

      filePath = path.join(
        os.tmpdir(),
        `slap_${Date.now()}.png`
      );

      fs.writeFileSync(filePath, buffer);

      // ENVOI
      await message.reply({
        body:
          `🖐️ ${senderName} vient de gifler ${targetName} !\n` +
          "😂 BAM !!! PRENDS ÇA !",
        attachment: fs.createReadStream(filePath)
      });

      // NETTOYAGE
      setTimeout(() => {
        try {
          if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (e) {}
      }, 30000);

    } catch (error) {
      console.error("[SLAP ERROR]", error);

      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {}
      }

      return message.reply(
        "❌ Erreur pendant la création de ton SLAP."
      );
    }
  }
};
  
