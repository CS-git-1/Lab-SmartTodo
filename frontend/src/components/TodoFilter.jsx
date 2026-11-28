import { ListTodo, Clock, CheckCircle2, Trash2, Filter, ArrowUpDown, Download, Calendar, AlertCircle, Folder } from "lucide-react";
import IconSelect from "./IconSelect.jsx";
import { PRIORITY_OPTIONS, SORT_OPTIONS } from "../constants/taskOptions.js";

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
                <IconSelect
                    icon={Filter}
                    value={currentPriority}
                    onChange={(event) => onPriorityChange(event.target.value)}
                    ariaLabel="กรองตามระดับความสำคัญ"
                    className={currentPriority !== "all" ? "is-filtered" : ""}
                >
                    <option value="all">ทุกระดับความสำคัญ</option>
                    {PRIORITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </IconSelect>
                {onProjectChange && (
                    <IconSelect
                        icon={Folder}
                        value={currentProject}
                        onChange={(event) => onProjectChange(event.target.value)}
                        ariaLabel="กรองตามหมวดหมู่"
                        className={currentProject !== "all" ? "is-filtered" : ""}
                    >
                        <option value="all">ทุกหมวดหมู่</option>
                        <option value="none">ไม่มีหมวดหมู่</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </IconSelect>
                )}
                <IconSelect
                    icon={ArrowUpDown}
                    value={currentSort}
                    onChange={(event) => onSortChange(event.target.value)}
                    ariaLabel="เรียงลำดับรายการงาน"
                    className={currentSort !== "manual" ? "is-filtered" : ""}
                >
                    {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </IconSelect>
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
