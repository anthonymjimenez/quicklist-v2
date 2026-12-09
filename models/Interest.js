const mongoose = require("mongoose");

// One record per feature, using the feature's name as its id.
const InterestSchema = new mongoose.Schema({
  _id: String,
  count: {
    type: Number,
    default: 0,
    min: 0,
  },
});

module.exports = mongoose.model("Interest", InterestSchema);
