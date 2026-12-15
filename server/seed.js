require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Exchange = require('./models/Exchange');
const { generateRoadmap } = require('./utils/ai');

const s = (name, category, level) => ({ name, category, level });

const people = [
  {
    name: 'Ayesha Khan',
    email: 'ayesha@example.com',
    department: 'Computer Science',
    semester: 5,
    bio: 'Design student who loves branding, UI layouts and event posters. Looking for a patient Python tutor for automation scripts.',
    weekends: true,
    preferredMode: 'Both',
    offered: [s('Graphic Designing', 'Graphic Design', 'Advanced'), s('Video Editing', 'Video Editing', 'Intermediate')],
    wanted: [s('Python Programming', 'Programming', 'Beginner'), s('Digital Marketing', 'Digital Marketing', 'Beginner')],
  },
  {
    name: 'Hamza Malik',
    email: 'hamza@example.com',
    department: 'Software Engineering',
    semester: 3,
    bio: 'Python & backend builder. Happy to teach Python Programming from scratch in exchange for Graphic Designing.',
    weekends: true,
    preferredMode: 'Both',
    offered: [s('Python Programming', 'Programming', 'Advanced'), s('React & Web Dev', 'Programming', 'Intermediate')],
    wanted: [s('Graphic Designing', 'Graphic Design', 'Beginner')],
  },
  {
    name: 'Sara Raza',
    email: 'sara@example.com',
    department: 'BBA',
    semester: 5,
    bio: 'Edit campus reels, short films and event aftermovies in Premiere Pro.',
    weekends: false,
    preferredMode: 'Online',
    offered: [s('Video Editing', 'Video Editing', 'Advanced'), s('Canva & Social Reels', 'Graphic Design', 'Intermediate')],
    wanted: [s('Python', 'Programming', 'Beginner'), s('SEO', 'Digital Marketing', 'Beginner')],
  },
  {
    name: 'Zain Ahmed',
    email: 'zain@example.com',
    department: 'Computer Science',
    semester: 7,
    bio: 'SEO, Meta Ads and campus growth campaigns. Want to sharpen video editing for reels.',
    weekends: false,
    preferredMode: 'Hybrid',
    offered: [s('Digital Marketing', 'Digital Marketing', 'Advanced'), s('SEO & Analytics', 'Digital Marketing', 'Intermediate')],
    wanted: [s('Video Editing', 'Video Editing', 'Beginner')],
  },
  {
    name: 'Maha Farooq',
    email: 'maha@example.com',
    department: 'Design',
    semester: 2,
    bio: 'Illustrator and poster designer looking to learn social media marketing and branding outreach.',
    weekends: true,
    preferredMode: 'On-Campus',
    offered: [s('Graphic Design', 'Graphic Design', 'Intermediate'), s('Figma UI/UX', 'Graphic Design', 'Intermediate')],
    wanted: [s('Digital Marketing', 'Digital Marketing', 'Beginner'), s('Video Editing', 'Video Editing', 'Beginner')],
  },
  {
    name: 'Usman Khalid',
    email: 'usman@example.com',
    department: 'Artificial Intelligence',
    semester: 4,
    bio: 'JavaScript, React and Python tutor. Excited to swap coding help for UI/UX and Graphic Design.',
    weekends: true,
    preferredMode: 'Both',
    offered: [s('Python & AI Basics', 'Programming', 'Intermediate'), s('JavaScript', 'Programming', 'Advanced')],
    wanted: [s('Graphic Design', 'Graphic Design', 'Beginner'), s('Figma UI/UX', 'Graphic Design', 'Beginner')],
  },
  {
    name: 'Noor Imran',
    email: 'noor@example.com',
    department: 'Media Sciences',
    semester: 6,
    bio: 'Premiere Pro and DaVinci Resolve colorist. Looking to learn automation with Python.',
    weekends: false,
    preferredMode: 'On-Campus',
    offered: [s('Video Editing', 'Video Editing', 'Advanced'), s('Photography', 'Other', 'Intermediate')],
    wanted: [s('Python Programming', 'Programming', 'Beginner')],
  },
  {
    name: 'Bilal Siddiqui',
    email: 'bilal@example.com',
    department: 'Business Analytics',
    semester: 6,
    bio: 'Excel dashboards, SQL and presentation storytelling. Want to learn React web apps.',
    weekends: true,
    preferredMode: 'Online',
    offered: [s('Excel & Power BI', 'Other', 'Advanced'), s('Public Speaking', 'Other', 'Intermediate')],
    wanted: [s('React & Web Dev', 'Programming', 'Beginner')],
  },
];

