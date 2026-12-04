const fs = require("fs-extra");
const path = require("path");

const SCORES_PATH = path.join(__dirname, "cache", "ffquiz_scores.json");
const PTS = { Facile: 10, Moyen: 15, Difficile: 20, Légende: 30 };

const Q = [
  // --- FACILE (15) ---
  { d: "Facile", q: "Compétence active d'Alok ?", o: ["A) Bouclier", "B) Soin & vitesse", "C) TP 50m", "D) Mur incassable"], a: "B", e: "Alok soigne et accélère." },
  { d: "Facile", q: "Joueurs max en BR classique ?", o: ["A) 30", "B) 40", "C) 50", "D) 100"], a: "C", e: "50 joueurs max en BR." },
  { d: "Facile", q: "Mode rapide en 4v4 ?", o: ["A) Lone Wolf", "B) Clash Squad", "C) Craftland", "D) Zombie"], a: "B", e: "Clash Squad (CS) se joue en 4v4." },
  { d: "Facile", q: "Abri temporaire contre les balles ?", o: ["A) Gloo Wall", "B) Inhalateur", "C) Kit", "D) Fumigène"], a: "A", e: "Le Gloo Wall bloque les tirs." },
  { d: "Facile", q: "Arme SMG à courte portée ?", o: ["A) AWM", "B) MP40", "C) Kar98k", "D) M82B"], a: "B", e: "La MP40 est une SMG rapide." },
  { d: "Facile", q: "Personnage connu pour la vitesse de course ?", o: ["A) Kelly", "B) Ford", "C) Olivia", "D) Caroline"], a: "A", e: "Kelly augmente la vitesse de sprint." },
  { d: "Facile", q: "Objet pour remonter les PV ?", o: ["A) Medkit", "B) Silencieux", "C) Chargeur", "D) Crosse"], a: "A", e: "Le Medkit soigne les PV." },
  { d: "Facile", q: "Mode duel en arène ?", o: ["A) Lone Wolf", "B) BR Squad", "C) CS Ranked", "D) Pet Rumble"], a: "A", e: "Lone Wolf est le mode duel." },
  { d: "Facile", q: "Rang après Platine ?", o: ["A) Argent", "B) Diamant", "C) Héroïque", "D) Grand Maître"], a: "B", e: "Diamant suit Platine." },
  { d: "Facile", q: "Pet qui réduit le cooldown actif ?", o: ["A) Rockie", "B) Falco", "C) Panda", "D) Dreki"], a: "A", e: "Rockie réduit le temps de recharge." },
  { d: "Facile", q: "Objet qui répare l'armure/gilet ?", o: ["A) Kit de réparation", "B) Grenade", "C) Champignon", "D) Jumelles"], a: "A", e: "Le Kit de réparation restaure l'armure." },
  { d: "Facile", q: "À quoi servent les champignons en BR ?", o: ["A) Donner de l'EP", "B) Créer un mur", "C) Appeler un drone", "D) Changer de pseudo"], a: "A", e: "Les champignons fournissent de l'EP." },
  { d: "Facile", q: "Rang juste avant Héroïque ?", o: ["A) Diamant", "B) Bronze", "C) Or", "D) Argent"], a: "A", e: "Diamant précède Héroïque." },
  { d: "Facile", q: "Mode créatif de cartes personnalisées ?", o: ["A) Craftland", "B) CS Classé", "C) BR Solo", "D) Rush"], a: "A", e: "Craftland permet de créer et jouer des maps." },
  { d: "Facile", q: "Objet pour se soigner en mouvement léger ?", o: ["A) Inhalateur", "B) Mine terrestre", "C) C4", "D) Lunette x4"], a: "A", e: "L'inhalateur soigne rapidement en déplacement." },

  // --- MOYEN (15) ---
  { d: "Moyen", q: "Marque les ennemis touchés ?", o: ["A) Moco", "B) Rafael", "C) Falco", "D) Miguel"], a: "A", e: "Moco marque les cibles touchées." },
  { d: "Moyen", q: "Pompe à 2 cartouches ?", o: ["A) M1887", "B) FAMAS", "C) VSS", "D) Groza"], a: "A", e: "Le M1887 tire 2 cartouches." },
  { d: "Moyen", q: "Pet qui augmente le lancer de Gloo Wall ?", o: ["A) Beaston", "B) Ottero", "C) Waggor", "D) Poring"], a: "A", e: "Beaston augmente la portée de lancer." },
  { d: "Moyen", q: "Pet qui crée des Gloo Walls ?", o: ["A) Waggor", "B) Shiba", "C) Panther", "D) Robo"], a: "A", e: "Mr. Waggor génère des Gloo Walls." },
  { d: "Moyen", q: "Gagne des EP à chaque kill ?", o: ["A) Miguel", "B) Kla", "C) Paloma", "D) Antonio"], a: "A", e: "Miguel donne des EP sur élimination." },
  { d: "Moyen", q: "Sniper qui perce les Gloo Walls ?", o: ["A) M82B", "B) UMP", "C) Thompson", "D) MAC10"], a: "A", e: "Le M82B transperce les Gloo Walls." },
  { d: "Moyen", q: "Économise l'espace des munitions ?", o: ["A) Paloma", "B) Hayato", "C) Kiriko", "D) Maxim"], a: "A", e: "Paloma gère le poids des munitions." },
  { d: "Moyen", q: "Pénétration d'armure quand PV bas ?", o: ["A) Hayato", "B) Kapella", "C) Steffie", "D) Luqueta"], a: "A", e: "Hayato gagne en pénétration d'armure." },
  { d: "Moyen", q: "Chute plus rapide en parachute ?", o: ["A) Falco", "B) Fox", "C) Zasil", "D) Yeti"], a: "A", e: "Falco accélère la descente." },
  { d: "Moyen", q: "Zone réduisant dégâts explosifs ?", o: ["A) Steffie", "B) Nikita", "C) Laura", "D) Andrew"], a: "A", e: "Steffie réduit les dégâts explosifs." },
  { d: "Moyen", q: "Réduit le temps d'utilisation des Medkits ?", o: ["A) Maxim", "B) Ford", "C) Kla", "D) Miguel"], a: "A", e: "Maxim accélère la prise de soins et champignons." },
  { d: "Moyen", q: "Renforce les dégâts des poings ?", o: ["A) Kla", "B) Olivia", "C) Caroline", "D) Moco"], a: "A", e: "Kla augmente fortement les dégâts au corps à corps." },
  { d: "Moyen", q: "Pet qui soigne l'EP quand on soigne les PV ?", o: ["A) Ottero", "B) Dreki", "C) Falco", "D) Waggor"], a: "A", e: "Ottero récupère de l'EP lors d'un soin." },
  { d: "Moyen", q: "Améliore la précision avec lunette ?", o: ["A) Laura", "B) Nikita", "C) Andrew", "D) Kelly"], a: "A", e: "Laura augmente la précision en visée." },
  { d: "Moyen", q: "Recharge plus rapide avec les SMG ?", o: ["A) Nikita", "B) Maro", "C) Santino", "D) Wolfrahh"], a: "A", e: "Nikita accélère le rechargement des SMG." },

  // --- DIFFICILE (15) ---
  { d: "Difficile", q: "Compétence silencieuse de Rafael ?", o: ["A) Dead Silent", "B) Phantom", "C) Riptide", "D) Shooter"], a: "A", e: "Dead Silent cache les tirs." },
  { d: "Difficile", q: "Se transforme en buisson ?", o: ["A) Wukong", "B) Chrono", "C) Kenta", "D) Orion"], a: "A", e: "Wukong se déguise en buisson." },
  { d: "Difficile", q: "Dôme bloquant les tirs extérieurs ?", o: ["A) Chrono", "B) Skyler", "C) Nairi", "D) Tatsuya"], a: "A", e: "Chrono crée un bouclier dôme." },
  { d: "Difficile", q: "Onde brisant les Gloo Walls + soin ?", o: ["A) Skyler", "B) Wukong", "C) Kla", "D) Ford"], a: "A", e: "Skyler casse les Gloo Walls et soigne." },
  { d: "Difficile", q: "Pet détectant les soins proches ?", o: ["A) Dreki", "B) Finn", "C) Fang", "D) Hoot"], a: "A", e: "Dreki repère l'usage de Medkit." },
  { d: "Difficile", q: "Augmente les PV max par kill ?", o: ["A) Luqueta", "B) Wolfrahh", "C) Clu", "D) Thiva"], a: "A", e: "Luqueta monte les PV max." },
  { d: "Difficile", q: "Réduit les dégâts subis à la tête ?", o: ["A) Wolfrahh", "B) Alvaro", "C) Santino", "D) Homer"], a: "A", e: "Wolfrahh réduit les dégâts tête." },
  { d: "Difficile", q: "Leurre permettant la téléportation ?", o: ["A) Santino", "B) Xayne", "C) D-Bee", "D) Maro"], a: "A", e: "Santino se téléporte à son mannequin." },
  { d: "Difficile", q: "Dégâts selon la distance ?", o: ["A) Maro", "B) Jota", "C) Jai", "D) Shani"], a: "A", e: "Maro augmente les dégâts à distance." },
  { d: "Difficile", q: "Précision et vitesse en tirant ?", o: ["A) D-Bee", "B) A124", "C) Joseph", "D) Shirou"], a: "A", e: "D-Bee aide en mouvement." },
  { d: "Difficile", q: "Élan rapide vers l'avant (Dash) ?", o: ["A) Tatsuya", "B) Ford", "C) Moco", "D) Paloma"], a: "A", e: "Tatsuya effectue un dash rapide." },
  { d: "Difficile", q: "Bouclier frontal directionnel ?", o: ["A) Kenta", "B) Alok", "C) Kelly", "D) Waggor"], a: "A", e: "Kenta déploie un bouclier frontal." },
  { d: "Difficile", q: "Restaure des PV à l'élimination avec arme ?", o: ["A) Jota", "B) Rockie", "C) Beaston", "D) Falco"], a: "A", e: "Jota soigne sur les touches/éliminations." },
  { d: "Difficile", q: "Bonus PV/bouclier + anti-Gloo Wall ?", o: ["A) Xayne", "B) Olivia", "C) Caroline", "D) Nikita"], a: "A", e: "Xayne donne un bonus temporaire et perce Gloo Walls." },
  { d: "Difficile", q: "Localise les ennemis non accroupis ?", o: ["A) Clu", "B) Andrew", "C) Steffie", "D) Kapella"], a: "A", e: "Clu détecte les positions ennemies proches." },

  // --- LÉGENDE / V-BADGE (15) ---
  { d: "Légende", q: "À quoi sert le V-Badge ?", o: ["A) Programme Partenaire", "B) Rang Or auto", "C) Diamants/jour", "D) Booyah Pass"], a: "A", e: "Le V-Badge identifie les partenaires." },
  { d: "Légende", q: "Où apparaît le V-Badge ?", o: ["A) Profil en jeu", "B) Skin niv.7 auto", "C) Invincibilité", "D) GM permanent"], a: "A", e: "Il s'affiche sur le profil partenaire." },
  { d: "Légende", q: "Effet du V-Badge sur les dégâts ?", o: ["A) Aucun boost dégât", "B) PV x2", "C) Mur traversable", "D) Zéro recul"], a: "A", e: "C'est un badge de statut, pas un cheat." },
  { d: "Légende", q: "Rang au-dessus de Maître ?", o: ["A) Grand Maître", "B) Diamant IV", "C) Platine III", "D) Or II"], a: "A", e: "Grand Maître est le sommet." },
  { d: "Légende", q: "Signe d'un compte vétéran/légende ?", o: ["A) Ancienneté & stats", "B) Touches écran", "C) Couleur zone", "D) Sans guilde"], a: "A", e: "L'expérience et l'historique comptent." },
  { d: "Légende", q: "Clé à haut niveau compétitif ?", o: ["A) Zone, placement, team", "B) 10 pets actifs", "C) Rester immobile", "D) Ignorer l'équipe"], a: "A", e: "La rotation et la coordination priment." },
  { d: "Légende", q: "Faux sites 'V-Badge gratuit par UID' ?", o: ["A) À éviter (arnaque)", "B) Par SMS Garena", "C) Supprimer compte", "D) PC uniquement"], a: "A", e: "Le V-Badge vient du Programme Partenaire." },
  { d: "Légende", q: "Rôle d'un Rusher en squad ?", o: ["A) Assaut rapproché", "B) Hors zone", "C) Sans arme", "D) Quitter tôt"], a: "A", e: "Le Rusher ouvre les combats proches." },
  { d: "Légende", q: "Rôle longue portée / couverture ?", o: ["A) Sniper / Support", "B) Poing uniquement", "C) Conduite seule", "D) Mines spawn"], a: "A", e: "Il couvre et contrôle les angles." },
  { d: "Légende", q: "Intérêt d'adapter son build ?", o: ["A) Style BR ou CS", "B) Écran noir ennemi", "C) Zéro recul auto", "D) Victoire auto"], a: "A", e: "Un build adapté optimise le jeu." },
  { d: "Légende", q: "Pourquoi le V-Badge est-il recherché ?", o: ["A) Rareté & crédibilité", "B) Voler des comptes", "C) Tirer sans munition", "D) Mode hors-ligne"], a: "A", e: "Il représente la reconnaissance officielle." },
  { d: "Légende", q: "En scrim / tournoi, pourquoi gérer l'économie ?", o: ["A) Armes, Gloo & soins", "B) Acheter des skins", "C) Quitter la manche", "D) Bloquer le chat"], a: "A", e: "L'équipement décide des manches serrées." },
  { d: "Légende", q: "Qu'est-ce qu'un 'One-Tap' ?", o: ["A) Tir tête instantané", "B) Saut en parachute", "C) Achat en boutique", "D) Changement de pet"], a: "A", e: "Un tir précis en pleine tête d'un coup." },
  { d: "Légende", q: "Meilleure habitude face à une zone qui ferme ?", o: ["A) Anticiper la rotation", "B) Attendre la fin", "C) Jeter les soins", "D) Tirer en l'air"], a: "A", e: "Tourner tôt évite d'être pris en sandwich." },
  { d: "Légende", q: "Quel est l'esprit d'une vraie légende FF ?", o: ["A) Fair-play & skill", "B) Triche & scripts", "C) Insultes en chat", "D) Abandon de team"], a: "A", e: "Le niveau réel repose sur le jeu propre et l'entraînement." }
];

