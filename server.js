// server.js — Serveur de suivi d'ouverture de mails via pixel invisible
//
// Principe :
// 1. On génère un identifiant unique pour chaque mail envoyé (/api/new)
// 2. On insère dans le mail HTML une balise <img> pointant vers /px/<id>.gif
// 3. Quand le destinataire ouvre le mail, son client mail charge cette image
// 4. Le serveur enregistre l'ouverture (date, heure, user-agent, IP) et
//    répond avec une image transparente 1x1 pixel

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());

const DATA_DIR = path.join(__dirname, "data");
const TRACKS_FILE = path.join(DATA_DIR, "tracks.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(TRACKS_FILE)) fs.writeFileSync(TRACKS_FILE, "{}");

// --- Utilitaires de stockage (fichier JSON, simple, pas de DB à installer) ---
function loadTracks() {
  return JSON.parse(fs.readFileSync(TRACKS_FILE, "utf-8"));
}
function saveTracks(tracks) {
  fs.writeFileSync(TRACKS_FILE, JSON.stringify(tracks, null, 2));
}

// Image GIF transparente 1x1, en dur (43 octets)
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7",
  "base64"
);

// --- Créer un nouveau suivi pour un mail ---
// POST /api/new  body: { "label": "Relance client Dupont" }
// -> renvoie l'id, l'URL du pixel, et le snippet HTML prêt à coller dans le mail
app.post("/api/new", (req, res) => {
  const label = (req.body && req.body.label) || "sans titre";
  const id = uuidv4();
  const tracks = loadTracks();

  tracks[id] = {
    label,
    createdAt: new Date().toISOString(),
    opens: [],
  };
  saveTracks(tracks);

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const pixelUrl = `${baseUrl}/px/${id}.gif`;

  res.json({
    id,
    label,
    pixelUrl,
    htmlSnippet: `<img src="${pixelUrl}" width="1" height="1" style="display:none" alt="" />`,
  });
});

// --- Le pixel lui-même ---
// GET /px/:id.gif
app.get("/px/:id.gif", (req, res) => {
  const { id } = req.params;
  const tracks = loadTracks();

  if (tracks[id]) {
    tracks[id].opens.push({
      timestamp: new Date().toISOString(),
      ip: req.ip,
      userAgent: req.get("User-Agent") || "inconnu",
    });
    saveTracks(tracks);
  }
  // On répond toujours avec l'image, même si l'id est inconnu,
  // pour ne jamais faire échouer le chargement dans le mail.
  res.set("Content-Type", "image/gif");
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.send(TRANSPARENT_GIF);
});

// --- Consulter le détail d'un suivi ---
app.get("/api/opens/:id", (req, res) => {
  const tracks = loadTracks();
  const track = tracks[req.params.id];
  if (!track) return res.status(404).json({ error: "id inconnu" });
  res.json(track);
});

// --- Lister tous les suivis (pour le tableau de bord) ---
app.get("/api/opens", (req, res) => {
  const tracks = loadTracks();
  const list = Object.entries(tracks).map(([id, t]) => ({
    id,
    label: t.label,
    createdAt: t.createdAt,
    openCount: t.opens.length,
    lastOpen: t.opens.length ? t.opens[t.opens.length - 1].timestamp : null,
  }));
  res.json(list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

// --- Tableau de bord HTML ---
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur de suivi de mails lancé sur http://localhost:${PORT}`);
});
