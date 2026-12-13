const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Vendor = require('../models/Vendor');
const VendorPackage = require('../models/VendorPackage');
const Wedding = require('../models/Wedding');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const Guest = require('../models/Guest');
const Event = require('../models/Event');
const Task = require('../models/Task');
const Invitation = require('../models/Invitation');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const PlannerAssignment = require('../models/PlannerAssignment');
const Wishlist = require('../models/Wishlist');
const {
  VENDOR_CATEGORIES,
  ROLES,
  BOOKING_STATUS,
  PAYMENT_STATUS,
  RSVP_STATUS,
  TASK_STATUS,
  TASK_PRIORITY,
} = require('./constants');
const { slugify } = require('./slugify');
const { generateRandomToken } = require('./tokenUtils');

const CATEGORY_META = {
  'Wedding Venues': { icon: 'Building2', description: 'Heritage palaces, luxury resorts & banquet lawns' },
  Photographers: { icon: 'Camera', description: 'Candid, editorial & traditional wedding storytelling' },
  Videographers: { icon: 'Film', description: 'Cinematic wedding films & drone highlights' },
  Decorators: { icon: 'Flower2', description: 'Mandap artistry, floral installations & lighting' },
  Caterers: { icon: 'Utensils', description: 'Royal Indian thalis, live chaat & global cuisines' },
  'Makeup Artists': { icon: 'Sparkles', description: 'Bridal HD & airbrush glam artists' },
  'Mehendi Artists': { icon: 'Palette', description: 'Intricate bridal henna & sangeet guest artists' },
  DJs: { icon: 'Music', description: 'Sangeet DJs, dhol ensembles & sound production' },
  'Wedding Planners': { icon: 'ClipboardCheck', description: 'End-to-end luxury wedding orchestration' },
  'Invitation Designers': { icon: 'Mail', description: 'Bespoke luxury boxed & digital invites' },
  'Bridal Wear': { icon: 'Crown', description: 'Designer lehengas, sarees & sherwanis' },
  Jewellery: { icon: 'Gem', description: 'Polki, kundan & heritage bridal sets' },
};