const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);
const loadScores = async () => (await fs.pathExists(SCORES_PATH)) ? fs.readJson(SCORES_PATH).catch(() => ({})) : {};
const saveScores = async (s) => { await fs.ensureDir(path.dirname(SCORES_PATH)); await fs.writeJson(SCORES_PATH, s); };
const clearTimer = (s) => { if (s.timer) { clearTimeout(s.timer); s.timer = null; } };

async function nextStep({ message, session, commandName, usersData }) {
  clearTimer(session);
  if (session.idx >= session.list.length) {
    const rows = Object.values(session.match).sort((a, b) => b.pts - a.pts);
    return message.reply(`🏁 **FIN FF QUIZ (10 Q)**\n${rows.length ? rows.map((r, i) => `${i + 1}. ${r.name}: +${r.pts} pts`).join("\n") : "Aucun point."}`);
  }
  const cur = session.list[session.idx];
  const body = `🎮 **Q${session.idx + 1}/10** [${cur.d} | +${PTS[cur.d]} pts | 30s]\n❓ ${cur.q}\n\n${cur.o.join("\n")}\n\nRéponds **A, B, C ou D**.`;
  const sent = await message.reply(body);
  const entry = { commandName, session, done: false };
  global.GoatBot.onReply.set(sent.messageID, entry);
  session.timer = setTimeout(async () => {
    session.timer = null;
    if (entry.done) return;
    entry.done = true;
    global.GoatBot.onReply.delete(sent.messageID);
    await message.reply(`⏰ Temps écoulé ! Réponse : **${cur.a}** — ${cur.e}`).catch(() => {});
    session.idx++;
    await nextStep({ message, session, commandName, usersData }).catch(() => {});
  }, 30000);
}

