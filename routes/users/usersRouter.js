// Routes under /users. The handlers are in the user controller.
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  createUser,
  updateUserByID,
  deleteUserByID,
} = require("./controller/userController");

const ROUTES = [
  "GET /users/get-all-users",
  "POST /users/create-user",
  "PUT /users/update-user-by-id/:id",
  "DELETE /users/delete-user-by-id/:id",
];

// GET /users : the routes in this router
router.get("/", function (req, res) {
  res.json({ routes: ROUTES });
});
router.get("/get-all-users", getAllUsers);
router.post("/create-user", createUser);
router.put("/update-user-by-id/:id", updateUserByID);
router.delete("/delete-user-by-id/:id", deleteUserByID);

module.exports = router;
