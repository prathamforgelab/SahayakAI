const { randomUUID } = require("node:crypto");

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const department = String(req.body?.department || "").trim();
  const question = String(req.body?.question || "").trim();
  const priority = String(req.body?.priority || "Medium");
  const details = String(req.body?.details || "").trim();
  if (!department || !question) return res.status(400).json({ error: "Department and question are required" });
  if (question.length > 2000 || details.length > 4000) return res.status(413).json({ error: "Request details are too long" });
  if (!["Low", "Medium", "High"].includes(priority)) return res.status(400).json({ error: "Invalid priority" });

  res.status(201).json({
    id: `SAH-${randomUUID().slice(0, 8).toUpperCase()}`,
    department,
    question,
    priority,
    details,
    status: "OPEN",
    created_at: new Date().toISOString(),
    note: "This demo ticket is not sent to a real helpdesk.",
  });
};

