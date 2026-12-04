const createError = require('http-errors');
const express = require('express');
const logger = require('morgan');


// The MongoDB connection is made in bin/www (npm start), not here, so
// the tests can load the app and connect to their own test database.

const indexRouter = require('./routes/indexRouter');
const usersRouter = require('./routes/users/usersRouter');
const productRouter = require('./routes/product/productsRouter');

const app = express();


app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));


app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/api/products', productRouter);


// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.json({ message: "error", error: err }); 
});

module.exports = app;