async function seedDatabase({ reset = true } = {}) {
  if (reset) {
    await Exchange.deleteMany({});
    await User.deleteMany({ email: { $in: people.map((p) => p.email) } });
  } else if ((await User.countDocuments()) > 0) {
    return;
  }

  const password = await bcrypt.hash('password123', 10);
  const users = {};
  for (const p of people) {
    const u = await User.create({ ...p, password });
    users[p.email.split('@')[0]] = u;
  }
  const ayesha = users.ayesha;

  await Exchange.create({
    requester: users.hamza._id,
    recipient: ayesha._id,
    offeredSkill: 'Python Programming',
    requestedSkill: 'Graphic Designing',
    message: 'Hey Ayesha! I can teach you Python from variables to automation scripts if you teach me Graphic Designing.',
    mode: 'Hybrid',
    scheduleNote: 'Saturdays 2:00 PM · Air University Library / Discord',
    totalSessions: 4,
    roadmap: generateRoadmap('Python Programming', 'Graphic Designing', 4),
    messages: [
      { sender: users.hamza._id, text: 'Hey Ayesha! I can teach you Python from variables to automation scripts if you teach me Graphic Designing.' },
    ],
  });

  await Exchange.create({
    requester: ayesha._id,
    recipient: users.usman._id,
    offeredSkill: 'Graphic Designing',
    requestedSkill: 'Python & AI Basics',
    message: 'Hi Usman, would love to trade poster design & Figma tips for Python fundamentals!',
    mode: 'Online',
    scheduleNote: 'Weekends evening',
    totalSessions: 4,
    roadmap: generateRoadmap('Graphic Designing', 'Python & AI Basics', 4),
    messages: [
      { sender: ayesha._id, text: 'Hi Usman, would love to trade poster design & Figma tips for Python fundamentals!' },
    ],
  });

  const zainRoadmap = generateRoadmap('Video Editing', 'Digital Marketing', 4);
  zainRoadmap[0].done = true;
  zainRoadmap[1].done = true;
  await Exchange.create({
    requester: ayesha._id,
    recipient: users.zain._id,
    offeredSkill: 'Video Editing',
    requestedSkill: 'Digital Marketing',
    message: 'Let us swap reels editing for SEO basics!',
    mode: 'Hybrid',
    scheduleNote: 'Wednesdays 4:00 PM',
    status: 'accepted',
    sessionsDone: 2,
    totalSessions: 4,
    roadmap: zainRoadmap,
    sessions: [
      { number: 1, topic: 'Premiere timeline & target persona brief', notes: 'Covered jump cuts and audience hooks.', loggedBy: ayesha._id },
      { number: 2, topic: 'Audio sync & keyword research', notes: 'Shared SEO checklist and audio ducking presets.', loggedBy: users.zain._id },
    ],
    messages: [
      { sender: ayesha._id, text: 'Ready for session 3 this Wednesday!' },
      { sender: users.zain._id, text: 'Awesome, I prepared a live campaign audit for you.' },
    ],
  });

  const mahaRoadmap = generateRoadmap('Figma UI/UX', 'Video Editing', 4);
  mahaRoadmap[0].done = true;
  await Exchange.create({
    requester: users.maha._id,
    recipient: ayesha._id,
    offeredSkill: 'Figma UI/UX',
    requestedSkill: 'Video Editing',
    message: 'Can teach Figma components if you show me Premiere transitions!',
    mode: 'On-Campus',
    scheduleNote: 'Fridays after Jumma',
    status: 'accepted',
    sessionsDone: 1,
    totalSessions: 4,
    roadmap: mahaRoadmap,
    sessions: [
      { number: 1, topic: 'Auto-layout & Premiere workspace setup', notes: 'Great first session at the design lab.', loggedBy: users.maha._id },
    ],
    messages: [{ sender: users.maha._id, text: 'Thanks for session 1! Practicing cuts tonight.' }],
  });

  const noorRoadmap = generateRoadmap('Graphic Designing', 'Video Editing', 4).map((r) => ({ ...r, done: true }));
  await Exchange.create({
    requester: ayesha._id,
    recipient: users.noor._id,
    offeredSkill: 'Graphic Designing',
    requestedSkill: 'Video Editing',
    message: 'Would love to learn DaVinci color grading!',
    mode: 'On-Campus',
    scheduleNote: 'Completed on campus',
    status: 'completed',
    sessionsDone: 4,
    totalSessions: 4,
    roadmap: noorRoadmap,
    sessions: [
      { number: 1, topic: 'Color theory & DaVinci nodes', loggedBy: users.noor._id },
      { number: 2, topic: 'Brand grids & LUT workflow', loggedBy: ayesha._id },
      { number: 3, topic: 'Poster typography & audio mixing', loggedBy: ayesha._id },
      { number: 4, topic: 'Final showcase project', loggedBy: users.noor._id },
    ],
    feedback: [
      { from: ayesha._id, rating: 5, comment: 'Noor explained DaVinci color grading so clearly! Best peer swap.' },
      { from: users.noor._id, rating: 5, comment: 'Ayesha helped me redesign my whole portfolio. Super patient teacher!' },
    ],
  });

  const hsRoadmap = generateRoadmap('Python Programming', 'Video Editing', 4).map((r) => ({ ...r, done: true }));
  await Exchange.create({
    requester: users.hamza._id,
    recipient: users.sara._id,
    offeredSkill: 'Python Programming',
    requestedSkill: 'Video Editing',
    status: 'completed',
    sessionsDone: 4,
    totalSessions: 4,
    roadmap: hsRoadmap,
    feedback: [
      { from: users.sara._id, rating: 5, comment: 'Hamza made Python loops and APIs super easy to understand!' },
      { from: users.hamza._id, rating: 5, comment: 'Sara is awesome at pacing and reel transitions.' },
    ],
  });

  console.log('Seeded demo data. Demo login: ayesha@example.com / password123 (and hamza@example.com)');
}

if (require.main === module) {
  (async () => {
    await connectDB();
    await seedDatabase({ reset: true });
    process.exit(0);
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
