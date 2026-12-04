const mongoose = require("mongoose");

// The schema says what a product document looks like, and its rules.
// trim removes spaces at the ends, so a name of only spaces counts as empty.
const productSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: [true, "Please send a productName"],
    trim: true,
  },
});

module.exports = mongoose.model("product", productSchema);
