import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const mongoUri =
  process.env.MONGODB_URI ||
  'mongodb+srv://invincibleumesh28_db_user:htx9Tc74HRdqE403@cluster28.ktzer3o.mongodb.net/educationmasters?retryWrites=true&w=majority';

const starterPlans = [
  {
    name: 'Free Plan',
    slug: 'free-plan',
    tagline: 'Standard directory profile for local coaching institutes to get discovered.',
    price: 0,
    original_price: 0,
    currency: 'INR',
    validity: '1 Year',
    validity_days: 365,
    duration_value: 1,
    duration_unit: 'years',
    is_free: true,
    is_popular: false,
    badge: '',
    color_theme: 'emerald',
    features: [
      'Basic Institute Profile with Logo & Address',
      'Listed under City and Course Categories',
      'Standard Directory Search Rank',
    ],
    max_leads: 25,
    show_contact_number: false,
    show_whatsapp: false,
    show_website_link: false,
    show_social_links: false,
    verified_badge: false,
    similar_institute_recommendation: false,
    homepage_banner_ads: false,
    top_placement_ads: false,
    sidebar_in_feed_ads: false,
    listing_approval: 'standard',
    lead_notifications: 'none',
    ai_recommendation: false,
    priority_ranking: 'standard',
    analytics_access: false,
    custom_cta: false,
    button_text: 'Select Free Plan',
    status: 'active',
    order: 1,
  },
  {
    name: 'Starter Plan',
    slug: 'starter-plan',
    tagline: 'Verified institute trust seal, website link & higher directory visibility.',
    price: 999,
    original_price: 1499,
    currency: 'INR',
    validity: 'Lifetime',
    validity_days: 36500,
    duration_value: 1,
    duration_unit: 'lifetime',
    is_free: false,
    is_popular: false,
    badge: '',
    color_theme: 'blue',
    features: [
      'Direct Website Link Display & Call Button',
      'Verified Institute Badge & Trust Seal',
      'Higher Directory Ranking & Email Lead Alerts',
    ],
    max_leads: 100,
    show_contact_number: true,
    show_whatsapp: true,
    show_website_link: true,
    show_social_links: false,
    verified_badge: true,
    similar_institute_recommendation: false,
    homepage_banner_ads: false,
    top_placement_ads: false,
    sidebar_in_feed_ads: false,
    listing_approval: 'priority',
    lead_notifications: 'email',
    ai_recommendation: true,
    priority_ranking: 'higher',
    analytics_access: true,
    custom_cta: false,
    button_text: 'Select ₹999 Plan',
    status: 'active',
    order: 2,
  },
  {
    name: 'Growth Plan',
    slug: 'growth-plan',
    tagline: 'Most Popular',
    price: 2999,
    original_price: 4999,
    currency: 'INR',
    validity: 'Lifetime',
    validity_days: 36500,
    duration_value: 1,
    duration_unit: 'lifetime',
    is_free: false,
    is_popular: true,
    badge: 'POPULAR',
    color_theme: 'amber',
    features: [
      'Priority Featured Placement & Similar Institute Recommendations',
      'Website Link Display, Social Media Links & Verified Badge',
      'Real-time Email & Dashboard Student Lead Notifications',
    ],
    max_leads: 500,
    show_contact_number: true,
    show_whatsapp: true,
    show_website_link: true,
    show_social_links: true,
    verified_badge: true,
    similar_institute_recommendation: true,
    homepage_banner_ads: false,
    top_placement_ads: true,
    sidebar_in_feed_ads: true,
    listing_approval: 'priority',
    lead_notifications: 'email_dashboard',
    ai_recommendation: true,
    priority_ranking: 'priority',
    analytics_access: true,
    custom_cta: true,
    button_text: 'Select ₹2,999 Plan',
    status: 'active',
    order: 3,
  },
];

async function seed() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    const col = mongoose.connection.db.collection('institute_plans');
    const existingCount = await col.countDocuments();
    console.log(`Current institute plans count: ${existingCount}`);

    if (existingCount === 0) {
      console.log('Seeding initial starter institute listing plans...');
      await col.insertMany(starterPlans);
      console.log(`Successfully seeded ${starterPlans.length} institute listing plans!`);
    } else {
      console.log('Institute plans already exist. Skipping automatic insert.');
    }

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();

