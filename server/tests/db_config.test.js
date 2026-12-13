const { connectDB, redactCredentials } = require('../src/config/db');

describe('Database Configuration & Credential Safety', () => {
  it('redacts database credentials from MongoDB connection error strings', () => {
    const raw =
      'Authentication failed for mongodb+srv://demo_user:SecretPass123@cluster0.example.mongodb.net/wedora';
    const sanitized = redactCredentials(raw);
    expect(sanitized).not.toContain('SecretPass123');
    expect(sanitized).toContain('mongodb+srv://demo_user:***@cluster0.example.mongodb.net/wedora');
  });

  it('rejects placeholder <db_password> URI gracefully without exposing credentials', async () => {
    await expect(
      connectDB(
        'mongodb+srv://demo_user:<db_password>@cluster0.example.mongodb.net/wedora'
      )
    ).rejects.toThrow(/<db_password> placeholder/i);
  });

  it('rejects empty MONGODB_URI cleanly', async () => {
    await expect(connectDB('')).rejects.toThrow(/MONGODB_URI is not configured/i);
  });
});
