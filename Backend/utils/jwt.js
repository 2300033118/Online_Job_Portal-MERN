const PLACEHOLDER_SECRETS = new Set([
  'replace_with_a_long_random_secret',
  'your_secure_random_secret'
]);

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (typeof secret !== 'string' || secret.length < 32 || PLACEHOLDER_SECRETS.has(secret)) {
    const error = new Error('Set JWT_SECRET to a random secret of at least 32 characters');
    error.statusCode = 503;
    throw error;
  }
  return secret;
};

module.exports = { getJwtSecret };
