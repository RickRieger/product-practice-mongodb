// Turns an error from the database into a JSON answer. The client gets a
// short message, never the error object itself, which can include
// database details.
function handleError(res, err) {
  // a document that breaks the schema's rules, such as a missing name
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  }
  // an id that isn't a MongoDB ObjectId (24 hex characters)
  if (err.name === "CastError" && err.path === "_id") {
    return res.status(400).json({ message: "That isn't a valid id" });
  }
  // a value that must be unique, such as an email, is already used
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(409).json({ message: `That ${field} is already taken` });
  }
  console.error(err);
  res.status(500).json({ message: "Error" });
}

module.exports = handleError;
