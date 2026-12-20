require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const SAMPLE_USERS = [
  {
    name: 'Maya Lin',
    email: 'maya@brewandbean.test',
    password: 'Password123!',
    role: 'customer',
  },
  {
    name: 'Jordan Patel',
    email: 'jordan@brewandbean.test',
    password: 'Password123!',
    role: 'customer',
  },
  {
    name: 'Alex Rivera',
    email: 'alex.staff@brewandbean.test',
    password: 'StaffPassword123!',
    role: 'staff',
  },
];

async function seedUsers() {
  await connectDB();

  for (const sample of SAMPLE_USERS) {
    const existing = await User.findOne({ email: sample.email });
    if (existing) {
      console.log(`Skipped existing user: ${sample.email} (${existing.role})`);
      continue;
    }

    const created = await User.create(sample);
    console.log(`Created user: ${created.email} (${created.role})`);
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seedUsers().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
