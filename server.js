// server.js (CommonJS, run with `node server.js`)
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const fs = require("fs");
const OpenAI = require("openai");

const app = express();
app.use(bodyParser.json());

// Read CV file (optional). If missing, use fallback text.
let cvText = "No CV loaded. Create cv.txt in project root with your resume text.";
try {
  cvText = fs.readFileSync("cv.txt", "utf8");
} catch (e) {
  console.log("⚠️ cv.txt not found — using fallback CV text.");
}

// OpenAI client (only used if OPENAI_API_KEY present)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || undefined,
});

// Health check
app.get("/api/health", (req, res) => res.json({ ok: true }));

// Chat about CV
app.post("/api/chat", async (req, res) => {
  const { question } = req.body || {};
  if (!question) return res.status(400).json({ error: "question required" });

  try {
    // If API key not set, return a safe dummy response for testing
    if (!process.env.OPENAI_API_KEY) {
      console.log("🔁 OPENAI_API_KEY not set — returning dummy response.");
      return res.json({
        answer: `Dummy reply: I see your CV includes: ${cvText.slice(0, 120)}... Ask something specific.`,
      });
    }

    // Call OpenAI (chat completion)
    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: `You are an assistant that answers only using the following CV text:\n\n${cvText}` },
        { role: "user", content: question },
      ],
      max_tokens: 400,
    });

    const answer = resp?.choices?.[0]?.message?.content ?? "No answer returned";
    return res.json({ answer });
  } catch (err) {
    console.error("❌ server /api/chat error:", err);
    // Return JSON error (so frontend doesn't get HTML)
    return res.status(500).json({ error: err.message || String(err) });
  }
});

// Send email
app.post("/api/send-email", async (req, res) => {
  const { to, subject, body } = req.body || {};
  if (!to || !subject || !body) return res.status(400).json({ error: "to, subject, body required" });

  try {
    // Safe fallback: if no SMTP creds, don't crash
    if (!process.env.SMTP_HOST && !process.env.EMAIL_USER) {
      console.log("🔁 No SMTP config; skipping real send. Returning simulated success.");
      return res.json({ success: true, message: "Simulated send (no SMTP configured)." });
    }

    // create transporter; supports SMTP or Gmail via env vars
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || undefined,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : process.env.EMAIL_USER
        ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        : undefined,
    });

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      text: body,
    });

    console.log("✉️ Email sent:", info?.messageId ?? info);
    return res.json({ success: true, message: "Email sent", info });
  } catch (err) {
    console.error("❌ server /api/send-email error:", err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

// Start server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 MCP server running on http://localhost:${PORT}`));
