const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

const baseUrl =
  "https://raw.githubusercontent.com/Saim12678/Saim69/1a8068d7d28396dbecff28f422cb8bc9bf62d85f/font";

const FB_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function getCompatibilityAnalysis(percent, name1, name2) {
  if (percent < 20) {
    const lowPool = [
      {
        titre: "😹💔 Catastrophe diplomatique en direct",
        analyse: `Entre ${name1} et ${name2}, le radar a carrément affiché « erreur critique ». L'un prépare un projet de vie à long terme et l'autre a déjà oublié ce qu'il a mangé ce matin. En duo, vous tiendriez environ le temps d'un message vocal de 40 secondes avant que le groupe entier assiste à un débat philosophique sur une virgule.`
      },
      {
        titre: "😹💔 Connexion 1 barre sous ascenseur",
        analyse: `Mettre ${name1} et ${name2} ensemble, c'est comme brancher un grille-pain dans une piscine : ça fait du bruit, ça surprend tout le monde, mais ça ne donne rien de bon. Vous pouvez être polis dans le tchat, mais pour l'alchimie amoureuse, même le destin a préféré détourner le regard.`
      },
      {
        titre: "😹💔 Scénario de sitcom mal écrite",
        analyse: `${name1} veut de la constance, ${name2} répond trois jours après avec un simple « mdr » ou disparaît en mode fantôme. C'est hilarant à regarder de l'extérieur dans le groupe, mais sur le terrain c'est un parcours du combattant sans assurance vie.`
      },
      {
        titre: "😹💔 Batteries à l'envers",
        analyse: `Rien que le calcul de ${name1} + ${name2} a fait soupirer le bot. Pas la même cadence, pas le même sens de l'humour, pas la même patience : vous risquez de vous comprendre uniquement quand vous êtes tous les deux d'accord pour dire que vous n'êtes pas d'accord.`
      },
      {
        titre: "😹💔 Zéro pointé sur le thermomètre",
        analyse: `Entre ${name1} et ${name2}, l'étincelle est tellement timide qu'il faudrait un briquet-tempête pour la retrouver. Gardez vos échanges en mode « bonjour / ça roule ? » : c'est drôle, léger, et ça évite d'appeler les secours.`
      }
    ];
    return pickRandom(lowPool);
  }

  if (percent < 40) {
    const midLowPool = [
      {
        titre: "⚡ Étincelles qui piquent",
        analyse: `Il y a bien un petit quelque chose entre ${name1} et ${name2}, mais c'est le genre de lien où l'on se chambre et où l'on se vexe dix minutes plus tard. Ça met de l'animation dans le groupe, mais pour construire quelque chose de stable il faudra beaucoup de clarté.`
      },
      {
        titre: "🧩 Deux puzzles différents sur la même table",
        analyse: `${name1} et ${name2} arrivent à se comprendre sur certains sujets, mais vos réflexes quotidiens ne sont pas réglés à la même heure. Sans effort pour s'écouter sans deviner de travers, la distance s'installe vite.`
      },
      {
        titre: "🎢 Montagnes russes pour nerfs solides",
        analyse: `Un jour la discussion fuse, le lendemain chacun retourne dans son coin sans prévenir. Entre ${name1} et ${name2}, l'intérêt existe par à-coups : rien d'impossible, mais rien qui avance en ligne droite.`
      }
    ];
    return pickRandom(midLowPool);
  }

  if (percent < 60) {
    const midPool = [
      {
        titre: "🌱 Terrain neutre à défricher",
        analyse: `Entre ${name1} et ${name2}, la base est correcte mais encore réservée. Vous avez assez de points communs pour ne pas vous ennuyer, mais pas encore ce réflexe de complicité qui rend les échanges évidents.`
      },
      {
        titre: "☕ Duo tiède mais fréquentable",
        analyse: `Pas de feu d'artifice, pas de naufrage non plus : ${name1} et ${name2} affichent un lien moyen très dépendant du moment. Avec de vraies discussions au-delà des blagues rapides, il y a moyen de trouver un rythme agréable.`
      }
    ];
    return pickRandom(midPool);
  }

  if (percent < 75) {
    const goodPool = [
      {
        titre: "✨ Bonne alchimie",
        analyse: `Le courant passe plutôt bien entre ${name1} et ${name2}. Les échanges sont fluides, vous captez assez vite le second degré et l'ambiance reste naturelle sans avoir besoin de forcer.`
      },
      {
        titre: "💬 Complicité qui prend forme",
        analyse: `${name1} et ${name2} rebondissent facilement l'un sur l'autre. Il reste quelques réglages à faire avec le temps, mais la dynamique est saine et agréable à suivre.`
      }
    ];
    return pickRandom(goodPool);
  }

  if (percent < 90) {
    const highPool = [
      {
        titre: "🔥 Forte connexion",
        analyse: `Belle entente entre ${name1} et ${name2} : repères proches, bonne écoute mutuelle et vraie complicité. Un duo qui tient la route aussi bien dans les discussions sérieuses que dans les piques amicales.`
      },
      {
        titre: "🤝 Équipe solide",
        analyse: `Entre ${name1} et ${name2}, il y a du répondant et du respect. Vous savez vous comprendre à demi-mot et garder une dynamique vivante sans tomber dans les faux-semblants.`
      }
    ];
    return pickRandom(highPool);
  }

  const topPool = [
    {
      titre: "💘 Fusion rare",
      analyse: `Connexion presque évidente entre ${name1} et ${name2} : même rythme, humour aligné et complicité immédiate. Un accord rare qui donne l'impression que vous partagez déjà les mêmes codes.`
    },
    {
      titre: "🌟 Alignement quasi parfait",
      analyse: `${name1} et ${name2} se répondent avec une fluidité marquante. Tout ne se fait pas sans effort, mais votre façon de communiquer et de réagir se complète naturellement.`
    }
  ];
  return pickRandom(topPool);
}

