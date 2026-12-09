const Interest = require("../models/Interest");

const MAIN_MODE = "main-mode";

exports.getMainModeInterest = async (req, res) => {
  const record = await Interest.findById(MAIN_MODE);
  return res.status(200).json({ success: true, count: record ? record.count : 0 });
};

exports.addMainModeInterest = async (req, res) => {
  const { count } = await Interest.findByIdAndUpdate(
    MAIN_MODE,
    { $inc: { count: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return res.status(200).json({ success: true, count });
};
