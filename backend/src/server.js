const app = require('./app');
const { port, mongoUri } = require('./config/env');
const { connectDatabase } = require('./config/database');

async function startServer() {
  try {
    const databaseConnected = await connectDatabase(mongoUri);

    if (!databaseConnected) {
      console.warn('MONGODB_URI is not set; starting without a database connection.');
    }

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Unable to connect to MongoDB.', error);
    process.exit(1);
  }
}

startServer();
