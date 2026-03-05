# WhatsApp Attendance Notification Server

This runs **locally on your computer** alongside your Next.js app.
It uses `whatsapp-web.js` to send messages via your WhatsApp account.

## Setup (one time)

```bash
cd whatsapp-server
npm install
node server.js
```

On first run, a **QR code** will appear in the terminal.
Open WhatsApp on your phone → Linked Devices → Link a Device → scan it.

The session is saved — you only need to scan once.

## How it works

```
Student QR scanned
      ↓
Next.js marks attendance in Supabase
      ↓
Calls POST /api/whatsapp-notify (Next.js API route)
      ↓
API route forwards to http://localhost:3333/send
      ↓
WhatsApp server sends message to parent (5–10s delay between messages)
```

## Message sent to parent

```
ආයුබෝවන්! 🙏
[Student Name] අද දින [Time] ට පන්තියට පැමිණි බව කරුණාවෙන් දැනුම් දෙමු.

Dear Parent,
[Student Name] has arrived at school today at [Time].

— Nexus Academy 🏫
```

## Requirements

- Node.js 16+
- Google Chrome or Chromium installed (used by Puppeteer internally)
- Your WhatsApp number must be active on your phone

## Phone number format (in student profiles)

Enter parent phone numbers in student profiles like:
- `0771234567` (Sri Lanka — auto-converts to +94771234567)
- `+94771234567` (international format)
- `+1234567890` (any country)

## Status check

While running, visit: http://localhost:3333/status
Returns: `{ "ready": true, "queued": 0 }`

## Notes

- The server must run on the **same machine** as your Next.js dev server
- For production (Netlify/Vercel), run this server on a home PC or Raspberry Pi
  and set the `WA_SERVER_URL` environment variable in your deployment to point to it
- Anti-spam: 5–10 second random delay between messages to avoid WhatsApp bans
