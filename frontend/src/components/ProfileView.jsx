import { useState, useRef } from "react";
import { User, ArrowLeft, Camera, Check, AlertCircle, Lock, Eye, EyeOff, Trash2, BarChart3, ListTodo, Sun, Moon } from "lucide-react";
import { updateProfile, changePassword, updateUserAvatar } from "../api/authApi.js";

const displayNamePattern = /^[a-zA-Z0-9\u0E00-\u0E7F\s]{1,100}$/;

function getPasswordStrength(password) {
    if (!password) return null;
    let points = 0;
    if (password.length >= 10) points += 1;
    if (password.length >= 14) points += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
    if (/\d/.test(password)) points += 1;
    if (/[^a-zA-Z0-9\s]/.test(password)) points += 1;

    if (password.length < 10 || points <= 1) return { score: 1, label: "อ่อน (แนะนำให้ยาวอย่างน้อย 10 ตัว)", levelClass: "weak" };
    if (points === 2) return { score: 2, label: "พอใช้", levelClass: "fair" };
    if (points === 3 || points === 4) return { score: 3, label: "ดี", levelClass: "good" };
    return { score: 4, label: "แข็งแรงมาก", levelClass: "strong" };
}

function resizeAvatarImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
        reader.onload = (event) => {
            const img = new Image();
            img.onerror = () => reject(new Error("ไม่สามารถโหลดรูปภาพได้"));
            img.onload = () => {
                const size = Math.min(img.width, img.height);
                const sx = (img.width - size) / 2;
                const sy = (img.height - size) / 2;

                for (const [dim, quality] of [[96, 0.84], [64, 0.78], [40, 0.75]]) {
                    const canvas = document.createElement("canvas");
                    canvas.width = dim;
                    canvas.height = dim;
                    const ctx = canvas.getContext("2d");
                    if (!ctx) {
                        reject(new Error("เบราว์เซอร์ไม่รองรับ Canvas 2D"));
                        return;
                    }
                    ctx.drawImage(img, sx, sy, size, size, 0, 0, dim, dim);
                    const dataUrl = canvas.toDataURL("image/webp", quality);
                    if (dataUrl.length <= 15000) {
                        resolve(dataUrl);
                        return;
                    }
                }
                reject(new Error("ไฟล์รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปอื่น"));
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

export default function ProfileView({
    user,
    onUserUpdated,
    onBack,
    startPage = "dashboard",
    onChangeStartPage,
    fontSizeScale = "normal",
    onChangeFontSize,
    theme = "light",
    onChangeTheme,
}) {
    const [subView, setSubView] = useState("profile"); // 'profile' | 'password'

    // Profile state
    const [displayName, setDisplayName] = useState(user?.displayName || "");
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileMessage, setProfileMessage] = useState({ text: "", isError: false });
    const fileInputRef = useRef(null);

    // Password state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState({ text: "", isError: false });

    // Validate display name & password strength
    const cleanName = displayName.trim();
    const isNameValid = cleanName.length >= 1 && cleanName.length <= 100 && displayNamePattern.test(cleanName);
    const hasInvalidNameInput = displayName.length > 0 && !isNameValid;
    const passwordStrength = getPasswordStrength(newPassword);
    const passwordsMatchState = confirmPassword.length === 0
        ? null
        : newPassword === confirmPassword ? "match" : "mismatch";

    async function handleProfileSubmit(e) {
        e.preventDefault();
        setProfileMessage({ text: "", isError: false });

        if (!cleanName) {
            setProfileMessage({ text: "กรุณาระบุชื่อที่แสดง", isError: true });
            return;
        }
        if (cleanName.length > 100) {
            setProfileMessage({ text: "ชื่อที่แสดงต้องมีความยาวไม่เกิน 100 ตัวอักษร", isError: true });
            return;
        }
        if (!displayNamePattern.test(cleanName)) {
            setProfileMessage({ text: "ชื่อที่แสดงใช้ได้เฉพาะตัวอักษรไทย อังกฤษ และตัวเลขเท่านั้น", isError: true });
            return;
        }

        setProfileSaving(true);
        try {
            const updated = await updateProfile(cleanName);
            onUserUpdated(updated);
            setProfileMessage({ text: "บันทึกข้อมูลเรียบร้อยแล้ว", isError: false });
        } catch (error) {
            setProfileMessage({ text: error.message || "บันทึกข้อมูลไม่สำเร็จ", isError: true });
        } finally {
            setProfileSaving(false);
        }
    }

    async function handleAvatarSelect(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = "";

        setProfileMessage({ text: "กำลังย่อและอัปเดตรูปโปรไฟล์...", isError: false });
        try {
            const base64Avatar = await resizeAvatarImage(file);
            const updated = await updateUserAvatar(base64Avatar);
            onUserUpdated(updated);
            setProfileMessage({ text: "อัปเดตรูปโปรไฟล์เรียบร้อยแล้ว", isError: false });
        } catch (error) {
            setProfileMessage({ text: error.message || "เปลี่ยนรูปโปรไฟล์ไม่สำเร็จ", isError: true });
        }
    }

    async function handleRemoveAvatar() {
        setProfileMessage({ text: "กำลังลบรูปโปรไฟล์...", isError: false });
        try {
            const updated = await updateUserAvatar(null);
            onUserUpdated(updated);
            setProfileMessage({ text: "ลบรูปโปรไฟล์เรียบร้อยแล้ว", isError: false });
        } catch (error) {
            setProfileMessage({ text: error.message || "ลบรูปโปรไฟล์ไม่สำเร็จ", isError: true });
        }
    }

    async function handlePasswordSubmit(e) {
        e.preventDefault();
        setPasswordMessage({ text: "", isError: false });

        if (!currentPassword) {
            setPasswordMessage({ text: "กรุณาระบุรหัสผ่านปัจจุบัน", isError: true });
            return;
        }
        if (newPassword.length < 10 || newPassword.length > 200) {
            setPasswordMessage({ text: "รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 10 ตัวอักษร", isError: true });
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordMessage({ text: "รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน", isError: true });
            return;
        }
        if (currentPassword === newPassword) {
            setPasswordMessage({ text: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม", isError: true });
            return;
        }

        setPasswordSaving(true);
        try {
            await changePassword(currentPassword, newPassword);
            setPasswordMessage({ text: "เปลี่ยนรหัสผ่านสำเร็จเรียบร้อยแล้ว", isError: false });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            // Return to profile view after 1.2s
            setTimeout(() => {
                setSubView("profile");
                setProfileMessage({ text: "เปลี่ยนรหัสผ่านสำเร็จเรียบร้อยแล้ว", isError: false });
            }, 1200);
        } catch (error) {
            setPasswordMessage({ text: error.message || "เปลี่ยนรหัสผ่านไม่สำเร็จ", isError: true });
        } finally {
            setPasswordSaving(false);
        }
    }

    return (
        <section className="profile-container" aria-label="ข้อมูลส่วนตัว">
            <div className="profile-card">
                {/* Header */}
                <div className="profile-header">
                    <button
                        type="button"
                        className="profile-back-btn"
                        onClick={subView === "password" ? () => setSubView("profile") : onBack}
                        title={subView === "password" ? "กลับไปหน้าข้อมูลส่วนตัว" : "กลับไปหน้ารายการงาน"}
                    >
                        <ArrowLeft size={16} />
                        <span>{subView === "password" ? "ย้อนกลับ" : "กลับสู่รายการงาน"}</span>
                    </button>
                    <h2 className="profile-title">
                        {subView === "password" ? "เปลี่ยนรหัสผ่าน" : "ข้อมูลส่วนตัว"}
                    </h2>
                </div>

                {subView === "profile" ? (
                    /* Profile Sub-view */
                    <form className="profile-form" onSubmit={handleProfileSubmit}>
                        {profileMessage.text && (
                            <div className={`profile-alert ${profileMessage.isError ? "error" : "success"}`} role="status">
                                {profileMessage.isError ? <AlertCircle size={15} /> : <Check size={15} />}
                                <span>{profileMessage.text}</span>
                            </div>
                        )}

                        {/* Avatar Section */}
                        <div className="profile-avatar-section">
                            <div
                                className="profile-avatar-preview"
                                onClick={() => fileInputRef.current?.click()}
                                title="คลิกเพื่อเลือกรูปใหม่ (ระบบย่อเป็น 30x30 อัตโนมัติ)"
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
                            >
                                {user?.avatarUrl ? (
                                    <img src={user.avatarUrl} alt="Avatar" className="profile-avatar-img" />
                                ) : (
                                    <User size={20} />
                                )}
                                <div className="profile-avatar-overlay">
                                    <Camera size={14} />
                                </div>
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/*"
                                style={{ display: "none" }}
                                onChange={handleAvatarSelect}
                            />
                            <div className="profile-avatar-info">
                                <span className="profile-avatar-label">รูปโปรไฟล์ (ปรับขนาดอัตโนมัติคมชัด)</span>
                                <div className="profile-avatar-btns">
                                    <button
                                        type="button"
                                        className="profile-avatar-change-btn"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <Camera size={13} />
                                        <span>เปลี่ยนรูปโปรไฟล์</span>
                                    </button>
                                    {user?.avatarUrl && (
                                        <button
                                            type="button"
                                            className="profile-avatar-remove-btn"
                                            onClick={handleRemoveAvatar}
                                            title="ลบรูปโปรไฟล์กลับเป็นค่าเริ่มต้น"
                                        >
                                            <Trash2 size={13} />
                                            <span>ลบรูป</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Email (Read-only) */}
                        <div className="profile-field">
                            <label className="profile-label" htmlFor="profile-email">
                                อีเมล (ใช้เข้าสู่ระบบ)
                            </label>
                            <input
                                id="profile-email"
                                type="text"
                                className="profile-input readonly"
                                value={user?.email || ""}
                                readOnly
                                disabled
                            />
                        </div>

                        {/* Display Name */}
                        <div className="profile-field">
                            <div className="profile-label-row">
                                <label className="profile-label" htmlFor="profile-display-name">
                                    ชื่อที่แสดง (Display Name) <span className="required">*</span>
                                </label>
                                <span className={`profile-counter ${displayName.length > 100 ? "exceeded" : ""}`}>
                                    {displayName.length}/100
                                </span>
                            </div>
                            <input
                                id="profile-display-name"
                                type="text"
                                className={`profile-input${hasInvalidNameInput ? " is-invalid" : ""}`}
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                maxLength={100}
                                placeholder="ระบุตัวอักษรและตัวเลข 1–100 ตัวอักษร"
                                required
                            />
                            {hasInvalidNameInput ? (
                                <p className="profile-realtime-error" role="alert">
                                    พบอักขระที่ไม่อนุญาต หรือชื่อว่างเปล่า (ใช้ได้เฉพาะ ก-ฮ, A-Z, 0-9 และเว้นวรรค)
                                </p>
                            ) : (
                                <p className="profile-hint">
                                    * อนุญาตเฉพาะตัวอักษรภาษาไทย, ภาษาอังกฤษ และตัวเลข (1–100 ตัวอักษร)
                                </p>
                            )}
                        </div>

                        {/* Start Page Preference */}
                        {onChangeStartPage && (
                            <div className="profile-field">
                                <label className="profile-label">หน้าเริ่มต้นเมื่อเข้าใช้งาน</label>
                                <div className="start-page-toggle" role="group" aria-label="เลือกหน้าเริ่มต้น">
                                    <button
                                        type="button"
                                        className={`start-page-btn${startPage === "dashboard" ? " is-active" : ""}`}
                                        onClick={() => onChangeStartPage("dashboard")}
                                    >
                                        <BarChart3 size={15} />
                                        <span>ภาพรวม (Dashboard)</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`start-page-btn${startPage === "tasks" ? " is-active" : ""}`}
                                        onClick={() => onChangeStartPage("tasks")}
                                    >
                                        <ListTodo size={15} />
                                        <span>รายการงานทั้งหมด</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Default Font Size Preference */}
                        {onChangeFontSize && (
                            <div className="profile-field">
                                <label className="profile-label">ขนาดข้อความเริ่มต้น (Default Font Size)</label>
                                <div className="font-size-toggle" role="group" aria-label="เลือกขนาดข้อความเริ่มต้น">
                                    {[
                                        { value: "normal", label: "ปกติ (100%)" },
                                        { value: "medium", label: "กลาง (115%)" },
                                        { value: "large", label: "ใหญ่ (130%)" },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`start-page-btn${fontSizeScale === opt.value ? " is-active" : ""}`}
                                            onClick={() => onChangeFontSize(opt.value)}
                                        >
                                            <span>{opt.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Default Theme Preference */}
                        {onChangeTheme && (
                            <div className="profile-field">
                                <label className="profile-label">ธีมเริ่มต้น (Default Theme)</label>
                                <div className="start-page-toggle" role="group" aria-label="เลือกธีมเริ่มต้น">
                                    <button
                                        type="button"
                                        className={`start-page-btn${theme === "light" ? " is-active" : ""}`}
                                        onClick={() => onChangeTheme("light")}
                                    >
                                        <Sun size={15} />
                                        <span>โหมดสว่าง (Light)</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`start-page-btn${theme === "dark" ? " is-active" : ""}`}
                                        onClick={() => onChangeTheme("dark")}
                                    >
                                        <Moon size={15} />
                                        <span>โหมดมืด (Dark)</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Password Change Navigation Button */}
                        <div className="profile-password-nav">
                            <button
                                type="button"
                                className="profile-goto-password-btn"
                                onClick={() => {
                                    setPasswordMessage({ text: "", isError: false });
                                    setSubView("password");
                                }}
                            >
                                <Lock size={15} />
                                <span>ต้องการเปลี่ยนรหัสผ่าน? กดที่นี่</span>
                            </button>
                        </div>

                        {/* Action Buttons */}
                        <div className="profile-actions">
                            <button
                                type="button"
                                className="profile-cancel-btn"
                                onClick={onBack}
                                disabled={profileSaving}
                            >
                                ยกเลิก
                            </button>
                            <button
                                type="submit"
                                className="profile-save-btn"
                                disabled={profileSaving || !isNameValid}
                            >
                                {profileSaving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                            </button>
                        </div>
                    </form>
                ) : (
                    /* Change Password Sub-view */
                    <form className="profile-form" onSubmit={handlePasswordSubmit}>
                        {passwordMessage.text && (
                            <div className={`profile-alert ${passwordMessage.isError ? "error" : "success"}`} role="status">
                                {passwordMessage.isError ? <AlertCircle size={15} /> : <Check size={15} />}
                                <span>{passwordMessage.text}</span>
                            </div>
                        )}

                        <div className="profile-field">
                            <label className="profile-label" htmlFor="current-password">
                                รหัสผ่านปัจจุบัน <span className="required">*</span>
                            </label>
                            <div className="password-input-wrap">
                                <input
                                    id="current-password"
                                    type={showCurrentPassword ? "text" : "password"}
                                    className="profile-input has-toggle"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="ระบุรหัสผ่านเดิมของคุณ"
                                    required
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                    title={showCurrentPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                    aria-label={showCurrentPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                >
                                    {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="profile-field">
                            <label className="profile-label" htmlFor="new-password">
                                รหัสผ่านใหม่ <span className="required">*</span>
                            </label>
                            <div className="password-input-wrap">
                                <input
                                    id="new-password"
                                    type={showNewPassword ? "text" : "password"}
                                    className="profile-input has-toggle"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="อย่างน้อย 10 ตัวอักษร"
                                    minLength={10}
                                    maxLength={200}
                                    required
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    title={showNewPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                    aria-label={showNewPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                >
                                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {passwordStrength && (
                                <div className="password-strength-wrap" aria-live="polite">
                                    <div className="password-strength-bars">
                                        {[1, 2, 3, 4].map((lvl) => (
                                            <span
                                                key={lvl}
                                                className={`strength-bar${passwordStrength.score >= lvl ? ` active ${passwordStrength.levelClass}` : ""}`}
                                            />
                                        ))}
                                    </div>
                                    <span className={`strength-label ${passwordStrength.levelClass}`}>
                                        ความปลอดภัย: {passwordStrength.label}
                                    </span>
                                </div>
                            )}
                            <p className="profile-hint">
                                * ความยาวอย่างน้อย 10 ตัวอักษร และไม่ซ้ำกับรหัสผ่านเดิม
                            </p>
                        </div>

                        <div className="profile-field">
                            <label className="profile-label" htmlFor="confirm-password">
                                ยืนยันรหัสผ่านใหม่ <span className="required">*</span>
                            </label>
                            <div className="password-input-wrap">
                                <input
                                    id="confirm-password"
                                    type={showConfirmPassword ? "text" : "password"}
                                    className={`profile-input has-toggle${passwordsMatchState === "mismatch" ? " is-invalid" : ""}`}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                                    minLength={10}
                                    maxLength={200}
                                    required
                                    autoComplete="new-password"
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
                            {passwordsMatchState === "match" && (
                                <p className="profile-realtime-ok" role="status">✓ รหัสผ่านใหม่ตรงกัน</p>
                            )}
                            {passwordsMatchState === "mismatch" && (
                                <p className="profile-realtime-error" role="alert">✗ รหัสผ่านใหม่และการยืนยันรหัสผ่านยังไม่ตรงกัน</p>
                            )}
                        </div>

                        {/* Action Buttons for Password */}
                        <div className="profile-actions">
                            <button
                                type="button"
                                className="profile-cancel-btn"
                                onClick={() => setSubView("profile")}
                                disabled={passwordSaving}
                            >
                                ยกเลิก
                            </button>
                            <button
                                type="submit"
                                className="profile-save-btn"
                                disabled={passwordSaving || !currentPassword || newPassword.length < 10 || newPassword !== confirmPassword}
                            >
                                {passwordSaving ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}
