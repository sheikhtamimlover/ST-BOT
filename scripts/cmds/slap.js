
const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const os = require("os");

module.exports = {
  config: {
    name: "slap",
    aliases: ["slat"],
    version: "5.0",
    author: "国︱PEDRI ぐ條",
    countDown: 5,
    role: 0,
    description: "Gifler une personne avec une image Canvas",
    category: "fun",
    guide: "{pn} @mention | UID | @personne1 @personne2 | UID1 UID2"
  },

  onStart: async function ({ event, args, message, usersData }) {
    let filePath;

    try {
      const senderID = String(event.senderID);
      const mentions = Object.keys(event.mentions || {});
      const uids = args.filter(arg => /^\d+$/.test(arg));

      let slapID;
      let victimID;

      // DEUX MENTIONS
      if (mentions.length >= 2) {
        slapID = String(mentions[0]);
        victimID = String(mentions[1]);
      }

      // DEUX UID
      else if (uids.length >= 2) {
        slapID = uids[0];
        victimID = uids[1];
      }

      // UNE MENTION
      else if (mentions.length === 1) {
        slapID = senderID;
        victimID = String(mentions[0]);
      }

      // UN UID
      else if (uids.length === 1) {
        slapID = senderID;
        victimID = uids[0];
      }

      // RÉPONSE À UN MESSAGE
      else if (event.messageReply) {
        slapID = senderID;
        victimID = String(event.messageReply.senderID);
      }

      else {
        return message.reply(
          "😂 Utilisation de SLAP :\n\n" +
          "1. !slap @mention\n" +
          "2. !slap UID\n" +
          "3. !slap @personne1 @personne2\n" +
          "4. !slap UID1 UID2\n" +
          "5. Réponds à un message avec !slap"
        );
      }

      if (slapID === victimID) {
        return message.reply("🤣 Impossible de te gifler toi-même !");
      }

      // INFORMATIONS DES UTILISATEURS
      const [slapName, victimName] = await Promise.all([
        usersData.getName(slapID),
        usersData.getName(victimID)
      ]);

      const [slapAvatar, victimAvatar] = await Promise.all([
        usersData.getAvatarUrl(slapID),
        usersData.getAvatarUrl(victimID)
      ]);

      if (!slapAvatar || !victimAvatar) {
        throw new Error("Impossible de récupérer les photos de profil.");
      }

      // TÉLÉCHARGEMENT DES AVATARS
      async function fetchAvatar(url) {
        const response = await axios.get(url, {
          responseType: "arraybuffer",
          timeout: 25000,
          headers: { "User-Agent": "Mozilla/5.0" }
        });

        return loadImage(Buffer.from(response.data));
      }

      const [avatar1, avatar2] = await Promise.all([
        fetchAvatar(slapAvatar),
        fetchAvatar(victimAvatar)
      ]);

      // CANVAS
      const W = 1000;
      const H = 800;
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      // FOND VIOLET
      const gradient = ctx.createLinearGradient(0, 0, W, H);
      gradient.addColorStop(0, "#a000ff");
      gradient.addColorStop(0.45, "#6500a8");
      gradient.addColorStop(1, "#210033");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);

      // PARTICULES
      for (let i = 0; i < 110; i++) {
        ctx.beginPath();
        ctx.arc(
          Math.random() * W,
          Math.random() * H,
          Math.random() * 4 + 1,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fill();
      }

      // COULEUR DOMINANTE DES AVATARS
      function getDominantColor(img) {
        const temp = createCanvas(40, 40);
        const tctx = temp.getContext("2d");

        tctx.drawImage(img, 0, 0, 40, 40);
        const data = tctx.getImageData(0, 0, 40, 40).data;

        const colors = {};

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (data[i + 3] < 128) continue;

          const key =
            Math.round(r / 32) * 32 + "," +
            Math.round(g / 32) * 32 + "," +
            Math.round(b / 32) * 32;

          colors[key] = (colors[key] || 0) + 1;
        }

        const best = Object.entries(colors)
          .sort((a, b) => b[1] - a[1])[0];

        if (!best) return "#2860a8";

        const [r, g, b] = best[0].split(",").map(Number);

        return `rgb(${r},${g},${b})`;
      }

      const color1 = getDominantColor(avatar1);
      const color2 = getDominantColor(avatar2);

      // RECTANGLE ARRONDI
      function roundedRect(x, y, w, h, r) {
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

      // TITRE
      ctx.textAlign = "center";
      ctx.font = "bold 78px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ff00ff";
      ctx.shadowBlur = 25;
      ctx.fillText("SLAP !!!", 500, 100);
      ctx.shadowBlur = 0;

      // MEMBRES
      function limb(x1, y1, x2, y2, color, size = 30) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineCap = "round";
        ctx.lineWidth = size + 8;
        ctx.strokeStyle = "#17101e";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineCap = "round";
        ctx.lineWidth = size;
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      // CORPS DES PERSONNAGES
      function drawBody(x, y, shirt, lean = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(lean);

        // Cou
        ctx.fillStyle = "#d49a75";
        ctx.fillRect(-17, -45, 34, 45);

        // Torse
        roundedRect(-65, 0, 130, 175, 25);
        ctx.fillStyle = shirt;
        ctx.fill();
        ctx.strokeStyle = "#17101e";
        ctx.lineWidth = 7;
        ctx.stroke();

        // Détail du vêtement
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, 160);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 4;
        ctx.stroke();

        // Jambes
        limb(-32, 165, -45, 325, "#292934", 38);
        limb(32, 165, 45, 325, "#292934", 38);

        // Chaussures
        ctx.fillStyle = "#111116";
        ctx.beginPath();
        ctx.ellipse(-55, 330, 43, 19, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 330, 43, 19, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // PHOTOS DE PROFIL
      function drawHead(img, x, y, size, rotation = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.beginPath();
        ctx.arc(0, 0, size / 2 + 9, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.clip();

        const scale = Math.max(
          size / img.width,
          size / img.height
        );

        ctx.drawImage(
          img,
          -img.width * scale / 2,
          -img.height * scale / 2,
          img.width * scale,
          img.height * scale
        );

        ctx.restore();
      }

      // PERSONNAGES DEBOUT
      drawBody(260, 390, color1);
      drawBody(750, 390, color2, 0.15);

      // BRAS DU GIFLEUR
      limb(310, 425, 355, 480, color1, 29);

      // BRAS QUI GIFLE
      limb(310, 425, 435, 355, color1, 35);
      limb(435, 355, 620, 275, color1, 33);

      // MAIN OUVERTE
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

      for (let i = 0; i < 4; i++) {
        roundedRect(-43 + i * 25, -75, 21, 78, 11);
        ctx.fill();
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.ellipse(48, 12, 23, 39, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // BRAS DE LA VICTIME
      limb(700, 425, 655, 355, color2, 28);
      limb(800, 425, 850, 345, color2, 28);

      // AVATARS
      drawHead(avatar1, 260, 245, 135);
      drawHead(avatar2, 750, 245, 135, 0.30);

      // EFFET POW
      ctx.textAlign = "center";
      ctx.font = "bold 90px Arial";
      ctx.fillStyle = "#ffff00";
      ctx.shadowColor = "#ff00ff";
      ctx.shadowBlur = 25;
      ctx.fillText("POW!", 500, 600);
      ctx.shadowBlur = 0;

      // TRAITS DE MOUVEMENT
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;

      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(690 + i * 15, 160 - i * 10);
        ctx.lineTo(725 + i * 15, 130 - i * 10);
        ctx.stroke();
      }

      // NOMS
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px Arial";

      ctx.fillText(String(slapName || "Inconnu").slice(0, 22), 260, 735);
      ctx.fillText(String(victimName || "Inconnu").slice(0, 22), 750, 735);

      // RÔLES
      ctx.font = "bold 25px Arial";
      ctx.fillStyle = "#00ffff";
      ctx.fillText("LE BOSS 👑", 260, 775);

      ctx.fillStyle = "#ffb6c1";
      ctx.fillText("LA VICTIME 😂", 750, 775);

      // EXPORTER IMAGE
      const buffer = canvas.toBuffer("image/png");

      filePath = path.join(os.tmpdir(), `slap_${Date.now()}.png`);
      fs.writeFileSync(filePath, buffer);

      // ENVOYER DIRECTEMENT
      await message.reply({
        body: `🖐️ ${slapName} vient de gifler ${victimName} ! 😂\n💥 BAM !!! PRENDS ÇA !`,
        attachment: fs.createReadStream(filePath)
      });

      // SUPPRESSION DU FICHIER TEMPORAIRE
      setTimeout(() => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (e) {
          console.error("[SLAP CLEANUP]", e.message);
        }
      }, 30000);

    } catch (error) {
      console.error("[SLAP ERROR]", error.stack || error);

      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {}
      }

      return message.reply(
        "❌ Erreur SLAP : " +
        (error.message || "Erreur inconnue") +
        "\nVérifie le terminal pour plus de détails."
      );
    }
  }
};
            
