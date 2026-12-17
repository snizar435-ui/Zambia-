const express = require("express");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(__dirname));

let inquiries = [];
let nextId = 1;

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));

function isZambiaPhone(phone) {
  const clean = String(phone).replace(/[\s-]/g, "");
  const onlyDigits = clean.replace("+", "");
  if (!/^[0-9]+$/.test(onlyDigits)) return false;
  // +260 977 123 456 = 12 digits, 0977 123 456 = 10 digits
  if (clean.startsWith("+2609") && clean.length === 13) return true;
  if (clean.startsWith("09") && clean.length === 10) return true;
  if (clean.startsWith("2609") && clean.length === 12) return true;
  return false;
}

app.post("/api/inquiry", async (req, res) => {
  try {
    const { name, phone, amount, message, consent } = req.body;
    if (!name || !phone || !amount || !message || consent !== "yes") {
      return res.status(400).json({ message: "Please complete all fields." });
    }
    if (!isZambiaPhone(phone)) {
      return res.status(400).json({ message: "Please enter a valid Zambia number e.g. +260 977 123 456" });
    }
    const inquiry = { id: nextId++, name, phone, amount, message, status: "pending", date: new Date().toLocaleString() };
    inquiries.push(inquiry);

    const token = process.env.BOT_TOKEN;
    const chatId = process.env.CHAT_ID;
    if (token && chatId) {
      const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      const text = "<b>New Inquiry #" + inquiry.id + "</b>\n\n<b>Name:</b> " + esc(name) + "\n<b>Phone:</b> " + esc(phone) + "\n<b>Amount:</b> ZMW " + esc(amount) + "\n<b>Message:</b> " + esc(message);
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" })
      });
    }
    res.json({ message: "Your inquiry was sent successfully. Waiting for approval." });
  } catch (e) {
    res.status(500).json({ message: "Unable to send inquiry." });
  }
});

app.get("/api/admin/inquiries", (req, res) => res.json(inquiries));
app.post("/api/admin/inquiries/:id/approve", (req, res) => {
  const item = inquiries.find(i => i.id == req.params.id);
  if (!item) return res.status(404).json({ message: "Not found" });
  item.status = "approved";
  res.json({ message: "Approved" });
});
app.post("/api/admin/inquiries/:id/decline", (req, res) => {
  const item = inquiries.find(i => i.id == req.params.id);
  if (!item) return res.status(404).json({ message: "Not found" });
  item.status = "declined";
  res.json({ message: "Declined" });
});

app.listen(PORT, () => console.log("Server running on port " + PORT));
