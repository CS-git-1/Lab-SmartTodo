import { sendApiError } from '../utils/apiError.js';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 3;
const AUTH_ACTION_MAX_ATTEMPTS = 5;

const loginAttempts = new Map();
const ipActionAttempts = new Map();

function getClientIp(req) {
    return req.ip || req.socket?.remoteAddress || 'unknown';
}

function getLoginKey(req) {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return `${getClientIp(req)}:${email || '__empty__'}`;
}

function pruneExpired(store, now = Date.now()) {
    for (const [key, entry] of store.entries()) {
        if (entry.resetAt <= now) {
            store.delete(key);
        }
    }
}

const cleanupTimer = setInterval(() => {
    const now = Date.now();
    pruneExpired(loginAttempts, now);
    pruneExpired(ipActionAttempts, now);
}, 5 * 60 * 1000);
cleanupTimer.unref();

function sendTooManyRequests(res, resetAt, buildMessage) {
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    const waitMinutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.set('Retry-After', String(retryAfterSeconds));
    return sendApiError(res, 429, 'TOO_MANY_REQUESTS', buildMessage(waitMinutes));
}

export function loginRateLimiter(req, res, next) {
    const now = Date.now();
    const key = getLoginKey(req);
    const entry = loginAttempts.get(key);

    if (entry && entry.resetAt <= now) {
        loginAttempts.delete(key);
        return next();
    }

    if (entry && entry.count >= LOGIN_MAX_FAILURES) {
        return sendTooManyRequests(
            res,
            entry.resetAt,
            (waitMinutes) => `ลองเข้าสู่ระบบผิดเกิน ${LOGIN_MAX_FAILURES} ครั้ง กรุณารออีก ${waitMinutes} นาทีแล้วลองใหม่อีกครั้ง`,
        );
    }

    return next();
}

export function recordLoginFailure(req) {
    const now = Date.now();
    const key = getLoginKey(req);
    const entry = loginAttempts.get(key);

    if (!entry || entry.resetAt <= now) {
        loginAttempts.set(key, { count: 1, resetAt: now + FIFTEEN_MINUTES_MS });
        return;
    }

    entry.count += 1;
}

export function clearLoginFailures(req) {
    loginAttempts.delete(getLoginKey(req));
}

export function createIpRateLimiter({
    scope,
    maxAttempts = AUTH_ACTION_MAX_ATTEMPTS,
    windowMs = FIFTEEN_MINUTES_MS,
    buildMessage,
}) {
    return function ipRateLimiter(req, res, next) {
        const now = Date.now();
        const key = `${scope}:${getClientIp(req)}`;
        const entry = ipActionAttempts.get(key);

        if (!entry || entry.resetAt <= now) {
            ipActionAttempts.set(key, { count: 1, resetAt: now + windowMs });
            return next();
        }

        if (entry.count >= maxAttempts) {
            return sendTooManyRequests(res, entry.resetAt, buildMessage);
        }

        entry.count += 1;
        return next();
    };
}

export const registerRateLimiter = createIpRateLimiter({
    scope: 'register',
    buildMessage: (waitMinutes) => `สมัครสมาชิกถี่เกินไป กรุณารออีก ${waitMinutes} นาทีแล้วลองใหม่อีกครั้ง`,
});

export const forgotPasswordRateLimiter = createIpRateLimiter({
    scope: 'forgot-password',
    buildMessage: (waitMinutes) => `ส่งคำขอรีเซ็ตรหัสผ่านถี่เกินไป กรุณารออีก ${waitMinutes} นาทีแล้วลองใหม่อีกครั้ง`,
});
