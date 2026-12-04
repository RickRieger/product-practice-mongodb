// The user controller: each function handles a request and sends the
// response, talking to the database through the User model.
const User = require("../model/User");
// hashing password library
const bcrypt = require("bcryptjs");
const handleError = require("../../handleError");

// The fields a client may set
const FIELDS = ["firstName", "lastName", "email", "username", "password"];

function isBlank(value) {
  return typeof value !== "string" || value.trim() === "";
}

// Returns a hash of the password, made with a random salt
async function hashPassword(password) {
  const createdSalt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, createdSalt);
}

// Answers with the user, or 404 when no user has that id
function sendUser(res, user) {
  if (!user) {
    return res.status(404).json({ message: "No user with that id" });
  }
  res.json({ message: "success", data: user });
}

async function getAllUsers(req, res) {
  try {
    const foundAllUsers = await User.find({});
    res.json({ message: "success", data: foundAllUsers });
  } catch (e) {
    handleError(res, e);
  }
}

async function createUser(req, res) {
  const { password, firstName, lastName, email, username } = req.body;
  if (isBlank(password)) {
    return res.status(400).json({ message: "Please send a password" });
  }
  try {
    const newUser = new User({
      firstName,
      lastName,
      email,
      username,
      password: await hashPassword(password),
    });
    const savedUser = await newUser.save();
    res.json({ message: "success", data: savedUser });
  } catch (e) {
    handleError(res, e);
  }
}

async function updateUserByID(req, res) {
  // only the known fields, so a client can't change _id or add others
  const changes = {};
  for (const field of FIELDS) {
    if (req.body[field] !== undefined) {
      changes[field] = req.body[field];
    }
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ message: `Please send at least one of: ${FIELDS.join(", ")}` });
  }
  try {
    if (changes.password !== undefined) {
      if (isBlank(changes.password)) {
        return res.status(400).json({ message: "Please send a password" });
      }
      changes.password = await hashPassword(changes.password);
    }
    const updatedUser = await User.findByIdAndUpdate(req.params.id, changes, {
      new: true,
      runValidators: true,
    });
    sendUser(res, updatedUser);
  } catch (e) {
    handleError(res, e);
  }
}

async function deleteUserByID(req, res) {
  try {
    sendUser(res, await User.findByIdAndDelete(req.params.id));
  } catch (e) {
    handleError(res, e);
  }
}

module.exports = {
  getAllUsers,
  createUser,
  updateUserByID,
  deleteUserByID,
};
