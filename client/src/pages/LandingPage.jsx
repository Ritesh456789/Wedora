import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Camera,
  Flower2,
  Utensils,
  Sparkles,
  Music,
  CheckCircle2,
  Calendar,
  Wallet,
  Users,
  Mail,
  ShieldCheck,
  Star,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import SafeImage from '../components/common/SafeImage';
import api from '../services/api';
import { formatINR } from '../utils/formatters';

const POPULAR_CATEGORIES = [
  { name: 'Wedding Venues', icon: Building2, count: 'Heritage & Resorts' },
  { name: 'Photographers', icon: Camera, count: 'Candid & Editorial' },
  { name: 'Decorators', icon: Flower2, count: 'Mandap & Florals' },
  { name: 'Caterers', icon: Utensils, count: 'Royal Banquets' },
  { name: 'Makeup Artists', icon: Sparkles, count: 'Bridal Glam' },
  { name: 'DJs', icon: Music, count: 'Sangeet & Dhol' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Wedding Profile',
    description:
      'Set your wedding city, dates, guest estimate, and INR budget in minutes to unlock your personalized command center.',
  },
  {
    step: '02',
    title: 'Discover & Compare Verified Vendors',
    description:
      'Browse curated venues, photographers, decorators, and artists across India with transparent packages and live date availability.',
  },
  {
    step: '03',
    title: 'Orchestrate Every Function Seamlessly',
    description:
      'Manage Haldi, Mehendi, Sangeet, and Wedding timelines, track expenses, collect RSVPs, and collaborate with your planner.',
  },
];

const PLANNING_FEATURES = [
  {
    icon: Wallet,
    title: 'Smart INR Budget Planner',
    description: 'Track category allocations, paid advances, and remaining balances with visual analytics.',
  },
  {
    icon: Users,
    title: 'Guest List & CSV RSVPs',
    description: 'Import families in bulk, track meal preferences, and send unique digital RSVP links.',
  },
  {
    icon: Calendar,
    title: 'Multi-Function Schedules',
    description: 'Coordinate Haldi, Mehendi, Sangeet, Pheras, and Reception timelines in one view.',
  },
  {
    icon: Mail,
    title: 'Bespoke Digital Invitations',
    description: 'Publish a private shareable wedding website with your story, map links, and RSVP form.',
  },
  {
    icon: ShieldCheck,
    title: 'Conflict-Free Bookings',
    description: 'Real-time vendor date availability checks prevent double bookings on peak auspicious dates.',
  },
  {
    icon: CheckCircle2,
    title: 'Planner Collaboration',
    description: 'Assign tasks and schedules to your wedding planner with role-scoped permissions.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Planning our three-day Udaipur wedding from Bengaluru felt effortless. We booked our palace, decorator, and photographer right inside Wedora.',
    couple: 'Ananya & Rohan',
    city: 'Udaipur Wedding',
  },
  {
    quote:
      'The budget tracker and CSV guest RSVP manager saved our families dozens of spreadsheets during Sangeet and Pheras prep.',
    couple: 'Meera & Siddharth',
    city: 'Jaipur Wedding',
  },
  {
    quote:
      'As a wedding planner handling four concurrent weddings, having every timeline, vendor contact, and task in one workspace is transformative.',
    couple: 'Priya Nair',
    city: 'Lead Wedding Planner, Mumbai',
  },
];

const FAQS = [
  {
    q: 'Is Wedora free for couples to start planning?',
    a: 'Yes. Couples can create a wedding profile, manage budgets, import guests, build schedules, and publish a digital invitation completely free.',
  },
  {
    q: 'How does Wedora verify wedding vendors?',
    a: 'Every vendor undergoes portfolio, identity, and service verification by our curation team before receiving the Verified badge.',
  },
  {
    q: 'Can we manage Haldi, Mehendi, Sangeet, and Reception separately?',
    a: 'Yes. Wedora supports unlimited wedding functions under one project, complete with timings, dress codes, and linked vendors.',
  },
  {
    q: 'Does Wedora prevent double-booking on auspicious wedding dates?',
    a: 'Yes. Each vendor sets their daily booking capacity and blocked dates, and our backend validates availability before confirming any booking.',
  },
];

