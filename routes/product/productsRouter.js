// Routes under /api/products. The router handles the request and response;
// the controller talks to the database.
const express = require("express");
const router = express.Router();

const productController = require("./controller/productController");

router.get("/", function (req, res) {
  res.json({ test: true });
});

router.get("/get-all-products", async function (req, res) {
  try {
    const payload = await productController.getAllProducts();
    res.json({ message: "success", data: payload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});

router.get("/get-product-by-id/:id", async function (req, res) {
  try {
    const payload = await productController.getProductByID(req.params.id);
    res.json({ message: "success", data: payload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});

router.post("/create-product", async function (req, res) {
  try {
    const payload = await productController.createProduct(req.body);
    res.json({ message: "success", data: payload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});

router.put("/update-product-by-id/:id", async function (req, res) {
  try {
    const updatedPayload = await productController.updateProductByID(req.params.id, req.body);
    res.json({ message: "success", data: updatedPayload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});

router.delete("/delete-product-by-id/:id", async function (req, res) {
  try {
    const deletedPayload = await productController.deleteProductByID(req.params.id);
    res.json({ message: "success", data: deletedPayload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});

module.exports = router;