const SEED_VENDORS = [
  // === 5 FEATURED PHOTOGRAPHERS ===
  {
    name: 'Kabir Malhotra',
    email: 'photo@wedora.in',
    phone: '+91 98000 10101',
    businessName: 'Zariya Candid Studio',
    slug: 'zariya-candid-studio',
    category: 'Photographers',
    city: 'Mumbai',
    address: 'Bandra West, Pali Hill, Mumbai, Maharashtra',
    startingPrice: 125000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 48,
    totalBookings: 34,
    coverUrl: '/images/photographer-editorial.png',
    portfolioUrls: [
      { url: '/images/photographer-editorial.png', caption: 'Editorial Bridal Twirl' },
      { url: '/images/couple-hero.png', caption: 'Golden Hour Couple Walk' },
      { url: '/images/decor-mandap.png', caption: 'Evening Mandap Detail' },
    ],
    shortDescription: 'Unscripted candid photography capturing raw emotions and editorial Indian wedding portraits.',
    description:
      'Zariya Candid Studio specializes in candid wedding photography across Mumbai, Goa, and destination venues. Our photographers blend quietly into your Haldi, Sangeet, and Pheras to preserve unposed laughter, fleeting glances, and heirloom family frames.',
    tags: ['Candid Photography', 'Editorial', 'Bandra', 'Fine Art'],
    packages: [
      {
        title: 'Intimate Candid Day Coverage',
        description: 'Single-day candid and traditional photography coverage capturing ceremony rituals, family portraits, and golden-hour couple frames.',
        price: 125000,
        durationHours: 12,
        isPopular: false,
        deliverables: ['2 Candid Photographers', '1 Traditional Photographer', '600 Edited Photos', 'Online Gallery'],
      },
      {
        title: 'Signature 3-Day Candid Storytelling',
        description: 'Comprehensive multi-day candid coverage across Haldi, Mehendi, Sangeet, and Wedding with same-day slideshow and heirloom album.',
        price: 240000,
        durationHours: 36,
        isPopular: true,
        deliverables: ['3 Candid Photographers', 'Same-Day Edit Slideshow', 'Fine-Art Linen Album', '1,500+ High-Res Photos'],
      },
    ],
  },
  {
    name: 'Raghavendra Rathore',
    email: 'royalframes@wedora.test',
    phone: '+91 98000 10102',
    businessName: 'Royal Frames Heritage Photography',
    slug: 'royal-frames-heritage-photography',
    category: 'Photographers',
    city: 'Udaipur',
    address: 'Fateh Sagar Lake Road, Udaipur, Rajasthan',
    startingPrice: 165000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 36,
    totalBookings: 28,
    coverUrl: '/images/couple-hero.png',
    portfolioUrls: [
      { url: '/images/couple-hero.png', caption: 'Palace Courtyard Portraits' },
      { url: '/images/venue-palace.png', caption: 'Udaipur Dusk Celebration' },
      { url: '/images/photographer-editorial.png', caption: 'Royal Bridal Styling' },
    ],
    shortDescription: 'Premium luxury wedding photography crafted for palace celebrations and destination weddings.',
    description:
      'Royal Frames Heritage Photography delivers bespoke editorial coverage for grand Indian palace weddings. With medium-format portraiture, dedicated lighting directors, and museum-grade Italian albums, every celebration reads like a royal chronicle.',
    tags: ['Premium Photography', 'Palace Wedding', 'Destination', 'Luxury'],
    packages: [
      {
        title: 'Palace Wedding Editorial Suite',
        description: 'Premium 2-day luxury coverage with lead editorial photographer, portrait lighting assistant, and custom archival coffee-table book.',
        price: 165000,
        durationHours: 24,
        isPopular: true,
        deliverables: ['Lead Editorial Photographer', '2 Associate Shooters', 'Handcrafted Italian Album', '900 Curated Frames'],
      },
      {
        title: 'Imperial 4-Day Destination Collection',
        description: 'Full destination wedding photography team covering welcome dinner, Haldi, Mehendi, Sangeet, Pheras, and Reception.',
        price: 340000,
        durationHours: 48,
        isPopular: false,
        deliverables: ['4-Person Editorial Team', 'On-Site Photo Curation', '2 Parent Albums', 'Private Cloud Vault'],
      },
    ],
  },
  {
    name: 'Anirudh Mishra',
    email: 'vivahstudio@wedora.test',
    phone: '+91 98000 10103',
    businessName: 'Vivah Heritage Studio',
    slug: 'vivah-heritage-studio',
    category: 'Photographers',
    city: 'Lucknow',
    address: 'Gomti Nagar Extension, Lucknow, Uttar Pradesh',
    startingPrice: 85000,
    maxDailyBookings: 3,
    isFeatured: true,
    averageRating: 4.8,
    totalReviews: 29,
    totalBookings: 41,
    coverUrl: '/images/decor-mandap.png',
    portfolioUrls: [
      { url: '/images/decor-mandap.png', caption: 'Sacred Mandap Pheras' },
      { url: '/images/couple-hero.png', caption: 'Awadhi Heritage Couple' },
    ],
    shortDescription: 'Traditional Indian wedding photography honoring sacred rituals, pheras, and multigenerational family portraits.',
    description:
      'For over 15 years, Vivah Heritage Studio has documented North Indian and Awadhi weddings across Lucknow, Kanpur, and Varanasi with deep respect for every ritual—from Tilak and Haldi to Varmala, Kanyadaan, and Vidaai.',
    tags: ['Traditional Photography', 'Rituals', 'Family Portraits', 'Lucknow'],
    packages: [
      {
        title: 'Classic Rituals & Reception Package',
        description: 'Dedicated traditional photography covering Baraat, Varmala, sacred Pheras, and staged family group portraits.',
        price: 85000,
        durationHours: 14,
        isPopular: true,
        deliverables: ['2 Traditional Photographers', '1 Candid Specialist', '40-Sheet Velvet Album', 'All Raw & Edited Photos'],
      },
    ],
  },
  {
    name: 'Simran Bedi',
    email: 'noor@wedora.test',
    phone: '+91 98000 10104',
    businessName: 'Noor Pre-Wedding Collective',
    slug: 'noor-pre-wedding-collective',
    category: 'Photographers',
    city: 'Jaipur',
    address: 'C-Scheme, Ashok Marg, Jaipur, Rajasthan',
    startingPrice: 75000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.8,
    totalReviews: 42,
    totalBookings: 39,
    coverUrl: '/images/prewedding-shoot.png',
    portfolioUrls: [
      { url: '/images/prewedding-shoot.png', caption: 'Jaipur Sandstone Arch Session' },
      { url: '/images/couple-hero.png', caption: 'Heritage Stepwell Walk' },
      { url: '/images/photographer-editorial.png', caption: 'Pastel Couture Portraits' },
    ],
    shortDescription: 'Romantic golden-hour pre-wedding shoots across Rajasthan forts, stepwells, and luxury resorts.',
    description:
      'Noor Pre-Wedding Collective crafts styled couple sessions with location scouting, wardrobe moodboards, and natural golden-hour direction across Jaipur, Jodhpur, and Udaipur.',
    tags: ['Pre-Wedding Shoots', 'Couple Portraits', 'Jaipur', 'Styled Session'],
    packages: [
      {
        title: 'Jaipur Heritage Pre-Wedding Shoot',
        description: 'Full-day styled pre-wedding session across two iconic Jaipur heritage locations with wardrobe guidance and retouched gallery.',
        price: 75000,
        durationHours: 10,
        isPopular: true,
        deliverables: ['2 Heritage Locations', 'Moodboard & Styling Guide', '120 Fine-Retouched Photos', 'Save-The-Date Reel'],
      },
    ],
  },
  {
    name: 'Vikramjit Sen',
    email: 'aether@wedora.test',
    phone: '+91 98000 10105',
    businessName: 'Aether Lens & Cinema',
    slug: 'aether-lens-and-cinema',
    category: 'Photographers',
    city: 'Delhi NCR',
    address: 'Mehrauli Heritage District, New Delhi, Delhi NCR',
    startingPrice: 145000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.7,
    totalReviews: 31,
    totalBookings: 25,
    coverUrl: '/images/wedding-cinema.png',
    portfolioUrls: [
      { url: '/images/wedding-cinema.png', caption: 'Cinematic Baraat Twilight Frame' },
      { url: '/images/decor-mandap.png', caption: 'Dramatic Candlelit Mandap' },
    ],
    shortDescription: 'Cinematic wedding photography with dramatic editorial lighting and magazine-grade color grading.',
    description:
      'Aether Lens & Cinema brings film-set lighting and atmospheric composition to Delhi NCR farmhouse and heritage weddings, delivering dramatic night portraits and timeless monochrome frames.',
    tags: ['Cinematic Photography', 'Fine Art', 'Delhi NCR', 'Editorial'],
    packages: [
      {
        title: 'Cinematic Wedding Story (2 Days)',
        description: 'Cinematic photography team utilizing off-camera editorial lighting for Sangeet, Cocktail, and Wedding ceremonies.',
        price: 145000,
        durationHours: 24,
        isPopular: true,
        deliverables: ['2 Cinematic Photographers', 'Editorial Lighting Setup', '800 Color-Graded Stills', 'Print Box of 50 Frames'],
      },
    ],
  },

  // === OTHER CATEGORIES (7+ REALISTIC INDIAN VENDORS) ===
  {
    name: 'Aarav Singhania',
    email: 'venue@wedora.in',
    phone: '+91 98000 20101',
    businessName: 'Taj Aravalli Heritage Palace',
    slug: 'taj-aravalli-heritage-palace',
    category: 'Wedding Venues',
    city: 'Udaipur',
    address: 'Bujhda Lakefront, Udaipur, Rajasthan',
    startingPrice: 450000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 54,
    totalBookings: 22,
    coverUrl: '/images/venue-palace.png',
    portfolioUrls: [
      { url: '/images/venue-palace.png', caption: 'Lakeside Sandstone Courtyard' },
      { url: '/images/decor-mandap.png', caption: 'Royal Evening Mandap' },
    ],
    shortDescription: 'Lakeside sandstone palace lawns and royal courtyards overlooking the Aravallis.',
    description:
      'Set across 18 acres of manicured gardens in Udaipur, Taj Aravalli Heritage Palace hosts multi-day destination weddings with 120 luxury suites, lakeside mandap pavilions, and royal Rajasthani hospitality.',
    tags: ['Palace', 'Destination', 'Lake View', 'Mandap'],
    packages: [
      {
        title: 'Royal Courtyard Wedding Buyout',
        description: 'Full-day private access to our lakeside sandstone courtyard, Sangeet banquet hall, and luxury bridal suite for up to 350 guests.',
        price: 450000,
        durationHours: 24,
        isPopular: true,
        deliverables: ['Lakeside Mandap Lawn', 'Banquet Hall for Sangeet', 'Bridal Suite', 'Valet & Security'],
      },
      {
        title: 'Grand 3-Day Palace Celebration',
        description: 'Complete destination wedding estate buyout spanning Haldi, Mehendi, Sangeet, Pheras, and Reception with 50 heritage suites included.',
        price: 1250000,
        durationHours: 72,
        isPopular: false,
        deliverables: ['Full Palace Lawn Access', 'Haldi Poolside Deck', 'Sangeet Ballroom', '50 Heritage Suites'],
      },
    ],
  },
  {
    name: 'Suhana Deshmukh',
    email: 'royal@wedora.in',
    phone: '+91 98000 20102',
    businessName: 'Rambagh Royal Lawn & Banquet',
    slug: 'rambagh-royal-lawn-banquet',
    category: 'Wedding Venues',
    city: 'Jaipur',
    address: 'Bhawani Singh Road, Jaipur, Rajasthan',
    startingPrice: 380000,
    maxDailyBookings: 1,
    isFeatured: false,
    averageRating: 4.8,
    totalReviews: 27,
    totalBookings: 18,
    coverUrl: '/images/venue-palace.png',
    portfolioUrls: [{ url: '/images/venue-palace.png', caption: 'Heritage Garden Lawn' }],
    shortDescription: 'Lush heritage gardens and glasshouse pavilion in the heart of Jaipur.',
    description:
      'Ideal for grand baraats and sunset pheras, offering seamless indoor-outdoor flow for up to 800 guests with bridal suites and dedicated valet.',
    tags: ['Garden Lawn', 'Glasshouse', 'Jaipur', '800 Guests'],
    packages: [
      {
        title: 'Full-Day Lawn & Glasshouse',
        description: 'Exclusive full-day rental of our 70,000 sq ft Jaipur heritage lawn and air-conditioned glasshouse pavilion for up to 800 guests.',
        price: 380000,
        durationHours: 18,
        isPopular: true,
        deliverables: ['70,000 sq ft Lawn', 'AC Glasshouse Pavilion', '4 Bridal & Groom Suites', 'Generator Backup'],
      },
    ],
  },
  {
    name: 'Zoya Merchant',
    email: 'cinema@wedora.test',
    phone: '+91 98000 20103',
    businessName: 'Kahani Motion Pictures',
    slug: 'kahani-motion-pictures',
    category: 'Videographers',
    city: 'Mumbai',
    address: 'Lower Parel, Kamala Mills, Mumbai, Maharashtra',
    startingPrice: 140000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 33,
    totalBookings: 26,
    coverUrl: '/images/wedding-cinema.png',
    portfolioUrls: [
      { url: '/images/wedding-cinema.png', caption: 'Baraat Sparkler Highlight' },
      { url: '/images/venue-palace.png', caption: 'Aerial Drone Panorama' },
    ],
    shortDescription: '4K cinema wedding films, licensed soundtracks, and aerial drone storytelling.',
    description:
      'Kahani Motion Pictures produces bespoke documentary-style wedding films shot on cinema cameras with multi-track vow audio, licensed music, and 4K aerial coverage.',
    tags: ['Wedding Films', '4K Cinema', 'Drone', 'Mumbai'],
    packages: [
      {
        title: 'Signature Wedding Film & Teaser',
        description: 'Two-day cinematic video coverage delivering a 4-minute trailer, 25-minute feature wedding film, and drone aerials.',
        price: 140000,
        durationHours: 24,
        isPopular: true,
        deliverables: ['2 Cinematographers', '4K Drone Pilot', '4-Min Highlight Trailer', '25-Min Feature Film'],
      },
    ],
  },
  {
    name: 'Meera Kapoor',
    email: 'decor@wedora.in',
    phone: '+91 98000 20104',
    businessName: 'Marigold & Ivory Decor Co.',
    slug: 'marigold-ivory-decor-co',
    category: 'Decorators',
    city: 'Jaipur',
    address: 'Vaishali Nagar, Jaipur, Rajasthan',
    startingPrice: 180000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.8,
    totalReviews: 41,
    totalBookings: 31,
    coverUrl: '/images/decor-mandap.png',
    portfolioUrls: [
      { url: '/images/decor-mandap.png', caption: 'Ivory Tuberose Mandap' },
      { url: '/images/venue-palace.png', caption: 'Candlelit Courtyard Tables' },
    ],
    shortDescription: 'Bespoke floral mandaps, brass accents, and candlelit sangeet scenography.',
    description:
      'From vibrant marigold Haldi courtyards to ivory-and-gold floral mandaps under starlit Jaipur skies, our studio designs immersive wedding spaces.',
    tags: ['Floral Mandap', 'Candlelight', 'Haldi Decor', 'Luxury'],
    packages: [
      {
        title: 'Ivory Heritage Mandap Setup',
        description: 'Bespoke floral mandap crafted with tuberoses, champagne roses, brass accents, entrance archways, and warm ambient evening lighting.',
        price: 180000,
        durationHours: 16,
        isPopular: true,
        deliverables: ['Custom Floral Mandap', 'Aisle & Entrance Arch', 'Ambient Warm Lighting', 'Stage Backdrop'],
      },
      {
        title: 'Complete 4-Function Decor Suite',
        description: 'End-to-end themed scenography covering Haldi marigold canopy, Mehendi lounge, Sangeet truss stage, and Royal Wedding mandap.',
        price: 480000,
        durationHours: 60,
        isPopular: false,
        deliverables: ['Haldi Marigold Canopy', 'Mehendi Lounge', 'Sangeet Truss & Stage', 'Royal Wedding Mandap'],
      },
    ],
  },
  {
    name: 'Chef Devraj Oberoi',
    email: 'caterer@wedora.in',
    phone: '+91 98000 20105',
    businessName: 'Dastarkhwan Royal Caterers',
    slug: 'dastarkhwan-royal-caterers',
    category: 'Caterers',
    city: 'Delhi NCR',
    address: 'Chhatarpur Enclave, South Delhi, Delhi NCR',
    startingPrice: 1600,
    maxDailyBookings: 3,
    isFeatured: false,
    averageRating: 4.8,
    totalReviews: 62,
    totalBookings: 51,
    coverUrl: '/images/decor-mandap.png',
    portfolioUrls: [{ url: '/images/decor-mandap.png', caption: 'Royal Banquet Setting' }],
    shortDescription: 'Artisanal North Indian banquets, live Purani Dilli chaat, and global grazing tables.',
    description:
      'Crafted by heritage chefs, Dastarkhwan delivers silver-thali sit-down dinners, live kebab counters, dedicated Jain kitchens, and curated mithai dessert bars.',
    tags: ['Live Chaat', 'Mughlai', 'Jain Counter', 'Artisanal'],
    packages: [
      {
        title: 'Royal Heritage Buffet (Per 100 Guests)',
        description: 'Curated North Indian wedding feast for 100 guests featuring live Purani Dilli chaat, artisan mains, and traditional dessert counters.',
        price: 180000,
        durationHours: 8,
        isPopular: true,
        deliverables: ['12 Starters & Live Chaat', '8 Main Course Specialties', 'Live Jalebi & Kulfi Bar', 'Uniformed Hospitality Staff'],
      },
      {
        title: 'Grand Imperial Banquet (Per 250 Guests)',
        description: 'Lavish 250-guest banquet with 20 Indian and global live counters, dedicated Jain kitchen, mocktail bar, and silver chafing service.',
        price: 425000,
        durationHours: 10,
        isPopular: false,
        deliverables: ['20 Global & Indian Counters', 'Artisanal Mocktail Bar', 'Dedicated Jain Kitchen', 'Silver Chafing Service'],
      },
    ],
  },
  {
    name: 'Nisha Verma',
    email: 'makeup@wedora.in',
    phone: '+91 98000 20106',
    businessName: 'Nisha Verma Bridal Atelier',
    slug: 'nisha-verma-bridal-atelier',
    category: 'Makeup Artists',
    city: 'Bengaluru',
    address: 'Indiranagar 100 Feet Road, Bengaluru, Karnataka',
    startingPrice: 35000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 45,
    totalBookings: 44,
    coverUrl: '/images/bridal-makeup.png',
    portfolioUrls: [
      { url: '/images/bridal-makeup.png', caption: 'Dewy Bridal Glam' },
      { url: '/images/photographer-editorial.png', caption: 'Sangeet Look' },
    ],
    shortDescription: 'Luminous skin-first bridal artistry, airbrush glam, and traditional South & North draping.',
    description:
      'Using luxury international formulations, Nisha creates timeless, sweat-resistant bridal looks tailored to your outfit, jewellery, and ceremony lighting.',
    tags: ['Airbrush', 'Bridal Glam', 'Draping', 'Bengaluru'],
    packages: [
      {
        title: 'Signature Bridal Day Look',
        description: 'Luminous HD or airbrush bridal makeup, custom hairstyling with fresh floral pinning, and traditional lehenga or saree draping.',
        price: 35000,
        durationHours: 4,
        isPopular: true,
        deliverables: ['HD / Airbrush Makeup', 'Hairstyling & Floral Pinning', 'Dupatta & Saree Draping', 'Luxury Lashes'],
      },
      {
        title: 'Bridal 3-Event Glam Package',
        description: 'Complete bridal styling across Mehendi, Sangeet, and Wedding ceremonies with distinct editorial looks plus one complimentary family look.',
        price: 95000,
        durationHours: 14,
        isPopular: false,
        deliverables: ['Mehendi Soft Dewy Look', 'Sangeet Shimmer Glam', 'Wedding Bridal Look', '1 Family Look Included'],
      },
    ],
  },
  {
    name: 'Rukhsar Khan',
    email: 'mehendi@wedora.in',
    phone: '+91 98000 20107',
    businessName: 'Henna Heritage by Rukhsar',
    slug: 'henna-heritage-by-rukhsar',
    category: 'Mehendi Artists',
    city: 'Lucknow',
    address: 'Hazratganj, Lucknow, Uttar Pradesh',
    startingPrice: 21000,
    maxDailyBookings: 3,
    isFeatured: false,
    averageRating: 4.8,
    totalReviews: 38,
    totalBookings: 49,
    coverUrl: '/images/photographer-editorial.png',
    portfolioUrls: [{ url: '/images/photographer-editorial.png', caption: 'Bridal Henna Details' }],
    shortDescription: '100% organic Sojat henna with intricate portrait & architectural bridal motifs.',
    description:
      'Specializing in bespoke bridal storytelling mehendi using chemical-free organic cones with deep rich stain guarantee across Lucknow and pan-India.',
    tags: ['Organic Henna', 'Bridal Portrait', 'Lucknow'],
    packages: [
      {
        title: 'Royal Bridal Mehendi',
        description: 'Intricate full hands and feet bridal henna artistry featuring custom couple portraits and architectural motifs using organic Sojat henna.',
        price: 21000,
        durationHours: 6,
        isPopular: true,
        deliverables: ['Full Hands & Feet Bridal Henna', 'Custom Couple Motifs', 'Organic Aftercare Balm'],
      },
      {
        title: 'Bridal + 25 Guests Team Package',
        description: 'Lead bridal henna session paired with three experienced guest artists to adorn up to 25 family members and friends during Mehendi.',
        price: 52000,
        durationHours: 8,
        isPopular: false,
        deliverables: ['Lead Bridal Artist', '3 Guest Artists', 'Organic Cones Included'],
      },
    ],
  },
  {
    name: 'Aarohi Saxena',
    email: 'aarohi.planner@wedora.test',
    phone: '+91 98000 20108',
    businessName: 'Aarohi Bespoke Weddings',
    slug: 'aarohi-bespoke-weddings',
    category: 'Wedding Planners',
    city: 'Delhi NCR',
    address: 'DLF Phase 4, Gurugram, Delhi NCR',
    startingPrice: 250000,
    maxDailyBookings: 2,
    isFeatured: true,
    averageRating: 4.9,
    totalReviews: 24,
    totalBookings: 19,
    coverUrl: '/images/venue-palace.png',
    portfolioUrls: [
      { url: '/images/venue-palace.png', caption: 'Destination Hospitality & Logistics' },
      { url: '/images/decor-mandap.png', caption: 'Ceremony Production' },
    ],
    shortDescription: 'Full-service luxury wedding planning, guest hospitality, and multi-day vendor orchestration.',
    description:
      'Aarohi Bespoke Weddings plans seamless multi-day Indian celebrations from venue scouting and artist bookings to airport hospitality, baraat logistics, and minute-by-minute run sheets.',
    tags: ['Full Planning', 'Hospitality', 'Logistics', 'Delhi NCR'],
    packages: [
      {
        title: 'End-to-End Wedding Orchestration',
        description: 'Complete planning, budgeting, vendor curation, guest RSVP concierge, and 6-member on-site execution team for 3 wedding days.',
        price: 250000,
        durationHours: 72,
        isPopular: true,
        deliverables: ['Dedicated Lead Planner', 'Vendor Negotiation & Contracts', 'Guest Hospitality Desk', '6 On-Site Coordinators'],
      },
    ],
  },
];

