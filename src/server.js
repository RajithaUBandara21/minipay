require('dotenv').config();
const { createDb } = require('./db');
const { createApp } = require('./app');

const db = createDb(process.env.DB_FILE || 'minipay.sqlite3');
const app = createApp(db);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`minipay listening on port ${PORT}`);
});
