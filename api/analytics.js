module.exports = function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  res.status(200).json({ total_documents: 4, total_queries: 0, resolved_queries: 0, open_tickets: 0, note: "Query and ticket counts are stored locally in the current browser for this demo." });
};

