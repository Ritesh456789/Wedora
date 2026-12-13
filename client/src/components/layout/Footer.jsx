import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-champagne/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy text-ivory">
                <Heart className="h-4 w-4 fill-gold-light text-gold-light" />
              </span>
              <span className="font-serif text-xl font-semibold text-charcoal">Wedora</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              India’s refined wedding orchestration platform uniting couples, curated luxury vendors, and planners.
            </p>
          </div>

          <div>
            <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-charcoal">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link to="/vendors?category=Wedding%20Venues" className="hover:text-charcoal">Heritage Venues</Link></li>
              <li><Link to="/vendors?category=Photographers" className="hover:text-charcoal">Candid Photographers</Link></li>
              <li><Link to="/vendors?category=Decorators" className="hover:text-charcoal">Floral Decorators</Link></li>
              <li><Link to="/vendors?category=Makeup%20Artists" className="hover:text-charcoal">Bridal Makeup</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-charcoal">
              Planning Suite
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link to="/register" className="hover:text-charcoal">Budget & Expenses</Link></li>
              <li><Link to="/register" className="hover:text-charcoal">Guest List & RSVPs</Link></li>
              <li><Link to="/register" className="hover:text-charcoal">Haldi, Mehendi & Sangeet</Link></li>
              <li><Link to="/wedding/ananya-and-rohan" className="hover:text-charcoal">Sample Digital Invite</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-charcoal">
              For Partners
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link to="/register?role=VENDOR" className="hover:text-charcoal">Join as Vendor</Link></li>
              <li><Link to="/register?role=PLANNER" className="hover:text-charcoal">Wedding Planners</Link></li>
              <li><Link to="/login" className="hover:text-charcoal">Partner Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Wedora Wedding Technologies Pvt. Ltd. Built for Indian Celebrations.</p>
          <p>Udaipur • Jaipur • Mumbai • Delhi NCR • Bengaluru • Goa</p>
        </div>
      </div>
    </footer>
  );
}
