require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Post = require('../models/Post');
const Reply = require('../models/Reply');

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

const SAMPLE_POSTS = [
  {
    authorEmail: 'alex.staff@brewandbean.test',
    title: 'Welcome to the Brew & Bean Community Board!',
    body: 'Share your favorite drinks, tasting notes, and ideas for weekend acoustic nights. Keep things friendly and warm!',
    category: 'general',
    isPinned: true,
  },
  {
    authorEmail: 'maya@brewandbean.test',
    title: 'Ethiopian Yirgacheffe Pour-Over Notes',
    body: 'Tried the single-origin Yirgacheffe this morning—bright bergamot and jasmine aroma with a super clean finish.',
    category: 'drinks',
  },
  {
    authorEmail: 'jordan@brewandbean.test',
    title: 'Friday Evening Latte Art Jam?',
    body: 'Would anyone be interested in a casual latte art throwdown or demo this Friday around 6 PM?',
    category: 'events',
  },
  {
    authorEmail: 'maya@brewandbean.test',
    title: 'Oat Milk Cortado Appreciation Post',
    body: 'Just wanted to say the barista team nailed the microfoam on the oat cortado today. Best mid-afternoon pick-me-up.',
    category: 'drinks',
  },
  {
    authorEmail: 'jordan@brewandbean.test',
    title: 'More Outlets Near the Window Counter',
    body: 'Love working from the sunny window seats—adding one more power strip there would be amazing for remote work mornings.',
    category: 'feedback',
  },
  {
    authorEmail: 'alex.staff@brewandbean.test',
    title: 'Seasonal Cardamom Honey Cold Brew Launch',
    body: 'Starting this Saturday we are pouring our small-batch Cardamom Honey Cold Brew. Let us know what you think!',
    category: 'drinks',
  },
  {
    authorEmail: 'maya@brewandbean.test',
    title: 'Book Swap Shelf Idea',
    body: 'Could we set up a small take-a-book, leave-a-book corner by the pastry counter?',
    category: 'general',
  },
];

async function seedDatabase() {
  await connectDB();

  const usersByEmail = {};
  for (const sample of SAMPLE_USERS) {
    let user = await User.findOne({ email: sample.email });
    if (user) {
      console.log(`Skipped existing user: ${sample.email} (${user.role})`);
    } else {
      user = await User.create(sample);
      console.log(`Created user: ${user.email} (${user.role})`);
    }
    usersByEmail[sample.email] = user;
  }

  const existingPostCount = await Post.countDocuments();
  if (existingPostCount === 0) {
    const createdPosts = [];
    for (const item of SAMPLE_POSTS) {
      const author = usersByEmail[item.authorEmail];
      if (!author) continue;
      const post = await Post.create({
        author: author._id,
        title: item.title,
        body: item.body,
        category: item.category,
        isPinned: Boolean(item.isPinned),
      });
      createdPosts.push(post);
    }

    if (createdPosts[1] && usersByEmail['jordan@brewandbean.test']) {
      await Reply.create({
        post: createdPosts[1]._id,
        author: usersByEmail['jordan@brewandbean.test']._id,
        body: 'Totally agree—the jasmine finish is incredible iced too!',
      });
    }
    console.log(`Seeded ${createdPosts.length} sample posts.`);
  } else {
    console.log(`Skipped post seeding (${existingPostCount} posts already exist).`);
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
