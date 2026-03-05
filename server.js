// whatsapp-server/server.js
// Run this on your LOCAL machine (not on Netlify/Vercel)
// Commands:
//   npm install express whatsapp-web.js qrcode-terminal
//   node server.js
//
// On first run, scan the QR code with your WhatsApp to link the session.
// After that it stays connected silently.

const express    = require("express");
const { Client, LocalAuth } = require("whatsapp-web.js");
const qrTerminal = require("qrcode-terminal");

const app  = express();
app.use(express.json());

// ─── Message queue with anti-spam delay ─────────────────────────────────────
const queue = [];
let processing = false;
const MIN_DELAY = 5000;  // 5 seconds minimum between messages
const MAX_DELAY = 10000; // 10 seconds maximum

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function processQueue() {
  if (processing || queue.length === 0) return;
  processing = true;
  while (queue.length > 0) {
    const { phone, studentName, time, resolve } = queue.shift();
    try {
      await sendWhatsApp(phone, studentName, time);
      resolve({ ok: true });
    } catch (e) {
      console.error("[WA] Send failed:", e.message);
      resolve({ ok: false, error: e.message });
    }
    if (queue.length > 0) {
      // Random delay 5–10 seconds between messages (anti-spam)
      const delay = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY);
      console.log(`[WA] Waiting ${(delay/1000).toFixed(1)}s before next message…`);
      await sleep(delay);
    }
  }
  processing = false;
}

// ─── WhatsApp client ─────────────────────────────────────────────────────────
let waReady = false;

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: ".wwebjs_auth" }),
  puppeteer: {
    headless: true,
    protocolTimeout: 60000,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--no-first-run",
      "--no-zygote",
      "--disable-gpu",
      "--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    ],
  },
  webVersionCache: {
    type: "remote",
    remotePath: "https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1015901008-alpha.html",
  },
});

client.on("qr", qr => {
  console.log("\n📱 Scan this QR code with WhatsApp on your phone:\n");
  qrTerminal.generate(qr, { small: true });
  console.log("\nWaiting for scan…\n");
});

client.on("ready", () => {
  waReady = true;
  console.log("✅ WhatsApp connected and ready!");
});

client.on("disconnected", reason => {
  waReady = false;
  console.warn("⚠️  WhatsApp disconnected:", reason);
});

client.initialize();

// ─── Send a WhatsApp message ─────────────────────────────────────────────────
async function sendWhatsApp(phone, studentName, time) {
  if (!waReady) throw new Error("WhatsApp not ready yet");

  // Normalize phone — strip non-digits, ensure country code
  let number = phone.replace(/\D/g, "");
  // If starts with 0, assume Sri Lanka (+94)
  if (number.startsWith("0")) number = "94" + number.slice(1);
  // If no country code (10 digits), assume +94
  if (number.length === 9) number = "94" + number;

  const chatId = number + "@c.us";

  // Sinhala + English message
  const msg =
    `ආයුබෝවන්! 🙏\n` +
    `*${studentName}* අද දින *${time}* ට පන්තියට පැමිණි බව කරුණාවෙන් දැනුම් දෙමු.\n\n` +
    `Dear Parent,\n` +
    `*${studentName}* has arrived at school today at *${time}*.\n\n` +
    `— Nexus Academy 🏫`;

  await client.sendMessage(chatId, msg);
  console.log(`[WA] ✓ Sent to ${number} for ${studentName}`);
}

// ─── API endpoint called by Next.js ─────────────────────────────────────────
app.post("/send", async (req, res) => {
  const { phone, studentName, time } = req.body;

  if (!phone || !studentName) {
    return res.status(400).json({ error: "Missing phone or studentName" });
  }

  if (!waReady) {
    return res.status(503).json({ error: "WhatsApp not connected yet. Please wait." });
  }

  // Add to queue (non-blocking — returns immediately)
  const result = await new Promise(resolve => {
    queue.push({ phone, studentName, time: time || new Date().toLocaleTimeString(), resolve });
    processQueue();
  });

  res.json(result);
});

app.get("/status", (req, res) => {
  res.json({ ready: waReady, queued: queue.length });
});

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3333;
app.listen(PORT, () => {
  console.log(`\n🚀 WhatsApp server running on http://localhost:${PORT}`);
  console.log(`   Status: GET  http://localhost:${PORT}/status`);
  console.log(`   Send:   POST http://localhost:${PORT}/send\n`);
});