module.exports = {
  config: { name: "ffquiz", version: "3.3.0", author: "GoatBot", countDown: 3, role: 0, shortDescription: { fr: "Quiz FF 60Q (10/partie, 30s)" }, category: "jeux", guide: { fr: "{pn} | {pn} top | {pn} score" } },
  onReply: async function ({ message, event, Reply, usersData, commandName }) {
    const { session } = Reply;
    if (!session || Reply.done) return;
    const ans = (event.body || "").trim().toUpperCase();
    if (!["A", "B", "C", "D"].includes(ans)) return;
    const cur = session.list[session.idx];
    if (ans !== cur.a) return message.reply(`❌ ${ans} incorrect.`);
    Reply.done = true;
    clearTimer(session);
    global.GoatBot.onReply.delete(Reply.messageID);
    const name = (await usersData.getName(event.senderID).catch(() => null)) || "Joueur";
    const pts = PTS[cur.d] || 10;
    const scores = await loadScores();
    scores[event.senderID] = scores[event.senderID] || { name, pts: 0, wins: 0 };
    scores[event.senderID].name = name;
    scores[event.senderID].pts += pts;
    scores[event.senderID].wins += 1;
    await saveScores(scores);
    session.match[event.senderID] = session.match[event.senderID] || { name, pts: 0 };
    session.match[event.senderID].pts += pts;
    await message.reply(`✅ **${name}** (${ans}) +${pts} pts ! ${cur.e}`);
    session.idx++;
    await nextStep({ message, session, commandName, usersData });
  },
  onStart: async function ({ message, event, args, commandName, usersData }) {
    const sub = (args[0] || "").toLowerCase();
    const scores = await loadScores();
    const sorted = Object.entries(scores).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.pts - a.pts);
    if (sub === "top") return message.reply(sorted.length ? `🏆 **TOP 10 FF QUIZ**\n` + sorted.slice(0, 10).map((p, i) => `${i + 1}. ${p.name} — ${p.pts} pts`).join("\n") : "Aucun score.");
    if (sub === "score") {
      const i = sorted.findIndex((p) => p.id === event.senderID);
      return message.reply(i === -1 ? "0 pt." : `👤 ${sorted[i].name}: ${sorted[i].pts} pts (#${i + 1})`);
    }
    const session = { list: shuffle(Q).slice(0, 10), idx: 0, match: {}, timer: null };
    await message.reply("🔥 **FF QUIZ — 10 QUESTIONS (30s/Q)**");
    await nextStep({ message, session, commandName, usersData });
  }
};
  