const upsertUser = async ({ name, email, phone, passwordHash, role }) => {
  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    {
      $setOnInsert: {
        name,
        email: email.toLowerCase(),
        phone,
        passwordHash,
        role,
        isEmailVerified: true,
        onboardingCompleted: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const seed = async () => {
  await connectDB();
  console.log('Connected to MongoDB for idempotent Wedora seeding (non-destructive)...');

  // 1. Categories (Upsert by slug)
  for (let idx = 0; idx < VENDOR_CATEGORIES.length; idx += 1) {
    const name = VENDOR_CATEGORIES[idx];
    const slug = slugify(name);
    await Category.findOneAndUpdate(
      { slug },
      {
        $set: {
          name,
          slug,
          description: CATEGORY_META[name]?.description || '',
          icon: CATEGORY_META[name]?.icon || 'Sparkles',
          isActive: true,
          displayOrder: idx,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  const demoPasswordHash = await User.hashPassword('Wedora@2026');

  // 2. Core Demo Accounts (Upsert by email)
  const [adminUser, coupleUser, plannerUser] = await Promise.all([
    upsertUser({
      name: 'Vikramaditya Rao',
      email: 'admin@wedora.in',
      phone: '+91 98000 00001',
      passwordHash: demoPasswordHash,
      role: ROLES.ADMIN,
    }),
    upsertUser({
      name: 'Ananya & Rohan',
      email: 'couple@wedora.in',
      phone: '+91 98000 00002',
      passwordHash: demoPasswordHash,
      role: ROLES.COUPLE,
    }),
    upsertUser({
      name: 'Priya Nair',
      email: 'planner@wedora.in',
      phone: '+91 98000 00003',
      passwordHash: demoPasswordHash,
      role: ROLES.PLANNER,
    }),
  ]);

  // 3. Upsert 13 Vendors & Packages (No deleteMany!)
  const vendorBySlug = new Map();
  const packageByKey = new Map();

  for (const item of SEED_VENDORS) {
    const vUser = await upsertUser({
      name: item.name,
      email: item.email,
      phone: item.phone,
      passwordHash: demoPasswordHash,
      role: ROLES.VENDOR,
    });

    const vendor = await Vendor.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          userId: vUser._id,
          businessName: item.businessName,
          slug: item.slug,
          category: item.category,
          city: item.city,
          address: item.address,
          phone: item.phone,
          email: item.email,
          shortDescription: item.shortDescription,
          description: item.description,
          startingPrice: item.startingPrice,
          maxDailyBookings: item.maxDailyBookings,
          isVerified: true,
          isFeatured: Boolean(item.isFeatured),
          verificationStatus: 'APPROVED',
          coverImage: { url: item.coverUrl, publicId: '' },
          portfolioImages: item.portfolioUrls.map((p) => ({
            url: p.url,
            publicId: '',
            caption: p.caption,
          })),
          averageRating: item.averageRating,
          totalReviews: item.totalReviews,
          totalBookings: item.totalBookings,
          tags: item.tags,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );

    vendorBySlug.set(item.slug, vendor);

    for (const pkg of item.packages) {
      const savedPkg = await VendorPackage.findOneAndUpdate(
        { vendorId: vendor._id, title: pkg.title },
        {
          $set: {
            vendorId: vendor._id,
            title: pkg.title,
            description: pkg.description,
            price: pkg.price,
            deliverables: pkg.deliverables,
            durationHours: pkg.durationHours,
            isPopular: pkg.isPopular,
            isActive: true,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
      );
      packageByKey.set(`${item.slug}:${pkg.title}`, savedPkg);
    }
  }

  // 4. Sample Couple Wedding (Upsert by slug / coupleUserId)
  const weddingDate = new Date(Date.now() + 75 * 24 * 60 * 60 * 1000);
  const weddingSlug = 'ananya-and-rohan';

  let wedding = await Wedding.findOne({ coupleUserId: coupleUser._id });
  if (!wedding) {
    wedding = await Wedding.create({
      uniqueCode: 'WED-2026-AR01',
      coupleUserId: coupleUser._id,
      partnerOneName: 'Ananya Sharma',
      partnerTwoName: 'Rohan Mehta',
      weddingDate,
      city: 'Udaipur',
      venueName: 'Taj Aravalli Heritage Palace',
      estimatedGuests: 240,
      totalBudget: 3500000,
      description:
        'A three-day celebration of love, family, and heritage overlooking the Aravalli hills in Udaipur.',
      coverImage: { url: '/images/couple-hero.png', publicId: '' },
      theme: 'Royal Heritage Ivory & Gold',
      slug: weddingSlug,
    });
  }

  // 5. Planner Assignment
  await PlannerAssignment.findOneAndUpdate(
    { weddingId: wedding._id, plannerUserId: plannerUser._id },
    {
      $setOnInsert: {
        weddingId: wedding._id,
        plannerUserId: plannerUser._id,
        assignedBy: coupleUser._id,
        status: 'ACTIVE',
        permissions: {
          manageTasks: true,
          manageEvents: true,
          coordinateVendors: true,
          viewBudget: true,
        },
        notes: 'Lead destination wedding coordinator for Udaipur functions.',
      },
    },
    { upsert: true, new: true }
  );

  // 6. Budget & Expenses
  await Budget.findOneAndUpdate(
    { weddingId: wedding._id },
    {
      $setOnInsert: {
        weddingId: wedding._id,
        totalBudget: 3500000,
        categoryAllocations: [
          { category: 'Venue', allocatedAmount: 1250000 },
          { category: 'Catering', allocatedAmount: 650000 },
          { category: 'Photography', allocatedAmount: 300000 },
          { category: 'Decoration', allocatedAmount: 500000 },
          { category: 'Makeup', allocatedAmount: 150000 },
          { category: 'Clothing', allocatedAmount: 300000 },
          { category: 'Jewellery', allocatedAmount: 200000 },
          { category: 'Entertainment', allocatedAmount: 150000 },
          { category: 'Travel', allocatedAmount: 100000 },
          { category: 'Miscellaneous', allocatedAmount: 100000 },
        ],
      },
    },
    { upsert: true, new: true }
  );

  const sampleExpenses = [
    {
      title: 'Palace Courtyard Venue Advance',
      category: 'Venue',
      estimatedAmount: 1250000,
      paidAmount: 450000,
      pendingAmount: 800000,
      paymentMethod: 'Bank Transfer',
      vendorName: 'Taj Aravalli Heritage Palace',
    },
    {
      title: 'Zariya Candid Studio Booking',
      category: 'Photography',
      estimatedAmount: 240000,
      paidAmount: 120000,
      pendingAmount: 120000,
      paymentMethod: 'UPI',
      vendorName: 'Zariya Candid Studio',
    },
  ];
  for (const exp of sampleExpenses) {
    await Expense.findOneAndUpdate(
      { weddingId: wedding._id, title: exp.title },
      { $setOnInsert: { ...exp, weddingId: wedding._id } },
      { upsert: true, new: true }
    );
  }

  // 7. Events
  const tajVendor = vendorBySlug.get('taj-aravalli-heritage-palace');
  const zariyaVendor = vendorBySlug.get('zariya-candid-studio');
  const decorVendor = vendorBySlug.get('marigold-ivory-decor-co');
  const mehendiVendor = vendorBySlug.get('henna-heritage-by-rukhsar');
  const catererVendor = vendorBySlug.get('dastarkhwan-royal-caterers');

  const dayMinus2 = new Date(weddingDate.getTime() - 2 * 24 * 60 * 60 * 1000);
  const dayMinus1 = new Date(weddingDate.getTime() - 1 * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      title: 'Sunlit Marigold Haldi',
      eventType: 'Haldi',
      date: dayMinus2,
      startTime: '10:30',
      endTime: '14:00',
      location: 'Poolside Courtyard, Taj Aravalli',
      description: 'Turmeric blessings, phoolon ki holi, and live folk dhol.',
      dressCode: 'Mustard Yellow & Ivory',
      linkedVendors: [decorVendor._id],
    },
    {
      title: 'Royal Courtyard Mehendi',
      eventType: 'Mehendi',
      date: dayMinus1,
      startTime: '13:00',
      endTime: '17:30',
      location: 'Champa Bagh Lawn',
      description: 'Organic Sojat henna, Rajasthani puppeteers, and high tea.',
      dressCode: 'Emerald Green & Pastels',
      linkedVendors: [mehendiVendor._id],
    },
    {
      title: 'Baraat & Sunset Pheras',
      eventType: 'Wedding',
      date: weddingDate,
      startTime: '16:30',
      endTime: '21:00',
      location: 'Lakeside Mandap Pavilion',
      description: 'Royal baraat procession, varmala, and sacred pheras at sunset.',
      dressCode: 'Traditional Indian Heritage',
      linkedVendors: [tajVendor._id, zariyaVendor._id, decorVendor._id],
    },
    {
      title: 'Grand Candlelight Reception',
      eventType: 'Reception',
      date: weddingDate,
      startTime: '21:15',
      endTime: '23:55',
      location: 'Aravalli Terrace',
      description: 'Formal sit-down banquet and champagne toast.',
      dressCode: 'Black Tie / Royal Couture',
      linkedVendors: [catererVendor._id],
    },
  ];

  const createdEvents = [];
  for (const ev of sampleEvents) {
    const savedEv = await Event.findOneAndUpdate(
      { weddingId: wedding._id, title: ev.title },
      { $setOnInsert: { ...ev, weddingId: wedding._id } },
      { upsert: true, new: true }
    );
    createdEvents.push(savedEv);
  }

  // 8. Tasks
  await Task.findOneAndUpdate(
    { weddingId: wedding._id, title: 'Finalize mandap floral palette with Meera' },
    {
      $setOnInsert: {
        weddingId: wedding._id,
        eventId: createdEvents[2]?._id || null,
        title: 'Finalize mandap floral palette with Meera',
        description: 'Approve white tuberose and champagne rose samples.',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        priority: TASK_PRIORITY.HIGH,
        status: TASK_STATUS.IN_PROGRESS,
        assignedTo: plannerUser._id,
        createdBy: coupleUser._id,
      },
    },
    { upsert: true, new: true }
  );

  // 9. Guests
  const sampleGuests = [
    {
      fullName: 'Rajesh & Sunita Sharma',
      email: 'sharma.family@example.com',
      phone: '+91 98000 30101',
      group: 'Bride Family',
      side: 'Bride',
      rsvpStatus: RSVP_STATUS.ACCEPTED,
      attendanceConfirmed: true,
      plusOnes: 2,
      mealPreference: 'Vegetarian',
      invitedEvents: ['Haldi', 'Mehendi', 'Wedding', 'Reception'],
    },
    {
      fullName: 'Vikram & Kavita Mehta',
      email: 'mehta.family@example.com',
      phone: '+91 98000 30102',
      group: 'Groom Family',
      side: 'Groom',
      rsvpStatus: RSVP_STATUS.ACCEPTED,
      attendanceConfirmed: true,
      plusOnes: 1,
      mealPreference: 'Jain',
      invitedEvents: ['Haldi', 'Mehendi', 'Wedding', 'Reception'],
    },
    {
      fullName: 'Siddharth Malhotra',
      email: 'sid.m@example.com',
      phone: '+91 98000 30103',
      group: 'Friends',
      side: 'Both',
      rsvpStatus: RSVP_STATUS.PENDING,
      attendanceConfirmed: false,
      plusOnes: 1,
      mealPreference: 'Non-Vegetarian',
      invitedEvents: ['Wedding', 'Reception'],
    },
  ];
  for (const g of sampleGuests) {
    await Guest.findOneAndUpdate(
      { weddingId: wedding._id, fullName: g.fullName },
      { $setOnInsert: { ...g, weddingId: wedding._id, rsvpToken: generateRandomToken(12) } },
      { upsert: true, new: true }
    );
  }

  // 10. Digital Invitation
  await Invitation.findOneAndUpdate(
    { weddingId: wedding._id },
    {
      $setOnInsert: {
        weddingId: wedding._id,
        slug: weddingSlug,
        template: 'RoyalIvory',
        headline: 'Together with their families, Ananya & Rohan invite you to celebrate their wedding',
        story:
          'What began over filter coffee in Bengaluru turned into countless journeys across India. Join us in the City of Lakes as we begin our forever.',
        venueAddress: 'Taj Aravalli Heritage Palace, Bujhda, Udaipur, Rajasthan',
        googleMapsUrl: 'https://maps.google.com/?q=Udaipur+Rajasthan',
        couplePhotos: [{ url: '/images/couple-hero.png', publicId: '', caption: 'Udaipur Engagement' }],
        dressCode: 'Royal Indian Ethnic & Festive Pastels',
        isPublished: true,
        allowPublicRsvp: true,
      },
    },
    { upsert: true, new: true }
  );

  // 11. Sample Bookings, Payment, Review & Wishlist
  const venuePkg = packageByKey.get('taj-aravalli-heritage-palace:Royal Courtyard Wedding Buyout');
  const photoPkg = packageByKey.get('zariya-candid-studio:Intimate Candid Day Coverage');
  const dateKey1 = weddingDate.toISOString().slice(0, 10);
  const completedDateKey = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const confirmedBooking = await Booking.findOneAndUpdate(
    { bookingCode: 'BK-2026-SEED01' },
    {
      $setOnInsert: {
        bookingCode: 'BK-2026-SEED01',
        weddingId: wedding._id,
        coupleUserId: coupleUser._id,
        vendorId: tajVendor._id,
        packageId: venuePkg._id,
        eventDate: weddingDate,
        dateKey: dateKey1,
        eventFunction: 'Wedding',
        packageSnapshot: {
          title: venuePkg.title,
          price: venuePkg.price,
          deliverables: venuePkg.deliverables,
        },
        totalAmount: venuePkg.price,
        advanceAmount: Math.round(venuePkg.price * 0.25),
        paidAmount: venuePkg.price,
        status: BOOKING_STATUS.CONFIRMED,
        paymentStatus: PAYMENT_STATUS.PAID,
        coupleNotes: 'Looking forward to lakeside mandap setup.',
      },
    },
    { upsert: true, new: true }
  );

  const completedBooking = await Booking.findOneAndUpdate(
    { bookingCode: 'BK-2026-SEED02' },
    {
      $setOnInsert: {
        bookingCode: 'BK-2026-SEED02',
        weddingId: wedding._id,
        coupleUserId: coupleUser._id,
        vendorId: zariyaVendor._id,
        packageId: photoPkg._id,
        eventDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        dateKey: completedDateKey,
        eventFunction: 'Pre-Wedding Shoot',
        packageSnapshot: {
          title: photoPkg.title,
          price: photoPkg.price,
          deliverables: photoPkg.deliverables,
        },
        totalAmount: photoPkg.price,
        advanceAmount: Math.round(photoPkg.price * 0.25),
        paidAmount: photoPkg.price,
        status: BOOKING_STATUS.COMPLETED,
        paymentStatus: PAYMENT_STATUS.PAID,
        coupleNotes: 'Sunrise shoot at Fateh Sagar.',
      },
    },
    { upsert: true, new: true }
  );

  await Payment.findOneAndUpdate(
    { transactionRef: 'PAY-2026-SEED01' },
    {
      $setOnInsert: {
        transactionRef: 'PAY-2026-SEED01',
        bookingId: confirmedBooking._id,
        weddingId: wedding._id,
        coupleUserId: coupleUser._id,
        vendorId: tajVendor._id,
        amount: venuePkg.price,
        paymentType: 'FULL',
        provider: 'SIMULATED',
        method: 'UPI',
        status: 'SUCCEEDED',
        verifiedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  await Review.findOneAndUpdate(
    { bookingId: completedBooking._id },
    {
      $setOnInsert: {
        vendorId: zariyaVendor._id,
        coupleUserId: coupleUser._id,
        bookingId: completedBooking._id,
        rating: 5,
        title: 'Breathtaking pre-wedding frames',
        comment:
          'Kabir and his team made us feel completely effortless in front of the camera. Every golden-hour frame looks like a magazine editorial.',
        isVerifiedBooking: true,
        moderationStatus: 'APPROVED',
      },
    },
    { upsert: true, new: true }
  );

  await Wishlist.findOneAndUpdate(
    { userId: coupleUser._id, vendorId: tajVendor._id },
    { $setOnInsert: { userId: coupleUser._id, vendorId: tajVendor._id } },
    { upsert: true, new: true }
  );

  const existingNotif = await Notification.findOne({
    recipientId: coupleUser._id,
    title: 'Venue Booking Confirmed',
  });
  if (!existingNotif) {
    await Notification.create({
      recipientId: coupleUser._id,
      type: 'BOOKING_CONFIRMED',
      title: 'Venue Booking Confirmed',
      message: `Your booking ${confirmedBooking.bookingCode} with Taj Aravalli Heritage Palace is confirmed.`,
      link: '/dashboard/bookings',
    });
  }

  console.log(`Wedora idempotent seed complete! Seeded/verified ${SEED_VENDORS.length} vendors.`);
  console.log('Demo Accounts (Password: Wedora@2026):');
  console.log('  Couple : couple@wedora.in');
  console.log('  Vendor : photo@wedora.in / venue@wedora.in / decor@wedora.in');
  console.log('  Planner: planner@wedora.in');
  console.log('  Admin  : admin@wedora.in');

  await disconnectDB();
};

if (require.main === module) {
  seed().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = seed;
