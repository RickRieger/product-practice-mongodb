const mongoose = require("mongoose");

// The schema says what a user document looks like, and its rules.
const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, "Please send a firstName"],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, "Please send a lastName"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Please send an email"],
    trim: true,
    lowercase: true,
    unique: true,
    match: [/^\S+@\S+\.\S+$/, "Please send a valid email"],
  },
  // only the bcrypt hash is saved, never the password itself
  password: {
    type: String,
    required: true,
  },
  username: {
    type: String,
    required: [true, "Please send a username"],
    trim: true,
    unique: true,
  },
});

// Leave the password hash out whenever a user is sent as JSON
userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model("user", userSchema);
