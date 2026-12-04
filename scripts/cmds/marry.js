const fs = require("fs-extra");
const path = require("path");
const crypto = require("crypto");
const { createCanvas, loadImage } = require("canvas");

const OFFICIER_MESSAGES = [
    "En ce jour béni, nous sommes réunis pour célébrer l'union de deux âmes qui ont choisi de marcher ensemble.",
    "À ce jour, nous sommes présents pour un mariage placé sous le signe de la complicité, de la tendresse et des fous rires.",
    "En vertu des pouvoirs qui me sont conférés par l'État Civil des Cœurs, nous célébrons aujourd'hui une union pleine de promesses.",
    "Aujourd'hui, nous sommes rassemblés pour sceller une alliance sincère, où chaque regard devient une déclaration d'amour.",
    "En ce jour mémorable, les témoins et moi-même avons la joie d'assister à l'union officielle de deux cœurs qui se sont trouvés.",
    "À ce jour, l'Officier de l'Amour déclare ouverte cette cérémonie pleine d'émotion, de sourires et de promesses partagées.",
    "Nous sommes réunis aujourd'hui pour consacrer l'amour de deux personnes qui ont décidé d'écrire la suite de leur histoire ensemble."
];

let lastSpeechIndex = -1;

function pickUniqueSpeech() {
    if (OFFICIER_MESSAGES.length <= 1) return OFFICIER_MESSAGES[0];

    let idx;
    do {
        const randBytes = crypto.randomBytes(4).readUInt32BE(0);
        idx = randBytes % OFFICIER_MESSAGES.length;
    } while (idx === lastSpeechIndex);

    lastSpeechIndex = idx;
    return OFFICIER_MESSAGES[idx];
}

function randomFloat(min, max) {
    const u = crypto.randomBytes(4).readUInt32BE(0) / 0xffffffff;
    return min + u * (max - min);
}

function randomInt(min, max) {
    return Math.floor(randomFloat(min, max + 1));
}

function cleanDisplayName(rawName, uid) {
    if (!rawName || typeof rawName !== "string") {
        return `Utilisateur ${uid}`;
    }
    const cleaned = rawName
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
        .replace(/[\uE000-\uF8FF]/g, "")
        .trim();

    return cleaned.length > 0 ? cleaned : `Utilisateur ${uid}`;
}

function createFallbackAvatar(name = "?") {
    const c = createCanvas(200, 200);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2b2d42";
    ctx.fillRect(0, 0, 200, 200);
    ctx.fillStyle = "#edf2f4";
    ctx.font = "bold 90px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = String(name || "?").trim().charAt(0).toUpperCase() || "?";
    ctx.fillText(initial, 100, 105);
    return c;
}

function drawRandomSignature(ctx, xStart, yBaseline, width, seedShift = 0) {
    ctx.save();
    ctx.strokeStyle = "#1f2937";
    ctx.lineWidth = randomFloat(2.2, 3.2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    const startX = xStart + 18;
    const endX = xStart + width - 18;
    const steps = randomInt(5, 9);
    const segmentW = (endX - startX) / steps;

    ctx.moveTo(startX, yBaseline - randomFloat(2, 7));

    for (let i = 0; i < steps; i++) {
        const x0 = startX + i * segmentW;
        const x1 = x0 + segmentW * randomFloat(0.25, 0.45);
        const x2 = x0 + segmentW * randomFloat(0.6, 0.8);
        const x3 = x0 + segmentW;

        const peakH = randomFloat(9, 26);
        const dipH = randomFloat(4, 14);
        const dir = (i + seedShift + randomInt(0, 1)) % 2 === 0 ? -1 : 1;

        ctx.bezierCurveTo(
            x1,
            yBaseline + dir * peakH,
            x2,
            yBaseline - dir * dipH,
            x3,
            yBaseline + randomFloat(-6, 4)
        );
    }

    const flourishY = yBaseline + randomFloat(5, 12);
    ctx.moveTo(endX - randomInt(5, 18), flourishY - randomInt(2, 6));
    ctx.quadraticCurveTo(
        xStart + width * randomFloat(0.45, 0.65),
        flourishY + randomFloat(3, 13),
        xStart + randomInt(20, 40),
        flourishY + randomFloat(-4, 4)
    );

    ctx.stroke();
    ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let currentLine = "";

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width <= maxWidth) {
            currentLine = testLine;
        } else {
            if (currentLine) lines.push(currentLine);
            currentLine = word;
        }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
}