function VendorPreviewCard({ vendor }) {
  return (
    <Link
      to={`/vendors/${vendor.slug || vendor._id}`}
      className="card-luxury group flex flex-col overflow-hidden hover:shadow-card"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-champagne">
        <SafeImage
          src={vendor.coverImage?.url}
          alt={vendor.businessName}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {vendor.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-burgundy px-2.5 py-1 text-[11px] font-medium text-ivory shadow-sm">
              <Sparkles className="h-3 w-3 text-gold-light" />
              Featured
            </span>
          )}
          {vendor.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-charcoal shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-dark" />
              Verified
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>{vendor.category}</span>
            <span className="inline-flex items-center gap-1 font-medium text-charcoal">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              {vendor.averageRating ? vendor.averageRating.toFixed(1) : 'New'}
            </span>
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-charcoal group-hover:text-gold-dark">
            {vendor.businessName}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5 text-gold-dark" />
            {vendor.city}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
          <div>
            <span className="block text-[11px] text-muted">Starting from</span>
            <span className="font-semibold text-charcoal">{formatINR(vendor.startingPrice)}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-burgundy">
            View Details <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function LandingPage() {
  const [venues, setVenues] = useState([]);
  const [photographers, setPhotographers] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    const loadFeatured = async () => {
      try {
        const [vRes, pRes] = await Promise.all([
          api.get('/vendors?category=Wedding%20Venues&limit=3'),
          api.get('/vendors?category=Photographers&featured=true&limit=6'),
        ]);
        if (!active) return;
        setVenues(vRes.data?.data?.vendors || []);
        setPhotographers(pRes.data?.data?.vendors || []);
      } catch (_err) {
        // Silently degrade if API is offline on initial preview
      }
    };
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-ivory via-ivory to-champagne/50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-light bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-widest text-gold-dark">
              <Sparkles className="h-3.5 w-3.5" />
              India’s Modern Wedding Operating System
            </span>
            <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight tracking-tight text-charcoal sm:text-5xl lg:text-[3.4rem]">
              Your Dream Wedding, Beautifully Planned.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Wedora brings together India’s finest wedding venues, photographers, and artisans with intelligent INR budget tracking, guest RSVPs, and Haldi-to-Reception scheduling in one calm, luxurious workspace.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/vendors" className="btn-primary px-6 py-3 text-base">
                Explore Vendors
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="btn-secondary px-6 py-3 text-base">
                Start Planning
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="font-serif text-xl font-semibold text-charcoal sm:text-2xl">12+</p>
                <p className="text-xs text-muted">Curated Categories</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-charcoal sm:text-2xl">14 Cities</p>
                <p className="text-xs text-muted">Across India</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-charcoal sm:text-2xl">100%</p>
                <p className="text-xs text-muted">Verified Bookings</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-xl">
              <div className="overflow-hidden rounded-2xl border border-border bg-white p-2.5 shadow-card">
                <SafeImage
                  src="/images/couple-hero.png"
                  alt="Indian wedding couple in heritage palace courtyard"
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:absolute sm:-bottom-6 sm:left-6 sm:right-6 sm:mt-0">
                <div className="rounded-xl border border-border bg-white/95 p-3.5 shadow-soft backdrop-blur">
                  <p className="text-[11px] uppercase tracking-wider text-muted">Live Example</p>
                  <p className="font-serif text-sm font-semibold text-charcoal">Ananya & Rohan • Udaipur</p>
                </div>
                <Link
                  to="/wedding/ananya-and-rohan"
                  className="flex items-center justify-between rounded-xl border border-gold-light bg-burgundy p-3.5 text-white shadow-soft transition hover:bg-burgundy-dark"
                >
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-gold-light">Digital Invite</p>
                    <p className="text-sm font-medium">Preview Live Page</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-gold-light" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Popular Vendor Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">Curated Marketplace</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
              Popular Vendor Categories
            </h2>
          </div>
          <Link to="/vendors" className="inline-flex items-center gap-1.5 text-sm font-medium text-burgundy hover:underline">
            Browse all 12 categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/vendors?category=${encodeURIComponent(cat.name)}`}
                className="card-luxury group flex flex-col items-center p-5 text-center hover:border-gold hover:shadow-card"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne text-gold-dark transition group-hover:bg-gold group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-serif text-base font-semibold text-charcoal">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-muted">{cat.count}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 7. Featured Wedding Venues */}
      <section className="border-y border-border bg-champagne/40 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">Royal Destinations</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                Featured Wedding Venues
              </h2>
            </div>
            <Link to="/vendors?category=Wedding%20Venues" className="text-sm font-medium text-burgundy hover:underline">
              Explore all venues
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {venues.length > 0 ? (
              venues.map((v) => <VendorPreviewCard key={v._id} vendor={v} />)
            ) : (
              <div className="col-span-full rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted">
                Start the Wedora API & run the seed script to showcase live palace venues here.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. Featured Photographers */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">Timeless Storytelling</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
              Featured Photographers
            </h2>
          </div>
          <Link to="/vendors?category=Photographers" className="text-sm font-medium text-burgundy hover:underline">
            View all photographers
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {photographers.length > 0 ? (
            photographers.map((v) => <VendorPreviewCard key={v._id} vendor={v} />)
          ) : (
            <div className="col-span-full rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted">
              Photographers load live from the Wedora marketplace database.
            </div>
          )}
        </div>
      </section>

      {/* 9. How Wedora Works */}
      <section id="how-it-works" className="border-y border-border bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">Effortless Orchestration</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-charcoal sm:text-4xl">
              How Wedora Works
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="rounded-2xl border border-border bg-ivory/70 p-6">
                <span className="font-serif text-3xl font-semibold text-gold">{item.step}</span>
                <h3 className="mt-3 font-serif text-xl font-semibold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Wedding Planning Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">All-In-One Suite</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-charcoal sm:text-4xl">
            Every Detail, Gracefully Managed
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLANNING_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card-luxury p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blush text-burgundy">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold text-charcoal">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 11. Testimonials */}
      <section className="border-y border-border bg-champagne/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
            Loved by Couples & Wedding Planners
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <blockquote key={t.couple} className="card-luxury flex flex-col justify-between p-6">
                <p className="text-sm italic leading-relaxed text-charcoal/90">“{t.quote}”</p>
                <footer className="mt-5 border-t border-border pt-3">
                  <p className="font-serif text-base font-semibold text-charcoal">{t.couple}</p>
                  <p className="text-xs text-muted">{t.city}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 12. FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="card-luxury overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-charcoal min-h-[52px]"
                >
                  <span className="font-serif text-base font-semibold">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 13. Footer */}
      <Footer />
    </div>
  );
}
