require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const ContentItem = require(path.join(__dirname, '../models/ContentItem'));

/*
 * Sample content for KAMA so the ministry page can be seen with its tabs full.
 *
 *   node scripts/removeKamaSample.js            add
 *   node scripts/removeKamaSample.js --remove   take it all back out
 *
 * Every record it writes is stamped `updatedBy.name = SAMPLE`, which is both
 * how --remove finds them and how they are told apart from real content in the
 * CMS. Nothing else is touched.
 */

const SAMPLE = 'SAMPLE DATA — remove before launch';
const BY = { id: null, name: SAMPLE };
const REMOVE = process.argv.includes('--remove');
const uid = () => crypto.randomUUID();
const iso = (d) => d.toISOString().split('T')[0];
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

const POSTS = [
  { slug: 'kama-annual-walk-2026', title: 'KAMA Annual Walk raises funds for the widows fund',
    category: 'Update', date: day(-9), author: 'Collins Gift Mzughula',
    excerpt: 'Over a hundred men walked from the Cathedral to Nyali Bridge and back in support of the widows and orphans fund.',
    content: '<p>On Saturday morning the men of KAMA gathered at the Cathedral gates before sunrise for the annual walk. The route took us along Nkrumah Road, through Old Town and out to Nyali Bridge before turning back for a service of thanksgiving in the Cathedral Hall.</p><h3>Why we walk</h3><p>The walk exists to support the widows and orphans fund, which helps families in the parish meet school fees and medical costs. Every shilling raised goes directly to that fund.</p><p>Our thanks to everyone who walked, and to the ladies of AWF who met us at the finish with breakfast.</p>' },
  { slug: 'kama-mentorship-cohort', title: 'Mentorship pairs open for the new cohort',
    category: 'Announcement', date: day(-3), author: 'Kennedy Mollah',
    excerpt: 'Older men are invited to take on a younger brother for the coming year. Pairs are announced at the next monthly meeting.',
    content: '<p>KAMA is opening a new round of mentorship pairs. The commitment is simple: meet your partner once a month, pray together, and be reachable when life gets difficult.</p><p>Speak to the secretary after any Sunday service, or send us a message through this page.</p>' },
  { slug: 'kama-devotional-integrity', title: 'A man of his word',
    category: 'Devotional', date: day(-16), author: 'Collins Gift Mzughula',
    excerpt: 'Psalm 15 asks who may dwell on the Lord’s holy hill — and answers with a man who keeps an oath even when it hurts.',
    content: '<p>Psalm 15 asks a question and then answers it plainly. The one who may dwell on the holy hill is the one <em>who keeps an oath even when it hurts</em>.</p><p>That is a hard standard. It is easy to keep our word when keeping it costs us nothing. The psalm is interested in the other case — the promise that turned out to be expensive.</p><p>This month, let us examine the promises we have made: to our wives, to our children, to our employers, and to this church.</p>' },
];

const EVENTS = [
  { title: 'KAMA Monthly Fellowship', date: day(11), time: '7:00 AM – 9:00 AM', location: 'Cathedral Hall',
    category: 'Fellowship', registrationRequired: false,
    description: 'Our regular monthly gathering — Bible study, breakfast and a report from the committee.' },
  { title: 'Fathers & Sons Breakfast', date: day(25), time: '8:00 AM – 11:00 AM', location: 'Cathedral Grounds',
    category: 'Fellowship', registrationRequired: true,
    description: 'Bring your son, your nephew, or a young man who needs a father figure. Registration helps us cater.' },
  { title: 'Men’s Overnight Prayer', date: day(-6), time: '9:00 PM – 5:00 AM', location: 'Cathedral Chapel',
    category: 'Worship', registrationRequired: false,
    description: 'A night of intercession for our families, the parish and the nation.' },
];

const GALLERY = [
  { caption: 'KAMA members at the annual walk', category: 'Community', date: day(-9), aspectRatio: 'landscape' },
  { caption: 'Monthly fellowship in the Cathedral Hall', category: 'Community', date: day(-40), aspectRatio: 'landscape' },
  { caption: 'Fathers and sons breakfast', category: 'Events', date: day(-70), aspectRatio: 'square' },
];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  if (REMOVE) {
    const res = await ContentItem.deleteMany({ 'updatedBy.name': SAMPLE });
    // Put KAMA's own fields back to blank, and untag the real gallery photo.
    await ContentItem.updateOne({ section: 'ministries', itemId: 'kama' },
      { $set: { 'data.members': '', 'data.contact': '' } });
    await ContentItem.updateOne({ section: 'gallery', 'data.caption': 'KAMA ANNUAL WALK' },
      { $set: { ministrySlug: null } });
    console.log(`removed ${res.deletedCount} sample records; KAMA fields cleared; real photo untagged`);
    await mongoose.disconnect();
    return;
  }

  // The one piece of real content here: this photo is already in the gallery
  // with no ministry against it. Tagging it is a correction, not sample data,
  // so --remove only unsets the tag rather than deleting the photo.
  const walk = await ContentItem.findOne({ section: 'gallery', 'data.caption': 'KAMA ANNUAL WALK' });
  let photoUrl = null;
  if (walk) {
    await ContentItem.updateOne({ _id: walk._id }, { $set: { ministrySlug: 'kama' } });
    photoUrl = walk.data.photo;
    console.log('tagged existing "KAMA ANNUAL WALK" photo to kama (real content)');
  }

  for (const p of POSTS) {
    // Only the walk write-up gets the walk photograph. The other two are left
    // without an image rather than illustrated with a picture of something
    // else — the empty state is part of what is being previewed anyway.
    const image = p.slug === 'kama-annual-walk-2026' ? photoUrl : undefined;
    await ContentItem.updateOne({ section: 'ministryPosts', itemId: p.slug },
      { $set: { ministrySlug: 'kama', published: true, updatedBy: BY,
                data: { ...p, ministrySlug: 'kama', published: true, ...(image ? { image } : {}) } },
        $setOnInsert: { order: 0 } }, { upsert: true });
    console.log('post   :', p.title);
  }

  for (const e of EVENTS) {
    const id = uid();
    // A poster and a capacity on the one event that takes registrations, so
    // both the Register button and the "places remaining" line can be seen.
    const extra = e.registrationRequired ? { image: photoUrl ?? undefined, spotsLeft: 24 } : {};
    await ContentItem.updateOne({ section: 'events', 'data.title': e.title },
      { $set: { ministrySlug: 'kama', published: true, updatedBy: BY,
                data: { ...e, ...extra, ministrySlug: 'kama' } },
        $setOnInsert: { itemId: id, order: 0 } }, { upsert: true });
    console.log('event  :', e.title);
  }

  for (const g of GALLERY) {
    const id = uid();
    await ContentItem.updateOne({ section: 'gallery', 'data.caption': g.caption },
      { $set: { ministrySlug: 'kama', published: true, updatedBy: BY,
                data: { ...g, type: 'photo', bgColor: 'from-blue-800 to-indigo-800',
                        ministrySlug: 'kama', ...(photoUrl ? { photo: photoUrl } : {}) } },
        $setOnInsert: { itemId: id, order: 0 } }, { upsert: true });
    console.log('photo  :', g.caption);
  }

  await ContentItem.updateOne({ section: 'ministries', itemId: 'kama' },
    { $set: { 'data.members': 'Around 80 men', 'data.contact': 'kama@ackmmc.com' } });
  console.log('kama   : members + contact filled in');

  await mongoose.disconnect();
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
