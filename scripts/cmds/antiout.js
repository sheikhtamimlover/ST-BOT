const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function rgbToHex(r, g, b) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
        "#" +
        [clamp(r), clamp(g), clamp(b)]
            .map((v) => v.toString(16).padStart(2, "0"))
            .join("")
    );
}

function detectThemeFromImage(img) {
    try {
        const sampleCanvas = createCanvas(64, 64);
        const sctx = sampleCanvas.getContext("2d");
        sctx.drawImage(img, 0, 0, 64, 64);
        const { data } = sctx.getImageData(0, 0, 64, 64);

        let blueScore = 0;
        let blueSum = [0, 0, 0];
        let blueCount = 0;

        let generalSum = [0, 0, 0];
        let generalCount = 0;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];

            if (a < 128) continue;

            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const sat = maxC - minC;

            // Pixels saturés (évite le noir, blanc et gris neutres)
            if (sat > 35) {
                generalSum[0] += r;
                generalSum[1] += g;
                generalSum[2] += b;
                generalCount++;

                // Détection d'une dominante bleue / cyan-bleu
                if (b > r + 22 && b >= g - 15 && b > 75) {
                    blueScore += (b - r) + sat * 0.5;
                    blueSum[0] += r;
                    blueSum[1] += g;
                    blueSum[2] += b;
                    blueCount++;
                }
            }
        }

        // Si le profil est nettement bleu
        if (blueCount >= 45 && blueScore > 2500) {
            const avgR = blueSum[0] / blueCount;
            const avgG = blueSum[1] / blueCount;
            const avgB = blueSum[2] / blueCount;

            // Boost léger de luminosité pour garder un bon contraste sur fond sombre
            const boost = 1.15;
            const accent = rgbToHex(avgR * boost, avgG * boost, avgB * boost);

            return {
                isBlue: true,
                accent,
                glow: `rgba(${Math.min(255, Math.round(avgR * boost))}, ${Math.min(255, Math.round(avgG * boost))}, ${Math.min(255, Math.round(avgB * boost))}, 0.35)`,
                softBg: `rgba(${Math.min(255, Math.round(avgR * boost))}, ${Math.min(255, Math.round(avgG * boost))}, ${Math.min(255, Math.round(avgB * boost))}, 0.14)`,
                pillText: "#dbeafe"
            };
        }

        if (generalCount > 0) {
            const avgR = generalSum[0] / generalCount;
            const avgG = generalSum[1] / generalCount;
            const avgB = generalSum[2] / generalCount;
            const accent = rgbToHex(avgR * 1.1, avgG * 1.1, avgB * 1.1);
            return {
                isBlue: false,
                accent,
                glow: `rgba(${Math.min(255, Math.round(avgR * 1.1))}, ${Math.min(255, Math.round(avgG * 1.1))}, ${Math.min(255, Math.round(avgB * 1.1))}, 0.30)`,
                softBg: `rgba(${Math.min(255, Math.round(avgR * 1.1))}, ${Math.min(255, Math.round(avgG * 1.1))}, ${Math.min(255, Math.round(avgB * 1.1))}, 0.12)`,
                pillText: "#fef2f2"
            };
        }
    } catch (_) {
        // Repli par défaut
    }

    return {
        isBlue: false,
        accent: "#ff4b2b",
        glow: "rgba(255, 75, 43, 0.32)",
        softBg: "rgba(255, 75, 43, 0.13)",
        pillText: "#fecaca"
    };
}

function fitText(ctx, text, maxWidth, initialSize, minSize, fontWeight = "bold") {
    let size = initialSize;
    ctx.font = `${fontWeight} ${size}px Sans`;
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
        size -= 1;
        ctx.font = `${fontWeight} ${size}px Sans`;
    }
    if (ctx.measureText(text).width > maxWidth) {
        let trimmed = text;
        while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
        }
        return `${trimmed}…`;
    }
    return text;
}

