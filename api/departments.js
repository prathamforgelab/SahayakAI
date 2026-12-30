module.exports = function handler(_req, res) {
  res.status(200).json({ departments: ["All", "Procurement", "Finance", "HR", "Administration", "IT"] });
};

