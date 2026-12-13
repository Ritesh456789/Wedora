const mongoose = require('mongoose');
const Vendor = require('../models/Vendor');
const VendorPackage = require('../models/VendorPackage');
const VendorAvailability = require('../models/VendorAvailability');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Category = require('../models/Category');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { generateUniqueSlug } = require('../utils/slugify');
const { VENDOR_CATEGORIES, BOOKING_STATUS } = require('../utils/constants');
const { uploadBufferToStorage, deleteFromStorage } = require('../middleware/uploadMiddleware');

const getVendorForUser = async (userId) => {
  const vendor = await Vendor.findOne({ userId });
  if (!vendor) {
    throw new ApiError(404, 'Vendor business profile not found. Please complete onboarding.');
  }
  return vendor;
};

const listCategories = asyncHandler(async (_req, res) => {
  let categories = await Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
  if (!categories.length) {
    categories = VENDOR_CATEGORIES.map((name, idx) => ({
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      displayOrder: idx,
      isActive: true,
    }));
  }
  res.status(200).json(new ApiResponse(200, { categories }, 'Categories fetched'));
});

const listVendors = asyncHandler(async (req, res) => {
  const {
    q,
    city,
    category,
    minPrice,
    maxPrice,
    minRating,
    date,
    verifiedOnly,
    featured,
    sort = 'popular',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { verificationStatus: { $ne: 'REJECTED' } };

  if (city) {
    filter.city = { $regex: new RegExp(city.trim(), 'i') };
  }
  if (category) {
    filter.category = category;
  }
  if (verifiedOnly === 'true') {
    filter.isVerified = true;
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (minPrice || maxPrice) {
    filter.startingPrice = {};
    if (minPrice) filter.startingPrice.$gte = Number(minPrice);
    if (maxPrice) filter.startingPrice.$lte = Number(maxPrice);
  }
  if (minRating) {
    filter.averageRating = { $gte: Number(minRating) };
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [
      { businessName: regex },
      { shortDescription: regex },
      { description: regex },
      { city: regex },
      { category: regex },
      { tags: regex },
    ];
  }

  // Availability filter for specific dateKey YYYY-MM-DD
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const blocked = await VendorAvailability.find({
      dateKey: date,
      isBlocked: true,
    }).distinct('vendorId');

    const confirmedBookingsByVendor = await Booking.aggregate([
      {
        $match: {
          dateKey: date,
          status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.COMPLETED] },
        },
      },
      { $group: { _id: '$vendorId', count: { $sum: 1 } } },
    ]);

    const candidateVendors = await Vendor.find({ _id: { $in: confirmedBookingsByVendor.map((b) => b._id) } })
      .select('_id maxDailyBookings')
      .lean();
    const overrides = await VendorAvailability.find({
      dateKey: date,
      vendorId: { $in: candidateVendors.map((v) => v._id) },
    }).lean();

    const overrideMap = new Map(overrides.map((o) => [o._id ? o.vendorId.toString() : '', o]));
    const countMap = new Map(confirmedBookingsByVendor.map((b) => [b._id.toString(), b.count]));

    const fullVendorIds = candidateVendors
      .filter((v) => {
        const cap = overrideMap.get(v._id.toString())?.maxBookingsOverride || v.maxDailyBookings || 1;
        return (countMap.get(v._id.toString()) || 0) >= cap;
      })
      .map((v) => v._id);

    const unavailableIds = [...blocked, ...fullVendorIds];
    if (unavailableIds.length) {
      filter._id = { $nin: unavailableIds };
    }
  }

  const sortMap = {
    popular: { isFeatured: -1, isVerified: -1, totalBookings: -1, averageRating: -1 },
    rating: { averageRating: -1, totalReviews: -1 },
    price_asc: { startingPrice: 1 },
    price_desc: { startingPrice: -1 },
    newest: { createdAt: -1 },
  };
  const sortQuery = sortMap[sort] || sortMap.popular;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [vendors, total] = await Promise.all([
    Vendor.find(filter).sort(sortQuery).skip(skip).limit(limitNum).lean(),
    Vendor.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { vendors },
      'Vendors fetched successfully',
      {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      }
    )
  );
});

const getVendorDetail = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug };

  const vendor = await Vendor.findOne(query).lean();
  if (!vendor) {
    throw new ApiError(404, 'Vendor not found');
  }

  const [packages, reviews, blockedDates] = await Promise.all([
    VendorPackage.find({ vendorId: vendor._id, isActive: true }).sort({ price: 1 }).lean(),
    Review.find({ vendorId: vendor._id, moderationStatus: 'APPROVED' })
      .populate('coupleUserId', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    VendorAvailability.find({ vendorId: vendor._id, isBlocked: true })
      .select('dateKey note')
      .lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      vendor,
      packages,
      reviews,
      blockedDates,
    })
  );
});

const getMyProfile = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOne({ userId: req.user._id });
  if (!vendor) {
    return res.status(200).json(new ApiResponse(200, { vendor: null }, 'No vendor profile yet'));
  }
  const packages = await VendorPackage.find({ vendorId: vendor._id }).sort({ price: 1 });
  res.status(200).json(new ApiResponse(200, { vendor, packages }));
});

