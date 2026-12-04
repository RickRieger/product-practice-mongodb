// Routes under /api/products. The router handles the request and response;
// the controller talks to the database.
const express = require("express");
const router = express.Router();

const productController = require("./controller/productController");
const handleError = require("../handleError");

const ROUTES = [
  "GET /api/products/get-all-products",
  "GET /api/products/get-product-by-id/:id",
  "POST /api/products/create-product",
  "PUT /api/products/update-product-by-id/:id",
  "DELETE /api/products/delete-product-by-id/:id",
];

// Answers with the product, or 404 when no product has that id
// (Mongoose returns null for that, which isn't an error)
function sendProduct(res, product) {
  if (!product) {
    return res.status(404).json({ message: "No product with that id" });
  }
  res.json({ message: "success", data: product });
}

// GET /api/products : the routes in this router
router.get("/", function (req, res) {
  res.json({ routes: ROUTES });
});

router.get("/get-all-products", async function (req, res) {
  try {
    const payload = await productController.getAllProducts();
    res.json({ message: "success", data: payload });
  } catch (err) {
    handleError(res, err);
  }
});

router.get("/get-product-by-id/:id", async function (req, res) {
  try {
    sendProduct(res, await productController.getProductByID(req.params.id));
  } catch (err) {
    handleError(res, err);
  }
});

router.post("/create-product", async function (req, res) {
  try {
    const payload = await productController.createProduct(req.body);
    res.json({ message: "success", data: payload });
  } catch (err) {
    handleError(res, err);
  }
});

router.put("/update-product-by-id/:id", async function (req, res) {
  if (req.body.productName === undefined) {
    return res.status(400).json({ message: "Please send a productName" });
  }
  try {
    sendProduct(res, await productController.updateProductByID(req.params.id, req.body));
  } catch (err) {
    handleError(res, err);
  }
});

router.delete("/delete-product-by-id/:id", async function (req, res) {
  try {
    sendProduct(res, await productController.deleteProductByID(req.params.id));
  } catch (err) {
    handleError(res, err);
  }
});

module.exports = router;