async function generateAntioutCard({ userName, groupName, avatarUrl, success = true }) {
    const width = 1280;
    const height = 720;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    // Préchargement de l'avatar pour adapter la couleur avant de dessiner le cadre
    let loadedAvatar = null;
    if (avatarUrl) {
        try {
            const res = await axios.get(avatarUrl, { responseType: "arraybuffer", timeout: 8000 });
            loadedAvatar = await loadImage(Buffer.from(res.data));
        } catch (_) {
            loadedAvatar = null;
        }
    }

    const theme = loadedAvatar
        ? detectThemeFromImage(loadedAvatar)
        : {
              isBlue: false,
              accent: success ? "#ff4b2b" : "#ef4444",
              glow: "rgba(255, 75, 43, 0.30)",
              softBg: "rgba(255, 75, 43, 0.12)",
              pillText: "#fecaca"
          };

    const accent = theme.accent;

    // Fond sombre + grille discrète
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#0b0f17");
    bgGrad.addColorStop(1, "#121826");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }
    for (let y = 0; y <= height; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // Panneau central
    const panelX = 115;
    const panelY = 128;
    const panelW = 1050;
    const panelH = 484;

    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 30;
    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 26);
    ctx.fillStyle = "rgba(17, 23, 36, 0.94)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.restore();

    // Badge supérieur : ANTI-OUT SYSTEM
    const badgeW = 320;
    const badgeH = 50;
    const badgeX = (width - badgeW) / 2;
    const badgeY = 82;

    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = "#151c2c";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 20px Sans";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🛡️ ANTI-OUT SYSTEM", width / 2, badgeY + badgeH / 2 + 1);

    // Nom du groupe (police réduite et ajustée)
    ctx.fillStyle = "#94a3b8";
    const groupLabel = fitText(
        ctx,
        `GROUPE : ${(groupName || "GROUPE").toUpperCase()}`,
        760,
        17,
        13,
        "bold"
    );
    ctx.fillText(groupLabel, width / 2, 162);

    // Avatar circulaire à gauche
    const avatarCenterX = 315;
    const avatarCenterY = 322;
    const avatarRadius = 96;

    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(avatarCenterX, avatarCenterY, avatarRadius + 7, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarCenterX, avatarCenterY, avatarRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (loadedAvatar) {
        ctx.drawImage(
            loadedAvatar,
            avatarCenterX - avatarRadius,
            avatarCenterY - avatarRadius,
            avatarRadius * 2,
            avatarRadius * 2
        );
    } else {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(
            avatarCenterX - avatarRadius,
            avatarCenterY - avatarRadius,
            avatarRadius * 2,
            avatarRadius * 2
        );
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 54px Sans";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText((userName || "?").slice(0, 2).toUpperCase(), avatarCenterX, avatarCenterY);
    }
    ctx.restore();

    // Nom de l'utilisateur sous l'avatar (taille réduite et cadrée)
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    const safeName = fitText(ctx, userName || "Membre", 320, 24, 16, "bold");
    ctx.fillText(safeName, avatarCenterX, 456);

    // Badge statut sous le nom
    drawRoundedRect(ctx, avatarCenterX - 145, 482, 290, 36, 10);
    ctx.fillStyle = theme.softBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.font = "bold 14px Sans";
    ctx.fillText(
        success ? "SORTIE BLOQUÉE / RÉ-AJOUTÉ" : "ÉCHEC DU RÉ-AJOUT",
        avatarCenterX,
        501
    );

    // Séparateur vertical
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(530, 212);
    ctx.lineTo(530, 555);
    ctx.stroke();

    // Bloc droit : titre + détails (polices diminuées et espacées)
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";

    const line1 = fitText(
        ctx,
        success ? "🛑 TENTATIVE DE" : "❌ RÉ-AJOUT",
        520,
        36,
        26,
        "bold"
    );
    ctx.fillText(line1, 575, 246);

    const line2 = fitText(
        ctx,
        success ? "SORTIE BLOQUÉE !" : "IMPOSSIBLE",
        520,
        36,
        26,
        "bold"
    );
    ctx.fillText(line2, 575, 292);

    // Encadré 1
    drawRoundedRect(ctx, 575, 332, 520, 48, 12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = "#f1f5f9";
    const box1Text = fitText(
        ctx,
        success ? "🛡️ RÉ-AJOUTÉ AUTOMATIQUEMENT AU GROUPE" : "📌 BLOCAGE OU MESSENGER DÉSACTIVÉ",
        480,
        17,
        13,
        "bold"
    );
    ctx.fillText(box1Text, 595, 357);

    // Encadré 2
    drawRoundedRect(ctx, 575, 396, 520, 48, 12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    const box2Text = fitText(
        ctx,
        "🔑 Accord administrateur requis pour quitter",
        480,
        16,
        13,
        "normal"
    );
    ctx.fillText(box2Text, 595, 421);

    // Pied de carte (police plus petite et propre)
    ctx.fillStyle = "#94a3b8";
    const footerText = fitText(
        ctx,
        `• Système : Anti-Out   • Statut : ${success ? "Ré-ajout réussi" : "Échec"}   • État : Actif`,
        520,
        15,
        12,
        "normal"
    );
    ctx.fillText(footerText, 575, 515);

    const tempDir = path.join(__dirname, "cache");
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    const filePath = path.join(tempDir, `antiout_${Date.now()}.png`);
    const buffer = canvas.toBuffer("image/png");
    fs.writeFileSync(filePath, buffer);
    return filePath;
}

module.exports = {
    config: {
        name: "antiout",
        version: "1.2",
        author: "PEDRI",
        countDown: 5,
        role: 1,
        shortDescription: {
            en: "Prevent members from leaving the group"
        },
        longDescription: {
            en: "Enable/disable anti-out feature that automatically adds back members who leave the group with an adaptive card"
        },
        category: "admin",
        guide: {
            en: "{pn} [on|off] - Turn anti-out feature on or off"
        }
    },

    langs: {
        en: {
            turnedOn: "🛡️ Anti-out activé pour ce groupe.",
            turnedOff: "🛡️ Anti-out désactivé pour ce groupe.",
            addedBack: "👤 %1 a tenté de quitter le groupe et a été ré-ajouté.",
            missingPermission: "❌ Impossible de ré-ajouter %1 (blocage ou Messenger désactivé)."
        }
    },

    onStart: async function ({ args, message, event, threadsData, getLang }) {
        if (args[0] === "on") {
            await threadsData.set(event.threadID, true, "data.antiout");
            return message.reply(getLang("turnedOn"));
        } else if (args[0] === "off") {
            await threadsData.set(event.threadID, false, "data.antiout");
            return message.reply(getLang("turnedOff"));
        } else {
            return message.reply("Utilise : antiout [on|off]");
        }
    },

    onEvent: async function ({ event, api, threadsData, usersData, getLang }) {
        if (event.logMessageType !== "log:unsubscribe") return;

        const antiout = await threadsData.get(event.threadID, "data.antiout");
        if (!antiout) return;

        const leftId = event.logMessageData.leftParticipantFbId;
        if (!leftId || leftId === api.getCurrentUserID()) return;

        const [name, threadInfo] = await Promise.all([
            usersData.getName(leftId),
            api.getThreadInfo(event.threadID).catch(() => null)
        ]);

        const groupName = threadInfo?.threadName || threadInfo?.name || "Groupe";
        const avatarUrl = `https://graph.facebook.com/${leftId}/picture?height=500&width=500&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

        let success = false;
        try {
            await api.addUserToGroup(leftId, event.threadID);
            success = true;
        } catch (error) {
            success = false;
        }

        let imgPath = null;
        try {
            imgPath = await generateAntioutCard({
                userName: name,
                groupName,
                avatarUrl,
                success
            });

            await api.sendMessage({
                body: success ? getLang("addedBack", name) : getLang("missingPermission", name),
                attachment: fs.createReadStream(imgPath)
            }, event.threadID);
        } finally {
            if (imgPath && fs.existsSync(imgPath)) {
                fs.unlinkSync(imgPath);
            }
        }
    }
};
            
