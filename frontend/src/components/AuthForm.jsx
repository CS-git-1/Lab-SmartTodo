import { useState } from "react";
import { Eye, EyeOff, Sun, Moon } from "lucide-react";
import { completePasswordReset, login, register, requestPasswordReset } from "../api/authApi.js";

function getResetToken() {
    return new URLSearchParams(window.location.search).get("resetToken") || "";
}

export default function AuthForm({ onAuthenticated, theme, onToggleTheme }) {
    const [mode, setMode] = useState(() => getResetToken() ? "reset" : "login");
    const [resetToken, setResetToken] = useState(getResetToken);
    const [email, setEmail] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");

        const trimmedEmail = email.trim();
        if (mode === "login") {
            if (!trimmedEmail || !password) {
                setError("กรุณากรอกอีเมลและรหัสผ่าน");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
                return;
            }
        } else if (mode === "forgot") {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                setError("กรุณาระบุอีเมลที่ถูกต้อง");
                return;
            }
        } else if (mode === "register") {
            if (!displayName.trim()) {
                setError("กรุณาระบุชื่อที่แสดง");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                setError("กรุณาระบุอีเมลที่ถูกต้อง");
                return;
            }
            if (password.length < 10) {
                setError("รหัสผ่านต้องมี 10–200 ตัวอักษร");
                return;
            }
            if (password !== confirmPassword) {
                setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
                return;
            }
        } else if (mode === "reset") {
            if (password.length < 10) {
                setError("รหัสผ่านต้องมี 10–200 ตัวอักษร");
                return;
            }
            if (password !== confirmPassword) {
                setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
                return;
            }
        }

        setBusy(true);
        try {
            if (mode === "forgot") {
                await requestPasswordReset(trimmedEmail);
                setNotice("หากมีบัญชีที่ใช้อีเมลนี้อยู่ ระบบได้ส่งคำแนะนำในการรีเซ็ตรหัสผ่านให้แล้ว");
            } else if (mode === "reset") {
                await completePasswordReset(resetToken, password);
                window.history.replaceState({}, document.title, window.location.pathname);
                setResetToken("");
                setPassword("");
                setConfirmPassword("");
                setMode("login");
                setNotice("ตั้งรหัสผ่านใหม่สำเร็จแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที");
            } else {
                const result = mode === "login"
                    ? await login(trimmedEmail, password)
                    : await register(trimmedEmail, displayName, password);
                onAuthenticated(result);
            }
        } catch (requestError) {
            setError(requestError.message || "ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง");
        } finally {
            setBusy(false);
        }
    }

    const title = mode === "login" ? "เข้าสู่ระบบ"
        : mode === "register" ? "สร้างบัญชีใหม่"
            : mode === "forgot" ? "ลืมรหัสผ่าน" : "ตั้งรหัสผ่านใหม่";

    return (
        <main className="app auth-page">
            <section className="panel auth-panel">
                <div className="auth-panel-top">
                    <p className="eyebrow">Smart Todo</p>
                    {onToggleTheme && (
                        <button
                            className="theme-toggle-btn"
                            type="button"
                            onClick={onToggleTheme}
                            title={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
                            aria-label={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
                        >
                            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                        </button>
                    )}
                </div>
                <h1>{title}</h1>
                <form className="form auth-form" onSubmit={submit} noValidate>
                    {mode === "register" && (
                        <input value={displayName} onChange={(event) => setDisplayName(event.target.value)}
                            maxLength={100} placeholder="ชื่อที่แสดง (ตัวอักษร/ตัวเลข ไม่เกิน 100 ตัว)" aria-label="ชื่อที่แสดง" required />
                    )}
                    {mode !== "reset" && (
                        <input type="email" autoComplete="email" value={email}
                            onChange={(event) => setEmail(event.target.value)} placeholder="อีเมล" aria-label="อีเมล" required />
                    )}
                    {mode === "reset" && <p className="auth-hint">กรอกรหัสผ่านใหม่ (ความยาว 10–200 ตัวอักษร)</p>}
                    {(mode === "login" || mode === "register" || mode === "reset") && (
                        <div className="password-input-wrap">
                            <input
                                type={showPassword ? "text" : "password"}
                                autoComplete={mode === "login" ? "current-password" : "new-password"}
                                minLength={mode === "login" ? undefined : 10}
                                maxLength={200}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder={mode === "login" ? "รหัสผ่าน" : "รหัสผ่านใหม่ (อย่างน้อย 10 ตัวอักษร)"}
                                aria-label={mode === "login" ? "รหัสผ่าน" : "รหัสผ่านใหม่"}
                                required
                            />
                            <button
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    )}
                    {(mode === "register" || mode === "reset") && (
                        <div className="password-input-wrap">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                autoComplete="new-password"
                                minLength={mode === "login" ? undefined : 10}
                                maxLength={200}
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                placeholder="ยืนยันรหัสผ่านอีกครั้ง"
                                aria-label="ยืนยันรหัสผ่าน"
                                required
                            />
                            <button
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                title={showConfirmPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                aria-label={showConfirmPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                            >
                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    )}
                    <button className="add-button auth-submit-btn" type="submit" disabled={busy}>
                        {busy ? "กรุณารอสักครู่…" : mode === "login" ? "เข้าสู่ระบบ"
                            : mode === "register" ? "สมัครสมาชิก"
                                : mode === "forgot" ? "ส่งคำขอรีเซ็ตรหัสผ่าน" : "บันทึกรหัสผ่านใหม่"}
                    </button>
                </form>
                {notice && <p className="form-message success" role="status">{notice}</p>}
                {error && <p className="form-message error" role="alert">{error}</p>}
                {mode === "login" && (
                    <div className="auth-links">
                        <button className="filter-button auth-link-btn" type="button" onClick={() => { setError(""); setNotice(""); setMode("forgot"); }}>
                            ลืมรหัส?
                        </button>
                        <button className="filter-button auth-link-btn" type="button" onClick={() => { setError(""); setNotice(""); setMode("register"); }}>
                            สมัครสมาชิก
                        </button>
                    </div>
                )}
                {(mode === "register" || mode === "forgot" || mode === "reset") && (
                    <button className="filter-button" type="button" onClick={() => {
                        setError(""); setNotice(""); setPassword(""); setConfirmPassword(""); setMode("login");
                    }}>
                        กลับไปหน้าเข้าสู่ระบบ
                    </button>
                )}
            </section>
        </main>
    );
}
