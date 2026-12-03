import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function main() {
  const resetMenu = process.argv.includes('--reset');
  await connectDB();
  const result = await seedDatabase({ resetMenu });
  console.log(
    `Seed complete in database "${mongoose.connection.name}" (collection: menu_data). Inserted ${result.insertedMenu}, total dishes: ${result.totalMenu}.`
  );
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