const upsertMyProfile = asyncHandler(async (req, res) => {
  let vendor = await Vendor.findOne({ userId: req.user._id });

  if (!vendor) {
    vendor = await Vendor.create({
      ...req.body,
      userId: req.user._id,
      slug: generateUniqueSlug(req.body.businessName),
    });
    req.user.onboardingCompleted = true;
    await req.user.save();
    return res.status(201).json(new ApiResponse(201, { vendor }, 'Vendor profile created'));
  }

  Object.assign(vendor, req.body);
  await vendor.save();
  res.status(200).json(new ApiResponse(200, { vendor }, 'Vendor profile updated'));
});

const uploadCoverImage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const uploaded = await uploadBufferToStorage(req.file, 'wedora/vendors/covers');
  if (vendor.coverImage?.publicId) {
    await deleteFromStorage(vendor.coverImage.publicId);
  }
  vendor.coverImage = uploaded;
  await vendor.save();
  res.status(200).json(new ApiResponse(200, { coverImage: vendor.coverImage }, 'Cover image uploaded'));
});

const uploadPortfolioImage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  if (vendor.portfolioImages.length >= 20) {
    throw new ApiError(400, 'Portfolio limit of 20 images reached');
  }
  const uploaded = await uploadBufferToStorage(req.file, 'wedora/vendors/portfolio');
  vendor.portfolioImages.push({
    ...uploaded,
    caption: req.body.caption || '',
  });
  await vendor.save();
  res.status(201).json(
    new ApiResponse(201, { portfolioImages: vendor.portfolioImages }, 'Portfolio image added')
  );
});

const deletePortfolioImage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const image = vendor.portfolioImages.id(req.params.imageId);
  if (!image) {
    throw new ApiError(404, 'Portfolio image not found');
  }
  await deleteFromStorage(image.publicId);
  image.deleteOne();
  await vendor.save();
  res.status(200).json(
    new ApiResponse(200, { portfolioImages: vendor.portfolioImages }, 'Portfolio image removed')
  );
});

const listMyPackages = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const packages = await VendorPackage.find({ vendorId: vendor._id }).sort({ price: 1 });
  res.status(200).json(new ApiResponse(200, { packages }));
});

const createPackage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const pkg = await VendorPackage.create({
    ...req.body,
    vendorId: vendor._id,
  });
  res.status(201).json(new ApiResponse(201, { package: pkg }, 'Service package created'));
});

const updatePackage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const pkg = await VendorPackage.findById(req.params.packageId);
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }
  if (pkg.vendorId.toString() !== vendor._id.toString()) {
    throw new ApiError(403, 'You cannot modify another vendor’s package');
  }
  Object.assign(pkg, req.body);
  await pkg.save();
  res.status(200).json(new ApiResponse(200, { package: pkg }, 'Package updated'));
});

const deletePackage = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const pkg = await VendorPackage.findById(req.params.packageId);
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }
  if (pkg.vendorId.toString() !== vendor._id.toString()) {
    throw new ApiError(403, 'You cannot delete another vendor’s package');
  }
  await pkg.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Package deleted'));
});

const getMyAvailability = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const [availability, bookings] = await Promise.all([
    VendorAvailability.find({ vendorId: vendor._id }).sort({ dateKey: 1 }),
    Booking.find({
      vendorId: vendor._id,
      status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACCEPTED] },
    }).select('dateKey bookingCode status eventFunction'),
  ]);
  res.status(200).json(new ApiResponse(200, { availability, bookings }));
});

const upsertAvailability = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);
  const { dateKey, isBlocked, maxBookingsOverride, note } = req.body;
  const record = await VendorAvailability.findOneAndUpdate(
    { vendorId: vendor._id, dateKey },
    { vendorId: vendor._id, dateKey, isBlocked, maxBookingsOverride, note },
    { upsert: true, new: true, runValidators: true }
  );
  res.status(200).json(new ApiResponse(200, { availability: record }, 'Availability updated'));
});

const getMyAnalytics = asyncHandler(async (req, res) => {
  const vendor = await getVendorForUser(req.user._id);

  const [bookingStats, earningsAgg, recentBookings, payments] = await Promise.all([
    Booking.aggregate([
      { $match: { vendorId: vendor._id } },
      { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$totalAmount' } } },
    ]),
    Payment.aggregate([
      { $match: { vendorId: vendor._id, status: 'SUCCEEDED' } },
      { $group: { _id: null, totalEarned: { $sum: '$amount' }, txCount: { $sum: 1 } } },
    ]),
    Booking.find({ vendorId: vendor._id })
      .populate('weddingId', 'partnerOneName partnerTwoName city weddingDate')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Payment.find({ vendorId: vendor._id, status: 'SUCCEEDED' })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const statusCounts = bookingStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.status(200).json(
    new ApiResponse(200, {
      vendor,
      summary: {
        totalBookings: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        pendingRequests: statusCounts.PENDING || 0,
        confirmedBookings: statusCounts.CONFIRMED || 0,
        completedBookings: statusCounts.COMPLETED || 0,
        totalEarnings: earningsAgg[0]?.totalEarned || 0,
        transactionsCount: earningsAgg[0]?.txCount || 0,
        averageRating: vendor.averageRating,
        totalReviews: vendor.totalReviews,
      },
      statusBreakdown: bookingStats,
      recentBookings,
      recentPayments: payments,
    })
  );
});

module.exports = {
  listCategories,
  listVendors,
  getVendorDetail,
  getMyProfile,
  upsertMyProfile,
  uploadCoverImage,
  uploadPortfolioImage,
  deletePortfolioImage,
  listMyPackages,
  createPackage,
  updatePackage,
  deletePackage,
  getMyAvailability,
  upsertAvailability,
  getMyAnalytics,
};
