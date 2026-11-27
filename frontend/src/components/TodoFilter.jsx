import { ListTodo, Clock, CheckCircle2, Trash2, Filter } from "lucide-react";

const statuses = [
    { value: "all", label: "ทั้งหมด", icon: ListTodo },
    { value: "active", label: "ยังไม่เสร็จ", icon: Clock },
    { value: "completed", label: "เสร็จแล้ว", icon: CheckCircle2 },
];

export default function TodoFilter({
    currentStatus,
    currentPriority,
    counts,
    onStatusChange,
    onPriorityChange,
    onClearCompleted,
    isClearing = false,
}) {
    return (
        <div className="filter-panel">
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
                {counts.completed > 0 && (
                    <button className="clear-completed-button" type="button" onClick={onClearCompleted} disabled={isClearing}>
                        <Trash2 size={13} />
                        <span>{isClearing ? "กำลังลบ..." : "ล้างงานที่เสร็จแล้ว"}</span>
                    </button>
                )}
            </div>
        </div>
    );
}
