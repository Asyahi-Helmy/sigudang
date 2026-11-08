
const buckets = new Map();

function createRateLimiter({ windowMs, maxAttempts, message }) {
    return (req, res, next) => {
        const now = Date.now();
        const key = req.ip || req.socket.remoteAddress || 'unknown';

        let record = buckets.get(key);

        if (!record || now >= record.resetAt) {
            record = {
                count: 0,
                resetAt: now + windowMs
            };
        }

        record.count += 1;
        buckets.set(key, record);

        // Bersihkan data IP yang masa pembatasannya sudah habis.
        if (buckets.size > 10000) {
            for (const [ip, item] of buckets) {
                if (now >= item.resetAt) buckets.delete(ip);
            }
        }

        const remaining = Math.max(0, maxAttempts - record.count);

        res.setHeader('RateLimit-Limit', maxAttempts);
        res.setHeader('RateLimit-Remaining', remaining);
        res.setHeader(
            'RateLimit-Reset',
            Math.ceil(record.resetAt / 1000)
        );

        if (record.count > maxAttempts) {
            res.setHeader(
                'Retry-After',
                Math.max(1, Math.ceil((record.resetAt - now) / 1000))
            );

            return res.status(429).json({
                success: false,
                message
            });
        }

        next();
    };
}

const loginRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxAttempts: 10,
    message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'
});

const setupRateLimit = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    maxAttempts: 3,
    message: 'Terlalu banyak percobaan setup Admin. Coba lagi dalam 1 jam.'
});

module.exports = {
    loginRateLimit,
    setupRateLimit
};

