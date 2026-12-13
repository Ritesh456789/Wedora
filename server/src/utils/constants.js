const ROLES = Object.freeze({
  COUPLE: 'COUPLE',
  VENDOR: 'VENDOR',
  PLANNER: 'PLANNER',
  ADMIN: 'ADMIN',
});

const VENDOR_CATEGORIES = [
  'Wedding Venues',
  'Photographers',
  'Videographers',
  'Decorators',
  'Caterers',
  'Makeup Artists',
  'Mehendi Artists',
  'DJs',
  'Wedding Planners',
  'Invitation Designers',
  'Bridal Wear',
  'Jewellery',
];

const INDIAN_CITIES = [
  'Udaipur',
  'Jaipur',
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Lucknow',
  'Hyderabad',
  'Goa',
  'Jodhpur',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Kochi',
  'Chandigarh',
];

const BOOKING_STATUS = Object.freeze({
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
});

const VALID_BOOKING_TRANSITIONS = Object.freeze({
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CONFIRMED', 'CANCELLED'],
  REJECTED: [],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  CANCELLED: [],
  COMPLETED: [],
});

const BUDGET_CATEGORIES = [
  'Venue',
  'Catering',
  'Photography',
  'Decoration',
  'Makeup',
  'Clothing',
  'Jewellery',
  'Entertainment',
  'Travel',
  'Miscellaneous',
];

const EVENT_TYPES = ['Haldi', 'Mehendi', 'Sangeet', 'Wedding', 'Reception', 'Custom'];

const RSVP_STATUS = Object.freeze({
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  DECLINED: 'DECLINED',
});

const TASK_STATUS = Object.freeze({
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
});

const TASK_PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
});

const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'UNPAID',
  ADVANCE_PAID: 'ADVANCE_PAID',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
});

module.exports = {
  ROLES,
  VENDOR_CATEGORIES,
  INDIAN_CITIES,
  BOOKING_STATUS,
  VALID_BOOKING_TRANSITIONS,
  BUDGET_CATEGORIES,
  EVENT_TYPES,
  RSVP_STATUS,
  TASK_STATUS,
  TASK_PRIORITY,
  PAYMENT_STATUS,
};
