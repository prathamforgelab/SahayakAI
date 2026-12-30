const documents = require("../lib/documents");

const stopWords = new Set(["a", "an", "and", "are", "about", "for", "from", "help", "how", "i", "in", "is", "it", "me", "my", "of", "on", "please", "the", "to", "with", "what", "when", "where"]);

function tokens(value) {
  return new Set(String(value || "").toLowerCase().match(/[a-z0-9]+/g)?.filter((word) => word.length > 1 && !stopWords.has(word)) || []);
}

function retrieve(message, department) {
  const query = tokens(message);
  if (!query.size) return [];
  const candidates = documents.filter((document) => !department || department === "All" || document.department === department);
  return candidates.map((document) => {
    const words = tokens(`${document.title} ${document.department} ${document.text}`);
    const matched = [...query].filter((word) => words.has(word)).length;
    return { document, score: matched / Math.max(1, Math.sqrt(query.size * words.size)) };
  }).filter((item) => item.score >= 0.06).sort((a, b) => b.score - a.score).slice(0, 2)
    .map(({ document, score }) => ({ ...document, score: Number(score.toFixed(3)) }));
}

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const message = String(req.body?.message || "").trim();
  const department = String(req.body?.department || "Procurement");
  if (!message) return res.status(400).json({ error: "Message is required" });
  if (message.length > 2000) return res.status(413).json({ error: "Message is too long" });

  const sources = retrieve(message, department);
  const content = sources.length
    ? `Based on the verified demo knowledge for ${sources[0].department}, review ${sources[0].title}, Section ${sources[0].section}, and check the required details and supporting document before continuing. Please verify the applicable official government procedure before using this in a real workflow.`
    : "I couldn't find enough information in the verified demo knowledge base to answer confidently. You can raise a helpdesk request for an officer.";

  res.status(200).json({ id: `SAH-${Date.now().toString(36)}`, role: "assistant", content, sources, created_at: new Date().toISOString() });
};

