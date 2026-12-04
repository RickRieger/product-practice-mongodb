// The product controller talks to the database through the Product model.
// Each function returns a promise, so the router can wait for it with await.
const Product = require("../model/Products");

module.exports = {
  getAllProducts: function () {
    // Product.find({}) finds every product
    return Product.find({});
  },

  getProductByID: function (id) {
    return Product.findById(id);
  },

  createProduct: function (body) {
    const createdProduct = new Product({
      productName: body.productName,
    });
    return createdProduct.save();
  },

  updateProductByID: function (id, body) {
    // { new: true } returns the product after the change, not before;
    // runValidators checks the schema's rules on updates too
    return Product.findByIdAndUpdate(
      id,
      { productName: body.productName },
      { new: true, runValidators: true }
    );
  },

  deleteProductByID: function (id) {
    // findByIdAndRemove was removed in Mongoose 8; this is its replacement
    return Product.findByIdAndDelete(id);
  },
};
