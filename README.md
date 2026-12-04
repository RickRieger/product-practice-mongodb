# Product and User API with MongoDB

[![Tests](https://github.com/RickRieger/product-practice-mongodb/actions/workflows/tests.yml/badge.svg)](https://github.com/RickRieger/product-practice-mongodb/actions/workflows/tests.yml)

**No live site.** This is an API that runs on your own computer and saves to a MongoDB database; GitHub Pages can only host static files. The badge above shows the latest test run on GitHub Actions, which starts its own MongoDB to run them.

A practice project from the **Code Immersives** bootcamp in New York City (**May 2021**), the week after my [recipe API](https://github.com/RickRieger/homework-practice-mongodb). It's an **Express** app made with **Express Generator** that saves to **MongoDB** through **Mongoose**, with full **CRUD** (create, read, update, delete) for two kinds of document:

- **products**, written in the controller-and-router style from class
- **users**, whose passwords are hashed with **bcrypt** before they're saved

## The routes

| CRUD | Route | Send | Answers |
| --- | --- | --- | --- |
| Read | `GET /api/products/get-all-products` | | every product |
| Read | `GET /api/products/get-product-by-id/:id` | | the product, or a 404 |
| Create | `POST /api/products/create-product` | `{ "productName": "pants" }` | the saved product with its `_id` |
| Update | `PUT /api/products/update-product-by-id/:id` | `{ "productName": "shorts" }` | the product after the change, or a 404 |
| Delete | `DELETE /api/products/delete-product-by-id/:id` | | the deleted product, or a 404 |
| Read | `GET /users/get-all-users` | | every user |
| Create | `POST /users/create-user` | `firstName`, `lastName`, `email`, `username`, `password` | the saved user |
| Update | `PUT /users/update-user-by-id/:id` | any of those fields | the user after the change, or a 404 |
| Delete | `DELETE /users/delete-user-by-id/:id` | | the deleted user, or a 404 |

Every answer is JSON, shaped `{ "message": "success", "data": ... }`. A user's password hash is never sent back.

The rules:

- `productName` is required. Every user field is required, the email must look like an email, and an email or username can only be used once (409 when taken).
- A missing or blank field answers 400. So does an id that isn't a MongoDB ObjectId (24 hex characters).
- `GET /`, `GET /api/products` and `GET /users` list the routes.

## Run it

You need **MongoDB** running. Use [MongoDB Community Server](https://www.mongodb.com/try/download/community) on your computer, or point `MONGODB_URI` at any MongoDB you have, such as a free Atlas cluster.

```bash
npm ci
npm start        # http://localhost:3000, saving to mongodb://localhost:27017/express-mongodb-intro
npm run dev      # same, but restarts when you save a file
```

To use another database: `MONGODB_URI="mongodb://..." npm start`. If MongoDB isn't reachable, the server still starts and says so in the terminal.

In a second terminal (on Windows PowerShell, type `curl.exe` instead of `curl`):

```bash
curl -X POST http://localhost:3000/api/products/create-product \
     -H "Content-Type: application/json" -d '{"productName": "pants"}'
curl http://localhost:3000/api/products/get-all-products
curl -X POST http://localhost:3000/users/create-user \
     -H "Content-Type: application/json" \
     -d '{"firstName": "Ada", "lastName": "Lovelace", "email": "ada@example.com", "username": "ada", "password": "choose-one"}'
```

## How it works

Each kind of document has three layers, in its own folder under [`routes`](routes):

| Layer | Products | Users | Its job |
| --- | --- | --- | --- |
| model | [`Products.js`](routes/product/model/Products.js) | [`User.js`](routes/users/model/User.js) | the **schema**: what a document looks like, and its rules |
| controller | [`productController.js`](routes/product/controller/productController.js) | [`userController.js`](routes/users/controller/userController.js) | talks to the database through the model |
| router | [`productsRouter.js`](routes/product/productsRouter.js) | [`usersRouter.js`](routes/users/usersRouter.js) | connects each path to its code |

**Two styles.** The product controller only talks to the database and returns a promise; the router handles the request and response. The user controller's functions are the route handlers themselves: they read `req`, call the database and send the response, so the router is only a list of paths. Both work; the second has fewer files to jump between.

**Callbacks, promises, `async`/`await`.** In class, the user controller was written three times: first with callbacks, then with promises (`.then().catch()`), then with `async`/`await`. Those versions (`userController-v1.js` to `-v3.js`) are still in the history at [commit daffca8](https://github.com/RickRieger/product-practice-mongodb/tree/daffca8/routes/users/controller). Mongoose 7 removed callbacks, so all the code now uses `async`/`await`.

**Passwords.** bcrypt turns a password into a **hash** with a random **salt**. The hash can check a password later (`bcrypt.compare`), but the password can't be worked out from it. Only the hash is saved, and the schema leaves it out of every response:

```js
userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    return ret;
  },
});
```

**Errors.** [`routes/handleError.js`](routes/handleError.js) turns a database error into a short JSON answer: 400 for a broken rule or a bad id, 409 for a taken email or username, and a plain 500 for anything else, with the details logged on the server. A `null` result (no document has that id) answers 404.

[`bin/www`](bin/www), the start script that Express Generator makes, connects to MongoDB and starts the server. [`app.js`](app.js) only sets up the app, so the tests can load it on its own.

## Run the tests

```bash
npm test   # expected: 12 passing (7 of them need MongoDB)
```

[`app.test.js`](app.test.js) uses **Node's built-in test runner** and sends real requests with `fetch`:

- five tests need no database: the route lists, the 404 and bad-JSON answers, a simulated database error, and requests refused before reaching the database
- seven save real products and users in a separate test database (`MONGODB_URI`, or `product-practice-mongodb-test` on localhost), which they empty before and after. They check that passwords are saved as bcrypt hashes and never sent back.

On **GitHub Actions**, the workflow starts MongoDB 7 as a service, so all twelve run on every push and pull request.

## Cleanup log

### 2026-12-04

My four commits from May 25 to 30, 2021 built both sets of CRUD routes, and they worked. This repo had no README. The biggest issue was with passwords, and the rest came from error handling, the Express Generator starter code and packages that had aged.

**1. Passwords**

*Why:* `create-user` hashed the password, but `update-user-by-id` passed the request body straight to the database, so a new password was saved as **plain text**. It's now hashed too, and only the user fields can be changed. Every response also included the password hash, which the client never needs. The schema now leaves it out.

```js
// before: whatever was sent was saved, including a plain-text password
let updatedUser = await User.findByIdAndUpdate({ _id: id }, req.body, { new: true });

// after (shortened)
if (changes.password !== undefined) {
  changes.password = await hashPassword(changes.password);
}
const updatedUser = await User.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });
```

**2. Errors sent the error object**

*Why:* the product routes answered `{ message: "Error", error: err }`, and the app's error handler did the same for every other error. The client got database details, or a stack trace for a mistyped path. Errors now answer a short message, and the details are logged on the server. An id that isn't an ObjectId answered 500 (server error), and now answers 400.

```js
// before
res.status(500).json({ message: "Error", error: err });

// after
handleError(res, err);   // 400 "Please send a productName", 400 "That isn't a valid id", ...
```

**3. Missing data was saved**

*Why:* the schemas had no rules, so a product with no name, or a user with no email, was saved. The fields are now `required` and trimmed, so text of only spaces doesn't count. Emails must look like emails, and an email or username can't be used twice. Creating a user without a password failed inside bcrypt with a 500, and now answers 400 "Please send a password".

**4. Not found answered "success"**

*Why:* an id with no document answered 200 (OK) with `"data": null`, on get, update and delete. It now answers 404.

**5. Mongoose 5 to 8, and the other packages**

*Why:* `npm audit` reported 14 advisories (2 critical). Mongoose's critical one is only fixed in a newer major version. Mongoose 7 removed callbacks, so the product controller now returns promises and the routes use `async`/`await`. Mongoose 8 removed `findByIdAndRemove`, so both delete routes use `findByIdAndDelete`. Express, Morgan and http-errors are updated. Now 0 advisories.

**6. Leftovers**

*Why:* to remove code that wasn't used:

- the earlier user controllers and routers from class (v1 to v3; see [How it works](#how-it-works)). The v1 and v2 routers loaded the current controller, so they would have crashed if used.
- Express Generator's `routes/users.js` and `cookie-parser`, which has an advisory with no fix
- `uninstall`, an empty placeholder package that nothing used
- debugging `console.log`s, a stray `clearImmediate` at the end of the user controller, and the test messages at `/api/products` and `/users`, which now list the routes

**7. The database address, `node_modules`, tests**

*Why:*

- the address was fixed in `app.js`. It now comes from `MONGODB_URI`, with the same local database as the default, and the connection moved to `bin/www` so the tests can use their own database
- all 1,058 installed package files were committed in the first commit, before the `.gitignore`, so they're now removed from the repo
- `package.json` was still named `express-generator-demo`, and now has `npm run dev` and `npm test`
- the 12 tests are new

**8. README**

*Why:* there wasn't one.
