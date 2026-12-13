const crypto = require('crypto');

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const generateUniqueSlug = (base) => {
  const clean = slugify(base) || 'wedora';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${clean}-${suffix}`;
};

const generateCode = (prefix = 'WED') => {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
};

module.exports = { slugify, generateUniqueSlug, generateCode };