function drawCertificateBackground(ctx, name1, name2, dateStr, certNumber, officierSpeech) {
    const grad = ctx.createLinearGradient(0, 0, 900, 850);
    grad.addColorStop(0, "#fffdf9");
    grad.addColorStop(0.5, "#fdf6ec");
    grad.addColorStop(1, "#faeedc");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 850);

    ctx.strokeStyle = "#c59b27";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 844, 794);

    ctx.strokeStyle = "#e2c26b";
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 820, 770);

    const corners = [
        [52, 52],
        [848, 52],
        [52, 798],
        [848, 798]
    ];
    ctx.fillStyle = "#c59b27";
    for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#8a6714";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RÉPUBLIQUE DE L'AMOUR • ÉTAT CIVIL DES CŒURS", 450, 74);

    ctx.fillStyle = "#6e1423";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("ACTE DE MARIAGE", 450, 120);

    ctx.strokeStyle = "#c59b27";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 138);
    ctx.lineTo(680, 138);
    ctx.stroke();

    ctx.fillStyle = "#c9184a";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText("♥", 435, 258);

    ctx.fillStyle = "#5c4d3c";
    ctx.font = "italic 18px Georgia, serif";
    const speechLines = wrapText(ctx, `« ${officierSpeech} »`, 700);
    let speechY = 358;
    for (const line of speechLines.slice(0, 2)) {
        ctx.fillText(line, 450, speechY);
        speechY += 23;
    }

    ctx.fillStyle = "#2b2118";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(name1, 450, 426);

    ctx.fillStyle = "#8a6714";
    ctx.font = "italic 20px Georgia, serif";
    ctx.fillText("et", 450, 456);

    ctx.fillStyle = "#2b2118";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(name2, 450, 490);

    ctx.fillStyle = "#4a3f35";
    ctx.font = "19px Georgia, serif";
    ctx.fillText("sont officiellement unis par les liens sacrés du mariage.", 450, 534);

    ctx.fillStyle = "#7a6230";
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillText(`Fait et célébré le ${dateStr}`, 450, 588);

    drawRandomSignature(ctx, 120, 720, 200, randomInt(0, 3));
    drawRandomSignature(ctx, 580, 720, 200, randomInt(0, 3));

    ctx.strokeStyle = "#b59449";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(120, 725);
    ctx.lineTo(320, 725);
    ctx.stroke();
    ctx.fillStyle = "#6e5a3a";
    ctx.font = "15px sans-serif";
    ctx.fillText("Signature du 1er conjoint", 220, 748);

    ctx.save();
    ctx.beginPath();
    ctx.arc(450, 718, 42, 0, Math.PI * 2);
    ctx.strokeStyle = "#b81d3d";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(450, 718, 35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#b81d3d";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("SCEAU OFFICIEL", 450, 714);
    ctx.font = "10px sans-serif";
    ctx.fillText(`N° ${certNumber}`, 450, 730);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(580, 725);
    ctx.lineTo(780, 725);
    ctx.stroke();
    ctx.fillStyle = "#6e5a3a";
    ctx.font = "15px sans-serif";
    ctx.fillText("Signature du 2e conjoint", 680, 748);
}

