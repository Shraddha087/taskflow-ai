require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

for (const key of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key} (see server/.env.example)`);
    process.exit(1);
  }
}

const port = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(port, () => console.log(`API listening on :${port} (AI: ${process.env.ANTHROPIC_API_KEY ? 'Claude' : 'mock'})`));
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