function drawCircle(ctx, img, x, y, size) {
  if (!img) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, x, y, size, size);
  ctx.restore();
}

async function fetchAvatar(uid, usersData) {
  const cleanID = String(uid);
  let avatarUrl = null;

  if (typeof usersData?.getAvatarUrl === "function") {
    avatarUrl = await usersData.getAvatarUrl(cleanID).catch(() => null);
  }

  if (!avatarUrl) {
    avatarUrl = `https://graph.facebook.com/${cleanID}/picture?width=720&height=720&access_token=${FB_TOKEN}`;
  }

  const response = await axios.get(avatarUrl, {
    responseType: "arraybuffer",
    timeout: 25000,
    headers: { "User-Agent": "Mozilla/5.0" }
  });

  return loadImage(Buffer.from(response.data));
}

async function resolveUser(uid, users, usersData, fallbackName = "Partenaire") {
  const cleanID = String(uid);
  const foundInThread = users.find(u => u.id === cleanID);
  if (foundInThread) {
    return {
      ...foundInThread,
      id: cleanID,
      name: foundInThread.name || fallbackName
    };
  }

  const userData = await usersData.get(cleanID).catch(() => null);
  return {
    id: cleanID,
    name: userData?.name || `${fallbackName} (${cleanID})`
  };
}

