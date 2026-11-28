import { ListTodo, Clock, CheckCircle2, Trash2, Filter, ArrowUpDown, Download, Calendar, AlertCircle, Folder } from "lucide-react";

const statuses = [
    { value: "all", label: "ทั้งหมด", icon: ListTodo },
    { value: "active", label: "ยังไม่เสร็จ", icon: Clock },
    { value: "completed", label: "เสร็จแล้ว", icon: CheckCircle2 },
];

export default function TodoFilter({
    currentStatus,
    currentPriority,
    currentSort = "manual",
    currentDueFilter = "all",
    currentProject = "all",
    projects = [],
    counts,
    dueCounts = { today: 0, overdue: 0 },
    onStatusChange,
    onPriorityChange,
    onSortChange,
    onDueFilterChange,
    onProjectChange,
    onExport,
    onClearCompleted,
    isClearing = false,
}) {
    return (
        <div className="filter-panel">
            <div className="filter-pills-bar">
                <div className="todo-filters" role="group" aria-label="กรองตามสถานะ">
                    {statuses.map((status) => {
                        const IconComponent = status.icon;
                        return (
                            <button
                                key={status.value}
                                className={`filter-button${currentStatus === status.value ? " is-selected" : ""}`}
                                type="button"
                                aria-pressed={currentStatus === status.value}
                                onClick={() => onStatusChange(status.value)}
                            >
                                <IconComponent size={14} />
                                <span>{status.label}</span>
                                <span className="filter-count">{counts[status.value]}</span>
                            </button>
                        );
                    })}
                </div>
                {onDueFilterChange && (
                    <div className="due-filters" role="group" aria-label="กรองตามกำหนดส่ง">
                        <button
                            type="button"
                            className={`filter-button due-filter-btn${currentDueFilter === "today" ? " is-selected-today" : ""}`}
                            aria-pressed={currentDueFilter === "today"}
                            onClick={() => onDueFilterChange(currentDueFilter === "today" ? "all" : "today")}
                            title="แสดงเฉพาะงานที่ครบกำหนดวันนี้"
                        >
                            <Calendar size={14} />
                            <span>วันนี้</span>
                            {dueCounts.today > 0 && <span className="filter-count">{dueCounts.today}</span>}
                        </button>
                        <button
                            type="button"
                            className={`filter-button due-filter-btn${currentDueFilter === "overdue" ? " is-selected-overdue" : ""}`}
                            aria-pressed={currentDueFilter === "overdue"}
                            onClick={() => onDueFilterChange(currentDueFilter === "overdue" ? "all" : "overdue")}
                            title="แสดงเฉพาะงานที่เลยกำหนดส่ง"
                        >
                            <AlertCircle size={14} />
                            <span>เลยกำหนด</span>
                            {dueCounts.overdue > 0 && <span className="filter-count overdue-count">{dueCounts.overdue}</span>}
                        </button>
                    </div>
                )}
            </div>
            <div className="priority-filter-row">
                <label className="priority-filter-field">
                    <Filter size={14} className="filter-icon" />
                    <span>ความสำคัญ</span>
                    <select
                        value={currentPriority}
                        onChange={(event) => onPriorityChange(event.target.value)}
                        aria-label="กรองตามระดับความสำคัญ"
                    >
                        <option value="all">ทุกระดับ</option>
                        <option value="urgent">🔥 เร่งด่วน</option>
                        <option value="high">สูง</option>
                        <option value="medium">กลาง</option>
                        <option value="low">ต่ำ</option>
                    </select>
                </label>
                {onProjectChange && (
                    <label className="priority-filter-field">
                        <Folder size={14} className="filter-icon" />
                        <span>หมวดหมู่</span>
                        <select
                            value={currentProject}
                            onChange={(event) => onProjectChange(event.target.value)}
                            aria-label="กรองตามหมวดหมู่"
                        >
                            <option value="all">ทุกหมวดหมู่</option>
                            <option value="none">ไม่มีหมวดหมู่</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="priority-filter-field">
                    <ArrowUpDown size={14} className="filter-icon" />
                    <span>เรียงตาม</span>
                    <select
                        value={currentSort}
                        onChange={(event) => onSortChange(event.target.value)}
                        aria-label="เรียงลำดับรายการงาน"
                    >
                        <option value="manual">ตามลำดับที่จัดไว้</option>
                        <option value="dueDate">วันครบกำหนด (ใกล้สุด)</option>
                        <option value="priority">ระดับความสำคัญ (สูงสุด)</option>
                        <option value="newest">สร้างล่าสุด</option>
                    </select>
                </label>
                <div className="filter-actions-right">
                    {counts.all > 0 && (
                        <button className="export-button" type="button" onClick={onExport} title="ส่งออกรายการงาน">
                            <Download size={13} />
                            <span>ส่งออก</span>
                        </button>
                    )}
                    {counts.completed > 0 && (
                        <button className="clear-completed-button" type="button" onClick={onClearCompleted} disabled={isClearing}>
                            <Trash2 size={13} />
                            <span>{isClearing ? "กำลังลบ..." : "ล้างงานที่เสร็จแล้ว"}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
