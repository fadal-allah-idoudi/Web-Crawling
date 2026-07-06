
const mongoose = require("mongoose");

const HotelSchema = new mongoose.Schema({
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
  },
  ALCOHOL: {
    type: String,
  },rating: {
    type: String,
  },
  userRatingCount: {
    type: String,
  },
  
});

const Hotel = mongoose.model("Hotel", HotelSchema);

module.exports = Hotel;