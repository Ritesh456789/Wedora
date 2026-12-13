export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateInput, options = {}) => {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
};

export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const VENDOR_CATEGORIES = [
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

export const INDIAN_CITIES = [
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

export const BUDGET_CATEGORIES = [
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

export const EVENT_TYPES = ['Haldi', 'Mehendi', 'Sangeet', 'Wedding', 'Reception', 'Custom'];
