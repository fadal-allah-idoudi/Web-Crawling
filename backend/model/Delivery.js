
const mongoose = require("mongoose");

const DeliverySchema = new mongoose.Schema({
  business_name: {
    type: String,
    required: true,
  },
  category: {
    type: String,
  },
  full_address: {
    type: String,
  },
  ville: {
    type: String,
  },
  phone: {
    type: String,
  },
  email: {
    type: String,
  },
  website: {
    type: String,
  },
  facebook: {
    type: String,
  },
  instagram: {
    type: String,
  },rating: {
    type: String,
  },
  userRatingCount: {
    type: String,
  },
});

const Delivery = mongoose.model("Delivery", DeliverySchema);

module.exports = Delivery;