// Starts the API: connect to MongoDB first, then listen for requests.
import mongoose from 'mongoose';
import app from './app.js';

const port = process.env.PORT || 3001;
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stravlite';

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
} catch (error) {
  console.error('Could not connect to MongoDB. Is it running? (npm run db)');
  console.error(error.message);
  process.exit(1);
}

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`StravLite API on port ${port}, database "${mongoose.connection.name}"`);
});
