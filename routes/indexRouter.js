const express = require("express");
const router = express.Router();

// GET / : where to find the routes
router.get("/", function (req, res) {
  res.json({
    message: "Product and user API",
    routes: { products: "GET /api/products", users: "GET /users" },
  });
});

module.exports = router;
