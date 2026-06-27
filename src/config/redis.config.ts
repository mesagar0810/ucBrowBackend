import Redis from 'ioredis';

// Build Redis connection config
let redisConfig: any;

// If REDIS_URL is provided, parse and use it
if (process.env.REDIS_URL) {
  const url = process.env.REDIS_URL;

  // Check if URL uses rediss:// (SSL/TLS)
  if (url.startsWith('rediss://')) {
    // Parse the URL to extract connection details
    const urlObj = new URL(url);

    // For Redis Cloud, don't force TLS - let the connection handle it
    redisConfig = {
      host: urlObj.hostname,
      port: parseInt(urlObj.port, 10),
      username: urlObj.username || 'default',
      password: urlObj.password,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      // Remove explicit TLS config - Redis Cloud handles this automatically
    };
  } else {
    // For redis:// URLs without TLS
    redisConfig = url;
  }
} else {
  // Build config from individual parameters
  redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    username: process.env.REDIS_USERNAME || 'default',
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };

  // Only add TLS if explicitly requested
  if (process.env.REDIS_TLS === 'true') {
    redisConfig.tls = {
      servername: process.env.REDIS_HOST,
      rejectUnauthorized: false,
    };
  }
}

export const redisConnection = new Redis(redisConfig);

// Handle Redis connection errors gracefully
redisConnection.on('error', (err) => {
  console.error('Redis connection error:', err.message);
  // Don't crash the app - changelog will be disabled if Redis fails
});

redisConnection.on('connect', () => {
  console.log('Redis connected successfully');
});

export default redisConfig;