async function safeGetUserInfo(uid, usersData, api) {
    let rawName = null;
    let avatarUrl = null;

    if (usersData && typeof usersData.getName === "function") {
        try {
            rawName = await usersData.getName(uid);
        } catch (_) {}
    }

    if (usersData && typeof usersData.getAvatarUrl === "function") {
        try {
            avatarUrl = await usersData.getAvatarUrl(uid);
        } catch (_) {}
    }

    if ((!rawName || !avatarUrl) && api && typeof api.getUserInfo === "function") {
        try {
            const info = await api.getUserInfo(uid);
            const userObj = info && (info[uid] || info[String(uid)]);
            if (userObj) {
                if (!rawName && userObj.name) rawName = userObj.name;
                if (!avatarUrl && userObj.thumbSrc) avatarUrl = userObj.thumbSrc;
            }
        } catch (_) {}
    }

    const fbGraphAvatar = `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
    const cleanName = cleanDisplayName(rawName, uid);

    return {
        name: cleanName,
        avatarUrls: [avatarUrl, fbGraphAvatar].filter(Boolean)
    };
}

async function safeLoadAvatar(avatarUrls, name) {
    for (const url of avatarUrls) {
        try {
            const img = await loadImage(url);
            if (img && img.width > 0 && img.height > 0) {
                return img;
            }
        } catch (_) {}
    }
    return createFallbackAvatar(name);
}

module.exports = {
    config: {
        name: "marry",
        aliases: ["mariage", "hanga"],
        version: "1.0.19",
        author: "Rakib Adil",
        role: 0,
        countdown: 5,
        description: "marry two people with mentions, UIDs, reply, or mention someone",
        guide: "{p}marry [@mention | reply | uid | uid1 uid2 | @mention1 @mention2]",
        category: "funny",
        premium: false,
        usePrefix: true
    },
    onStart: async function ({ event, api, message, usersData, args }) {
        const eAuth = "52616b6962204164696c";
        const dAuth = Buffer.from(eAuth, "hex").toString("utf8");
        const author = module.exports.config;

        if (author.author !== dAuth) {
            return message.reply("Author name is changed, please rename it to default: Rakib Adil");
        }

        const mentionIDs = Object.keys(event.mentions || {});
        const uidArgs = (args || []).filter(arg => /^\d+$/.test(arg));

        let one;
        let two;

        if (mentionIDs.length >= 2) {
            one = mentionIDs[0];
            two = mentionIDs[1];
        } else if (uidArgs.length >= 2) {
            one = uidArgs[0];
            two = uidArgs[1];
        } else if (mentionIDs.length === 1) {
            one = event.senderID;
            two = mentionIDs[0];
        } else if (uidArgs.length === 1) {
            one = event.senderID;
            two = uidArgs[0];
        } else if (event.type === "message_reply") {
            one = event.senderID;
            two = event.messageReply.senderID;
        } else {
            return message.reply(
                "Merci de @mentionner, répondre ou donner un/des UID pour marier 🐸👫\n" +
                "Exemples :\n" +
                "• marry @utilisateur\n" +
                "• marry @utilisateur1 @utilisateur2\n" +
                "• marry 1000123456789\n" +
                "• marry 1000123456789 1000987654321"
            );
        }

        if (String(one) === String(two)) {
            return message.reply("Tu ne peux pas marier la même personne avec elle-même ! 😅");
        }

        const cacheDir = path.join(__dirname, "cache");
        await fs.ensureDir(cacheDir);
        const filePath = path.join(cacheDir, `marry_${Date.now()}_${randomInt(1000, 9999)}_${one}_${two}.png`);

        try {
            const [user1, user2] = await Promise.all([
                safeGetUserInfo(one, usersData, api),
                safeGetUserInfo(two, usersData, api)
            ]);

            const now = new Date();
            const dateStr = now.toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "long",
                year: "numeric"
            });
            const certNumber = `AM-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${randomInt(1000, 9999)}`;
            const officierSpeech = pickUniqueSpeech();

            const canvas = createCanvas(900, 850);
            const ctx = canvas.getContext("2d");

            drawCertificateBackground(ctx, user1.name, user2.name, dateStr, certNumber, officierSpeech);

            const [pp1, pp2] = await Promise.all([
                safeLoadAvatar(user1.avatarUrls, user1.name),
                safeLoadAvatar(user2.avatarUrls, user2.name)
            ]);

            ctx.save();
            ctx.beginPath();
            ctx.arc(635, 240, 80, 0, Math.PI * 2);
            ctx.lineWidth = 5;
            ctx.strokeStyle = "rgb(255, 105, 180)";
            ctx.stroke();
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(pp1, 555, 160, 160, 160);
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(235, 240, 80, 0, Math.PI * 2);
            ctx.lineWidth = 5;
            ctx.strokeStyle = "rgb(0, 191, 255)";
            ctx.stroke();
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(pp2, 155, 160, 160, 160);
            ctx.restore();

            const buffer = canvas.toBuffer("image/png");
            await fs.writeFile(filePath, buffer);

            return api.sendMessage(
                {
                    body: `💍 ACTE DE MARIAGE N° ${certNumber}\n${user1.name} ❤️ ${user2.name}\n\n🎙️ Officier de l'Amour : « ${officierSpeech} »\n\nFélicitations aux nouveaux mariés, tous nos vœux de bonheur ! 😊💐`,
                    attachment: fs.createReadStream(filePath)
                },
                event.threadID,
                () => {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                    }
                },
                event.messageID
            );
        } catch (e) {
            console.error("[MARRY ERROR]:", e);
            if (fs.existsSync(filePath)) {
                try { fs.unlinkSync(filePath); } catch (_) {}
            }
            return message.reply(`Erreur lors de la création de l'acte de mariage : ${e.message || "Erreur inconnue"}`);
        }
    }
};
        
