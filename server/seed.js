// npm run seed         adds missing demo records
// npm run seed:reset   deletes all StravLite data and starts fresh
import mongoose from 'mongoose';
import { seedDatabase } from './seedData.js';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stravlite';
const reset = process.argv.includes('--reset');

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
const added = await seedDatabase({ reset });
console.log(
  `Database "${mongoose.connection.name}": ${reset ? 'reset, ' : ''}${added} demo records added.`
);
await mongoose.disconnect();
