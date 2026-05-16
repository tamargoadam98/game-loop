require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { clerkMiddleware } = require('@clerk/express');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(clerkMiddleware());

app.use('/api/users', require('./routes/users'));
app.use('/api/games', require('./routes/games'));
app.use('/api/interactions', require('./routes/interactions'));
app.use('/api/recommendations', require('./routes/recommendations'));

app.use(require('./middleware/errorHandler'));

module.exports = app;