module.exports = {
  config: {
    name: "pair",
    aliases: ["couple", "match"],
    author: "Saimx69x (modifié FR)",
    version: "3.1.0",
    role: 0,
    category: "love",
    shortDescription: {
      en: "💘 Génère une analyse de compatibilité entre deux personnes",
      fr: "💘 Génère une analyse de compatibilité entre deux personnes"
    },
    longDescription: {
      en: "Calcule un pourcentage de compatibilité (0-100%) et une analyse détaillée en français entre toi et une personne ou entre deux personnes ciblées (2 UIDs ou 2 mentions).",
      fr: "Calcule un pourcentage de compatibilité (0-100%) et une analyse détaillée en français entre toi et une personne ou entre deux personnes ciblées (2 UIDs ou 2 mentions)."
    },
    guide: {
      en: "{p}{n} [réponse / @mention / UID | @mention1 @mention2 | UID1 UID2]",
      fr: "{p}{n} — Utilise la commande seule, en réponse, avec 1 ou 2 @mentions, ou avec 1 ou 2 UIDs (ex: {p}{n} 61591931637330 61596968908039)."
    }
  },

  onStart: async function ({ api, event, args, usersData }) {
    const outputPath = path.join(
      __dirname,
      `pair_${event.senderID}_${Date.now()}.png`
    );

    try {
      const senderID = String(event.senderID);
      const threadData = await api.getThreadInfo(event.threadID);
      const users = (threadData?.userInfo || []).map(u => ({
        ...u,
        id: String(u.id)
      }));

      const mentionIDs =
        event.mentions && typeof event.mentions === "object"
          ? Object.keys(event.mentions).map(String)
          : [];

      const uidMatches =
        args && args.length > 0
          ? [...args.join(" ").matchAll(/\b\d{5,}\b/g)].map(m => String(m[0]))
          : [];

      let person1 = null;
      let person2 = null;

      if (uidMatches.length >= 2) {
        const [uidA, uidB] = uidMatches;
        if (uidA === uidB) {
          return api.sendMessage(
            "🪞 Tu as renseigné deux fois le même UID.",
            event.threadID,
            event.messageID
          );
        }
        person1 = await resolveUser(uidA, users, usersData, "Personne 1");
        person2 = await resolveUser(uidB, users, usersData, "Personne 2");
      } else if (mentionIDs.length >= 2) {
        const [mentionA, mentionB] = mentionIDs;
        if (mentionA === mentionB) {
          return api.sendMessage(
            "🪞 Tu as mentionné deux fois la même personne.",
            event.threadID,
            event.messageID
          );
        }
        person1 = await resolveUser(mentionA, users, usersData, "Personne 1");
        person2 = await resolveUser(mentionB, users, usersData, "Personne 2");
      } else {
        person1 = await resolveUser(senderID, users, usersData, "Toi");

        let targetID = null;

        if (event.messageReply && event.messageReply.senderID) {
          targetID = String(event.messageReply.senderID);
        }

        if (!targetID && mentionIDs.length === 1) {
          targetID = mentionIDs[0];
        }

        if (!targetID && uidMatches.length === 1) {
          targetID = uidMatches[0];
        }

        if (targetID) {
          if (targetID === senderID) {
            return api.sendMessage(
              "🪞 Tu ne peux pas faire un test de compatibilité avec toi-même.",
              event.threadID,
              event.messageID
            );
          }
          person2 = await resolveUser(targetID, users, usersData, "Partenaire");
        } else {
          const myData = users.find(user => user.id === senderID);
          const myGender = myData?.gender
            ? String(myData.gender).toUpperCase()
            : null;

          let matchCandidates = [];
          if (myGender === "MALE") {
            matchCandidates = users.filter(
              user =>
                String(user.gender).toUpperCase() === "FEMALE" &&
                user.id !== senderID
            );
          } else if (myGender === "FEMALE") {
            matchCandidates = users.filter(
              user =>
                String(user.gender).toUpperCase() === "MALE" &&
                user.id !== senderID
            );
          } else {
            matchCandidates = users.filter(user => user.id !== senderID);
          }

          if (matchCandidates.length === 0) {
            matchCandidates = users.filter(user => user.id !== senderID);
          }

          if (matchCandidates.length === 0) {
            return api.sendMessage(
              "❌ Aucun autre membre trouvé dans ce groupe.",
              event.threadID,
              event.messageID
            );
          }

          const randomMatch = pickRandom(matchCandidates);
          person2 = await resolveUser(
            randomMatch.id,
            users,
            usersData,
            "Partenaire"
          );
        }
      }

      const rawFirstName = person1.name || "Personne 1";
      const rawSecondName = person2.name || "Personne 2";

      let fontMap = {};
      try {
        const { data } = await axios.get(`${baseUrl}/21.json`);
        if (data && typeof data === "object") {
          fontMap = data;
        }
      } catch (e) {
        console.error("Erreur chargement police:", e.message);
      }

      const convertFont = (text) =>
        String(text)
          .split("")
          .map(ch => fontMap[ch] || ch)
          .join("");

      const styledFirstName = convertFont(rawFirstName);
      const styledSecondName = convertFont(rawSecondName);

      const width = 800;
      const height = 400;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      const background = await loadImage("https://files.catbox.moe/29jl5s.jpg");
      ctx.drawImage(background, 0, 0, width, height);

      const [firstPersonImage, secondPersonImage] = await Promise.all([
        fetchAvatar(person1.id, usersData).catch(() => null),
        fetchAvatar(person2.id, usersData).catch(() => null)
      ]);

      drawCircle(ctx, firstPersonImage, 385, 40, 170);
      drawCircle(ctx, secondPersonImage, width - 213, 190, 170);

      await new Promise((resolve, reject) => {
        const out = fs.createWriteStream(outputPath);
        const stream = canvas.createPNGStream();
        stream.pipe(out);
        out.on("finish", resolve);
        out.on("error", reject);
      });

      const lovePercent = Math.floor(Math.random() * 101);
      const { titre, analyse } = getCompatibilityAnalysis(
        lovePercent,
        rawFirstName,
        rawSecondName
      );

      const message =
        `💞 𝗥é𝘀𝘂𝗹𝘁𝗮𝘁 𝗱𝗲 𝗰𝗼𝗺𝗽𝗮𝘁𝗶𝗯𝗶𝗹𝗶𝘁é 💞\n\n` +
        `🎀 ${styledFirstName}\n` +
        `🎀 ${styledSecondName}\n\n` +
        `📊 𝗖𝗼𝗺𝗽𝗮𝘁𝗶𝗯𝗶𝗹𝗶𝘁é : ${lovePercent}% — ${titre}\n` +
        `📝 𝗔𝗻𝗮𝗹𝘆𝘀𝗲 : ${analyse}`;

      await api.sendMessage(
        {
          body: message,
          attachment: fs.createReadStream(outputPath)
        },
        event.threadID,
        () => {
          if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
          }
        },
        event.messageID
      );
    } catch (error) {
      if (fs.existsSync(outputPath)) {
        try {
          fs.unlinkSync(outputPath);
        } catch (_) {}
      }
      return api.sendMessage(
        `❌ Une erreur est survenue lors de l'analyse :\n${error.message}`,
        event.threadID,
        event.messageID
      );
    }
  }
};
    
