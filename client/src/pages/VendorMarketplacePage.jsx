import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Star,
  ShieldCheck,
  Heart,
  Scale,
  ArrowRight,
  X,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import SafeImage from '../components/common/SafeImage';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { SkeletonCard } from '../components/common/SkeletonCard';
import api from '../services/api';
import { formatINR, INDIAN_CITIES, VENDOR_CATEGORIES } from '../utils/formatters';

export default function VendorMarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useSelector((state) => state.auth);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(q);
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [vendors, setVendors] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [compareList, setCompareList] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (user && ['COUPLE', 'PLANNER'].includes(user.role)) {
      api
        .get('/wishlist')
        .then((res) => {
          const ids = new Set(
            (res.data?.data?.wishlist || []).map((w) => w.vendorId?._id).filter(Boolean)
          );
          setWishlistIds(ids);
        })
        .catch(() => {});
    }
  }, [user]);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedQ) params.set('q', debouncedQ);
      if (city) params.set('city', city);
      if (category) params.set('category', category);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (minRating) params.set('minRating', minRating);
      if (date) params.set('date', date);
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      setSearchParams(params, { replace: true });
      const res = await api.get(`/vendors?${params.toString()}`);
      setVendors(res.data?.data?.vendors || []);
      setMeta(res.data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load vendors');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, city, category, maxPrice, minRating, date, sort, page, setSearchParams]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  const toggleWishlist = async (vendorId) => {
    if (!user || !['COUPLE', 'PLANNER'].includes(user.role)) {
      toast.error('Please sign in as a couple to save favorites');
      return;
    }
    try {
      if (wishlistIds.has(vendorId)) {
        await api.delete(`/wishlist/${vendorId}`);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(vendorId);
          return next;
        });
        toast.success('Removed from wishlist');
      } else {
        await api.post('/wishlist', { vendorId });
        setWishlistIds((prev) => new Set(prev).add(vendorId));
        toast.success('Saved to wishlist');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update wishlist');
    }
  };

  const toggleCompare = (vendor) => {
    setCompareList((prev) => {
      const exists = prev.some((v) => v._id === vendor._id);
      if (exists) return prev.filter((v) => v._id !== vendor._id);
      if (prev.length >= 3) {
        toast.error('You can compare up to 3 vendors at once');
        return prev;
      }
      return [...prev, vendor];
    });
  };

  const resetFilters = () => {
    setQ('');
    setCity('');
    setCategory('');
    setMaxPrice('');
    setMinRating('');
    setDate('');
    setSort('popular');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <div className="border-b border-border bg-champagne/40 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">
            Curated Vendor Directory
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-4xl">
            Discover Trusted Wedding Vendors
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Search verified Indian venues, photographers, decorators, caterers, and bridal artists with live date availability and transparent INR pricing.
          </p>

          {/* Search & Quick Filter Bar */}
          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by vendor name, city, or style..."
                className="input-luxury pl-10"
              />
            </div>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              className="input-luxury md:w-44"
              aria-label="Filter by city"
            >
              <option value="">All Cities</option>
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="input-luxury md:w-52"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {VENDOR_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="btn-secondary md:w-auto"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>
          </div>

          {/* Expandable Advanced Filters */}
          {filtersOpen && (
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  Max Starting Budget (INR)
                </label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 250000"
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => {
                    setMinRating(e.target.value);
                    setPage(1);
                  }}
                  className="input-luxury"
                >
                  <option value="">Any Rating</option>
                  <option value="4.5">4.5★ & above</option>
                  <option value="4">4.0★ & above</option>
                  <option value="3.5">3.5★ & above</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  Available on Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setPage(1);
                  }}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  Sort By
                </label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="input-luxury"
                >
                  <option value="popular">Popularity</option>
                  <option value="rating">Highest Rated</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Results Header */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Showing <span className="font-semibold text-charcoal">{vendors.length}</span> of{' '}
            <span className="font-semibold text-charcoal">{meta.total}</span> vendors
          </p>
          <div className="flex items-center gap-3">
            {compareList.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="btn-burgundy px-4 py-2 text-xs"
              >
                <Scale className="h-4 w-4" />
                Compare ({compareList.length})
              </button>
            )}
            {(q || city || category || maxPrice || minRating || date) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-burgundy hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : vendors.length === 0 ? (
          <EmptyState
            title="No vendors match those filters"
            description="Try widening your budget, choosing another Indian city, or clearing the availability date filter."
            action={
              <button type="button" onClick={resetFilters} className="btn-primary">
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((vendor) => {
              const saved = wishlistIds.has(vendor._id);
              const compared = compareList.some((v) => v._id === vendor._id);
              return (
                <article
                  key={vendor._id}
                  className="card-luxury flex flex-col overflow-hidden hover:shadow-card"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-champagne">
                    <Link to={`/vendors/${vendor.slug || vendor._id}`}>
                      <SafeImage
                        src={vendor.coverImage?.url}
                        alt={vendor.businessName}
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    </Link>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {vendor.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-burgundy px-2.5 py-1 text-[11px] font-medium text-ivory shadow-sm">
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
                    <button
                      type="button"
                      onClick={() => toggleWishlist(vendor._id)}
                      aria-label="Toggle wishlist"
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-charcoal shadow-sm hover:scale-105"
                    >
                      <Heart
                        className={`h-4 w-4 ${saved ? 'fill-burgundy text-burgundy' : 'text-charcoal'}`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span className="font-medium text-gold-dark">{vendor.category}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                          <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                          {vendor.averageRating ? vendor.averageRating.toFixed(1) : 'New'} ({vendor.totalReviews || 0})
                        </span>
                      </div>
                      <Link to={`/vendors/${vendor.slug || vendor._id}`}>
                        <h2 className="mt-1.5 font-serif text-xl font-semibold text-charcoal hover:text-gold-dark">
                          {vendor.businessName}
                        </h2>
                      </Link>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                        {vendor.city}
                      </p>
                      <p className="mt-2.5 line-clamp-2 text-sm text-muted">
                        {vendor.shortDescription || vendor.description}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-border pt-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="block text-[11px] uppercase tracking-wider text-muted">
                            Starting Price
                          </span>
                          <span className="font-serif text-lg font-semibold text-charcoal">
                            {formatINR(vendor.startingPrice)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCompare(vendor)}
                            className={`rounded-xl border px-2.5 py-2 text-xs font-medium min-h-[40px] ${
                              compared
                                ? 'border-burgundy bg-blush text-burgundy'
                                : 'border-border bg-white text-muted hover:text-charcoal'
                            }`}
                          >
                            {compared ? 'Added' : 'Compare'}
                          </button>
                          <Link
                            to={`/vendors/${vendor.slug || vendor._id}`}
                            className="btn-primary px-3.5 py-2 text-xs"
                          >
                            View <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary px-4 py-2"
            >
              Previous
            </button>
            <span className="text-sm text-muted">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              className="btn-secondary px-4 py-2"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Comparison Modal */}
      <Modal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Selected Vendors"
        maxWidth="max-w-4xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-3 pr-4 text-xs uppercase text-muted">Attribute</th>
                {compareList.map((v) => (
                  <th key={v._id} className="py-3 px-3 font-serif text-base font-semibold text-charcoal">
                    <div className="flex items-center justify-between gap-2">
                      <span>{v.businessName}</span>
                      <button
                        type="button"
                        onClick={() => toggleCompare(v)}
                        className="text-muted hover:text-burgundy"
                        aria-label="Remove from comparison"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="py-3 pr-4 font-medium text-muted">Category</td>
                {compareList.map((v) => (
                  <td key={v._id} className="py-3 px-3">{v.category}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted">City</td>
                {compareList.map((v) => (
                  <td key={v._id} className="py-3 px-3">{v.city}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted">Starting Price</td>
                {compareList.map((v) => (
                  <td key={v._id} className="py-3 px-3 font-semibold">{formatINR(v.startingPrice)}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted">Rating</td>
                {compareList.map((v) => (
                  <td key={v._id} className="py-3 px-3">
                    {v.averageRating ? `${v.averageRating.toFixed(1)}★ (${v.totalReviews})` : 'New'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted">Verified</td>
                {compareList.map((v) => (
                  <td key={v._id} className="py-3 px-3">{v.isVerified ? 'Verified' : 'Pending'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>

      <Footer />
    </div>
  );
}
