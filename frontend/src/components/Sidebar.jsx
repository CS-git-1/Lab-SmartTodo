import {
    ListTodo,
    Calendar,
    AlertCircle,
    Clock,
    CheckCircle2,
    Flag,
    Download,
    User,
    Settings,
    LogOut,
    Plus,
    PanelLeftClose,
    X,
    CheckSquare,
    BarChart3,
    Folder,
    FolderPlus,
    Trash2,
    GripVertical,
    Pencil,
    Check,
    ChevronUp,
    ChevronDown,
} from "lucide-react";
import { useState } from "react";

const priorityItems = [
    { value: "urgent", label: "เร่งด่วน", dotClass: "urgent" },
    { value: "high", label: "สำคัญมาก", dotClass: "high" },
    { value: "medium", label: "ปานกลาง", dotClass: "medium" },
    { value: "low", label: "น้อย", dotClass: "low" },
];

export default function Sidebar({
    isOpen,
    mobileOpen,
    onCloseDesktop,
    onCloseMobile,
    user,
    currentView,
    onSelectView,
    statusFilter,
    dueFilter,
    priorityFilter,
    projectFilter = "all",
    projects = [],
    projectCounts = {},
    counts,
    dueCounts,
    onSelectSmartView,
    onTogglePriority,
    onSelectProject,
    onCreateProject,
    onRenameProject,
    onDeleteProject,
    onReorderProjects,
    onQuickAdd,
    onOpenExport,
    onSignOut,
}) {
    const isTasksView = currentView === "tasks";
    const [showNewProject, setShowNewProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState("");
    const [creatingProject, setCreatingProject] = useState(false);
    const [editingProjId, setEditingProjId] = useState(null);
    const [editingProjName, setEditingProjName] = useState("");
    const [renamingProj, setRenamingProj] = useState(false);
    const [draggedProjIndex, setDraggedProjIndex] = useState(null);
    const [dragOverProjIndex, setDragOverProjIndex] = useState(null);

    function startRenameProject(proj) {
        setEditingProjId(proj.id);
        setEditingProjName(proj.name);
    }

    function cancelRenameProject() {
        setEditingProjId(null);
        setEditingProjName("");
    }

    async function handleRenameSubmit(e, proj) {
        e.preventDefault();
        const trimmed = editingProjName.trim();
        if (!trimmed || renamingProj) return;
        if (trimmed === proj.name) {
            cancelRenameProject();
            return;
        }
        setRenamingProj(true);
        try {
            const ok = await onRenameProject?.(proj.id, trimmed);
            if (ok) cancelRenameProject();
        } finally {
            setRenamingProj(false);
        }
    }

    function handleProjDragStart(e, index) {
        setDraggedProjIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
    }

    function handleProjDragOver(e, index) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverProjIndex !== index) {
            setDragOverProjIndex(index);
        }
    }

    function handleProjDragEnd() {
        setDraggedProjIndex(null);
        setDragOverProjIndex(null);
    }

    function handleProjDrop(e, targetIndex) {
        e.preventDefault();
        if (draggedProjIndex === null || draggedProjIndex === targetIndex) {
            handleProjDragEnd();
            return;
        }
        const updated = [...projects];
        const [moved] = updated.splice(draggedProjIndex, 1);
        updated.splice(targetIndex, 0, moved);
        onReorderProjects?.(updated);
        handleProjDragEnd();
    }

    function handleMoveProject(index, delta) {
        const targetIndex = index + delta;
        if (targetIndex < 0 || targetIndex >= projects.length) return;
        const updated = [...projects];
        const [moved] = updated.splice(index, 1);
        updated.splice(targetIndex, 0, moved);
        onReorderProjects?.(updated);
    }

    function handleNavClick(callback) {
        callback();
        onCloseMobile();
    }

    async function handleProjectSubmit(e) {
        e.preventDefault();
        const trimmed = newProjectName.trim();
        if (!trimmed || creatingProject) return;
        setCreatingProject(true);
        try {
            const ok = await onCreateProject(trimmed);
            if (ok) {
                setNewProjectName("");
                setShowNewProject(false);
            }
        } finally {
            setCreatingProject(false);
        }
    }

    return (
        <>
            {mobileOpen && (
                <div
                    className="sidebar-backdrop"
                    onClick={onCloseMobile}
                    aria-hidden="true"
                />
            )}
            <aside
                className={`app-sidebar${isOpen ? "" : " is-hidden-desktop"}${mobileOpen ? " is-open-mobile" : ""}`}
                aria-label="เมนูหลัก"
            >
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <div className="sidebar-logo" aria-hidden="true">
                            <CheckSquare size={18} />
                        </div>
                        <span className="sidebar-brand-name">Smart Todo</span>
                    </div>
                    <button
                        type="button"
                        className="sidebar-hide-btn desktop-only"
                        onClick={onCloseDesktop}
                        title="ซ่อนเมนูด้านซ้าย"
                        aria-label="ซ่อนเมนูด้านซ้าย"
                    >
                        <PanelLeftClose size={17} />
                    </button>
                    <button
                        type="button"
                        className="sidebar-hide-btn mobile-only"
                        onClick={onCloseMobile}
                        title="ปิดเมนู"
                        aria-label="ปิดเมนู"
                    >
                        <X size={18} />
                    </button>
                </div>

                <button
                    type="button"
                    className="sidebar-quick-add"
                    onClick={() => handleNavClick(onQuickAdd)}
                >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>เพิ่มงานใหม่</span>
                    <kbd className="sidebar-kbd">N</kbd>
                </button>

                <div className="sidebar-scroll">
                    <div className="sidebar-section">
                        <p className="sidebar-section-title">มุมมองหลัก</p>
                        <nav className="sidebar-nav" aria-label="กรองตามสถานะและวันครบกำหนด">
                            <button
                                type="button"
                                className={`sidebar-nav-item${currentView === "dashboard" ? " is-active" : ""}`}
                                onClick={() => handleNavClick(() => onSelectView("dashboard"))}
                            >
                                <BarChart3 size={16} />
                                <span className="sidebar-nav-label">ภาพรวม (Dashboard)</span>
                            </button>
                            <button
                                type="button"
                                className={`sidebar-nav-item${isTasksView && statusFilter === "all" && dueFilter === "all" && projectFilter === "all" ? " is-active" : ""}`}
                                onClick={() => handleNavClick(() => onSelectSmartView({ status: "all", due: "all", project: "all" }))}
                            >
                                <ListTodo size={16} />
                                <span className="sidebar-nav-label">งานทั้งหมด</span>
                                <span className="sidebar-badge">{counts.all}</span>
                            </button>
                            <button
                                type="button"
                                className={`sidebar-nav-item${isTasksView && dueFilter === "today" ? " is-active-today" : ""}`}
                                onClick={() => handleNavClick(() => onSelectSmartView({ status: "all", due: "today" }))}
                            >
                                <Calendar size={16} />
                                <span className="sidebar-nav-label">วันนี้</span>
                                {dueCounts.today > 0 && <span className="sidebar-badge today">{dueCounts.today}</span>}
                            </button>
                            <button
                                type="button"
                                className={`sidebar-nav-item${isTasksView && dueFilter === "overdue" ? " is-active-overdue" : ""}`}
                                onClick={() => handleNavClick(() => onSelectSmartView({ status: "all", due: "overdue" }))}
                            >
                                <AlertCircle size={16} />
                                <span className="sidebar-nav-label">เลยกำหนด</span>
                                {dueCounts.overdue > 0 && <span className="sidebar-badge overdue">{dueCounts.overdue}</span>}
                            </button>
                            <button
                                type="button"
                                className={`sidebar-nav-item${isTasksView && statusFilter === "active" && dueFilter === "all" ? " is-active" : ""}`}
                                onClick={() => handleNavClick(() => onSelectSmartView({ status: "active", due: "all" }))}
                            >
                                <Clock size={16} />
                                <span className="sidebar-nav-label">ยังไม่เสร็จ</span>
                                <span className="sidebar-badge">{counts.active}</span>
                            </button>
                            <button
                                type="button"
                                className={`sidebar-nav-item${isTasksView && statusFilter === "completed" && dueFilter === "all" ? " is-active" : ""}`}
                                onClick={() => handleNavClick(() => onSelectSmartView({ status: "completed", due: "all" }))}
                            >
                                <CheckCircle2 size={16} />
                                <span className="sidebar-nav-label">เสร็จแล้ว</span>
                                <span className="sidebar-badge">{counts.completed}</span>
                            </button>
                        </nav>
                    </div>

                    <div className="sidebar-section">
                        <p className="sidebar-section-title">ระดับความสำคัญ</p>
                        <nav className="sidebar-nav" aria-label="กรองตามระดับความสำคัญ">
                            {priorityItems.map((item) => {
                                const isActive = isTasksView && priorityFilter === item.value;
                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        className={`sidebar-nav-item${isActive ? " is-active" : ""}`}
                                        onClick={() => handleNavClick(() => onTogglePriority(item.value))}
                                    >
                                        <span className={`priority-dot ${item.dotClass}`} aria-hidden="true" />
                                        <Flag size={14} className="sidebar-priority-icon" />
                                        <span className="sidebar-nav-label">{item.label}</span>
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="sidebar-section">
                        <div className="sidebar-section-head">
                            <p className="sidebar-section-title">หมวดหมู่ / โปรเจกต์</p>
                            <button
                                type="button"
                                className="sidebar-add-proj-btn"
                                onClick={() => setShowNewProject((prev) => !prev)}
                                title="สร้างหมวดหมู่ใหม่"
                                aria-label="สร้างหมวดหมู่ใหม่"
                            >
                                <FolderPlus size={14} />
                            </button>
                        </div>
                        {showNewProject && (
                            <form className="sidebar-project-form" onSubmit={handleProjectSubmit}>
                                <input
                                    type="text"
                                    className="sidebar-project-input"
                                    placeholder="ชื่อหมวดหมู่..."
                                    maxLength={150}
                                    value={newProjectName}
                                    onChange={(e) => setNewProjectName(e.target.value)}
                                    disabled={creatingProject}
                                    autoFocus
                                />
                                <button type="submit" className="sidebar-project-save" disabled={creatingProject || !newProjectName.trim()}>
                                    เพิ่ม
                                </button>
                            </form>
                        )}
                        <nav className="sidebar-nav" aria-label="กรองตามหมวดหมู่">
                            {projects.map((proj, index) => {
                                const isActive = isTasksView && projectFilter === proj.id;
                                const isEditingProj = editingProjId === proj.id;
                                const isDragging = draggedProjIndex === index;
                                const isDragOver = dragOverProjIndex === index && draggedProjIndex !== index;

                                if (isEditingProj) {
                                    return (
                                        <form
                                            key={proj.id}
                                            className="sidebar-project-edit-form"
                                            onSubmit={(e) => handleRenameSubmit(e, proj)}
                                        >
                                            <input
                                                type="text"
                                                className="sidebar-project-input"
                                                value={editingProjName}
                                                maxLength={150}
                                                onChange={(e) => setEditingProjName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Escape") cancelRenameProject();
                                                }}
                                                aria-label="แก้ไขชื่อหมวดหมู่"
                                                disabled={renamingProj}
                                                autoFocus
                                            />
                                            <button
                                                type="submit"
                                                className="sidebar-proj-edit-action save"
                                                disabled={renamingProj || !editingProjName.trim()}
                                                title="บันทึก (Enter)"
                                                aria-label="บันทึกชื่อหมวดหมู่"
                                            >
                                                <Check size={13} />
                                            </button>
                                            <button
                                                type="button"
                                                className="sidebar-proj-edit-action cancel"
                                                onClick={cancelRenameProject}
                                                disabled={renamingProj}
                                                title="ยกเลิก (Esc)"
                                                aria-label="ยกเลิกการแก้ไข"
                                            >
                                                <X size={13} />
                                            </button>
                                        </form>
                                    );
                                }

                                return (
                                    <div
                                        key={proj.id}
                                        className={`sidebar-project-row${isActive ? " is-active" : ""}${isDragging ? " is-dragging" : ""}${isDragOver ? " is-drag-over" : ""}`}
                                        draggable={projects.length > 1}
                                        onDragStart={(e) => handleProjDragStart(e, index)}
                                        onDragOver={(e) => handleProjDragOver(e, index)}
                                        onDragEnd={handleProjDragEnd}
                                        onDrop={(e) => handleProjDrop(e, index)}
                                    >
                                        {projects.length > 1 && (
                                            <span className="sidebar-proj-grip" title="ลากเพื่อจัดลำดับหมวดหมู่" aria-hidden="true">
                                                <GripVertical size={12} />
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            className={`sidebar-nav-item${isActive ? " is-active" : ""}`}
                                            onClick={() => handleNavClick(() => onSelectProject(isActive ? "all" : proj.id))}
                                            onDoubleClick={(e) => {
                                                e.stopPropagation();
                                                startRenameProject(proj);
                                            }}
                                            title="คลิกเพื่อกรอง หรือดับเบิลคลิกเพื่อแก้ไขชื่อ"
                                        >
                                            <Folder size={15} />
                                            <span className="sidebar-nav-label">{proj.name}</span>
                                            <span className="sidebar-badge">{projectCounts[proj.id] || 0}</span>
                                        </button>
                                        <div className="sidebar-proj-actions">
                                            {projects.length > 1 && (
                                                <div className="sidebar-proj-reorder-btns" role="group" aria-label={`จัดลำดับหมวดหมู่ ${proj.name}`}>
                                                    <button
                                                        type="button"
                                                        className="sidebar-proj-move-btn"
                                                        onClick={() => handleMoveProject(index, -1)}
                                                        disabled={index === 0}
                                                        title={`เลื่อนหมวดหมู่ "${proj.name}" ขึ้น`}
                                                        aria-label={`เลื่อนหมวดหมู่ ${proj.name} ขึ้น`}
                                                    >
                                                        <ChevronUp size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="sidebar-proj-move-btn"
                                                        onClick={() => handleMoveProject(index, 1)}
                                                        disabled={index === projects.length - 1}
                                                        title={`เลื่อนหมวดหมู่ "${proj.name}" ลง`}
                                                        aria-label={`เลื่อนหมวดหมู่ ${proj.name} ลง`}
                                                    >
                                                        <ChevronDown size={13} />
                                                    </button>
                                                </div>
                                            )}
                                            {onRenameProject && (
                                                <button
                                                    type="button"
                                                    className="sidebar-proj-edit-btn"
                                                    onClick={() => startRenameProject(proj)}
                                                    title={`แก้ไขชื่อ "${proj.name}"`}
                                                    aria-label={`แก้ไขชื่อหมวดหมู่ ${proj.name}`}
                                                >
                                                    <Pencil size={12} />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="sidebar-proj-del-btn"
                                                onClick={() => onDeleteProject(proj)}
                                                title={`ลบหมวดหมู่ "${proj.name}"`}
                                                aria-label={`ลบหมวดหมู่ ${proj.name}`}
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                            {projects.length === 0 && !showNewProject && (
                                <p className="sidebar-empty-hint">กดไอคอน + ด้านบนเพื่อสร้างหมวดหมู่</p>
                            )}
                        </nav>
                    </div>

                    <div className="sidebar-section">
                        <p className="sidebar-section-title">เครื่องมือ</p>
                        <nav className="sidebar-nav" aria-label="เครื่องมือจัดการข้อมูล">
                            <button
                                type="button"
                                className="sidebar-nav-item"
                                onClick={() => handleNavClick(onOpenExport)}
                            >
                                <Download size={16} />
                                <span className="sidebar-nav-label">ส่งออก & นำเข้าข้อมูล</span>
                            </button>
                        </nav>
                    </div>
                </div>

                <div className="sidebar-footer">
                    <button
                        type="button"
                        className={`sidebar-user-btn${currentView === "profile" ? " is-active" : ""}`}
                        onClick={() => handleNavClick(() => onSelectView(currentView === "profile" ? "tasks" : "profile"))}
                        title="แก้ไขข้อมูลส่วนตัวและรหัสผ่าน"
                    >
                        <div className="user-avatar">
                            {user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="รูปโปรไฟล์" className="user-avatar-img" />
                            ) : (
                                <User size={15} />
                            )}
                        </div>
                        <div className="sidebar-user-info">
                            <span className="sidebar-user-name">{user?.displayName || "ผู้ใช้งาน"}</span>
                            <span className="sidebar-user-email">{user?.email}</span>
                        </div>
                        <Settings size={15} className="sidebar-user-gear" />
                    </button>
                    <button
                        type="button"
                        className="sidebar-logout-btn"
                        onClick={onSignOut}
                        title="ออกจากระบบ"
                        aria-label="ออกจากระบบ"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </aside>
        </>
    );
}
