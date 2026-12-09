const mongoose = require("mongoose");

const isHttpUrl = (value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch (error) {
    return false;
  }
};

const ItemsSchema = new mongoose.Schema({
  title: {
    type: String,
    trim: true,
    maxLength: 300,
  },
  description: {
    type: String,
    maxLength: 5000,
  },
  price: {
    type: Number,
    min: 0,
  },
  availability: Boolean,
  image: String,
  logo: String,
  hostname: String,
  url: {
    type: String,
    required: true,
    validate: { validator: isHttpUrl, message: "Not a valid URL" },
  },
  categories: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
  ],
  createdBy: {
    type: String,
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Item", ItemsSchema);
