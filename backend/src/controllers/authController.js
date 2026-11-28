import { clearLoginFailures, recordLoginFailure } from '../middleware/rateLimit.js';
import { changePassword as changePasswordService, getTokenLifetimeSeconds, getUserById, loginUser, registerUser, requestPasswordReset, resetPassword, updateAvatar as updateAvatarService, updateProfile as updateProfileService } from '../services/authService.js';
import { logServerError, sendApiError } from '../utils/apiError.js';

const authCookieName = 'smart-todo.session';
const isProduction = process.env.NODE_ENV === 'production';
const displayNamePattern = /^[a-zA-Z0-9\u0E00-\u0E7F\s]{1,100}$/;
const authCookieBaseOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'lax' : 'strict',
    path: '/',
};
const authCookieOptions = { ...authCookieBaseOptions, maxAge: getTokenLifetimeSeconds() * 1000 };
function sendAuthenticated(res, status, result) {
    res.cookie(authCookieName, result.token, authCookieOptions);
    return res.status(status).json({ success: true, data: { user: result.user } });
}

function validationError(res, message) {
    return sendApiError(res, 400, 'VALIDATION_ERROR', message);
}

function databaseError(res, error) {
    logServerError('Authentication database error', error);
    if ([2601, 2627].includes(error.number)) return sendApiError(res, 409, 'ACCOUNT_ALREADY_EXISTS', 'อีเมลนี้มีบัญชีอยู่แล้ว');
    return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'ระบบขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง');
}

export async function register(req, res) {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const password = req.body?.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return validationError(res, 'กรุณาระบุอีเมลที่ถูกต้อง');
    if (displayName.length < 1 || displayName.length > 100) return validationError(res, 'ชื่อที่แสดงต้องมี 1–100 ตัวอักษร');
    if (typeof password !== 'string' || password.length < 10 || password.length > 200) return validationError(res, 'รหัสผ่านต้องมี 10–200 ตัวอักษร');
    try { return sendAuthenticated(res, 201, await registerUser({ email, displayName, password })); }
    catch (error) { return databaseError(res, error); }
}

export async function login(req, res) {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    if (!email || typeof password !== 'string') return validationError(res, 'กรุณาระบุอีเมลและรหัสผ่าน');
    try {
        const result = await loginUser({ email, password });
        if (!result) {
            recordLoginFailure(req);
            return sendApiError(res, 401, 'INVALID_CREDENTIALS', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        }
        clearLoginFailures(req);
        return sendAuthenticated(res, 200, result);
    } catch (error) { return databaseError(res, error); }
}

export async function me(req, res) {
    const user = await getUserById(req.auth.userId);
    if (!user) return sendApiError(res, 404, 'USER_NOT_FOUND', 'ไม่พบบัญชีผู้ใช้');
    return res.json({ success: true, data: user });
}

export async function updateAvatar(req, res) {
    const avatarUrl = req.body?.avatarUrl;
    if (avatarUrl !== null && avatarUrl !== undefined && avatarUrl !== '') {
        if (typeof avatarUrl !== 'string' || !avatarUrl.startsWith('data:image/') || avatarUrl.length > 16384) {
            return validationError(res, 'รูปโปรไฟล์ต้องเป็น Data URL ของรูปภาพขนาดเล็ก (ไม่เกิน 16KB)');
        }
    }
    try {
        const updated = await updateAvatarService(req.auth.userId, avatarUrl || null);
        return res.json({ success: true, data: updated });
    } catch (error) {
        return databaseError(res, error);
    }
}

export async function updateProfile(req, res) {
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    if (!displayName || displayName.length > 100 || !displayNamePattern.test(displayName)) {
        return validationError(res, 'ชื่อที่แสดงต้องมีความยาว 1–100 ตัวอักษร และใช้ได้เฉพาะตัวอักษรและตัวเลขเท่านั้น');
    }
    try {
        const updated = await updateProfileService(req.auth.userId, displayName);
        return res.json({ success: true, data: updated });
    } catch (error) {
        return databaseError(res, error);
    }
}

export async function changePassword(req, res) {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
        return validationError(res, 'กรุณาระบุรหัสผ่านปัจจุบัน');
    }
    if (typeof newPassword !== 'string' || newPassword.length < 10 || newPassword.length > 200) {
        return validationError(res, 'รหัสผ่านใหม่ต้องมีความยาว 10–200 ตัวอักษร');
    }
    if (currentPassword === newPassword) {
        return validationError(res, 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม');
    }
    try {
        await changePasswordService(req.auth.userId, { currentPassword, newPassword });
        return res.json({ success: true, message: 'เปลี่ยนรหัสผ่านสำเร็จเรียบร้อยแล้ว' });
    } catch (error) {
        if (error.code === 'INVALID_CURRENT_PASSWORD') {
            return sendApiError(res, 400, 'INVALID_CURRENT_PASSWORD', error.message);
        }
        return databaseError(res, error);
    }
}

export async function logout(_req, res) {
    res.clearCookie(authCookieName, authCookieBaseOptions);
    return res.status(204).end();
}

export async function forgotPassword(req, res) {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return validationError(res, 'Please enter a valid email address');
    }
    try {
        await requestPasswordReset(email);
        return res.status(202).json({
            success: true,
            message: 'If an account exists for that email, password reset instructions will be sent.',
        });
    } catch (error) {
        logServerError('Password reset request failed', error);
        if (error.code === 'PASSWORD_RESET_EMAIL_NOT_CONFIGURED') {
            return sendApiError(res, 503, 'PASSWORD_RESET_UNAVAILABLE', 'Password reset email is not configured');
        }
        return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'Unable to process password reset request');
    }
}

export async function completePasswordReset(req, res) {
    const { token, password } = req.body ?? {};
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
        return validationError(res, 'Password reset link is invalid or expired');
    }
    if (typeof password !== 'string' || password.length < 10 || password.length > 200) {
        return validationError(res, 'Password must be 10–200 characters');
    }
    try {
        const updated = await resetPassword({ token, password });
        if (!updated) return sendApiError(res, 400, 'INVALID_RESET_TOKEN', 'Password reset link is invalid or expired');
        return res.json({ success: true, message: 'Password has been reset' });
    } catch (error) {
        return databaseError(res, error);
    }
}
