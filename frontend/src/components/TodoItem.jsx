import { useState } from "react";
import { Check, Calendar, AlertCircle, Pencil, Trash2, Save, X, Flag } from "lucide-react";

const dateFormatter = new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

function getToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function TodoItem({ todo, onToggle, onDelete, onEdit, priorityLabels, isPending = false }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editFields, setEditFields] = useState(() => ({
        title: todo.title,
        description: todo.description,
        priority: todo.priority,
        dueDate: todo.dueDate ?? "",
    }));
    const dueDateLabel = todo.dueDate
        ? dateFormatter.format(new Date(`${todo.dueDate}T00:00:00`))
        : "";
    const today = getToday();
    const isOverdue = Boolean(todo.dueDate && todo.dueDate < today && !todo.completed);
    const isDueToday = Boolean(todo.dueDate && todo.dueDate === today && !todo.completed);

    async function handleSave(event) {
        event.preventDefault();
        const result = await onEdit(todo.id, editFields);
        if (result?.ok) setIsEditing(false);
    }

    function cancelEdit() {
        setEditFields({ title: todo.title, description: todo.description, priority: todo.priority, dueDate: todo.dueDate ?? "" });
        setIsEditing(false);
    }

    function startEdit() {
        setEditFields({ title: todo.title, description: todo.description, priority: todo.priority, dueDate: todo.dueDate ?? "" });
        setIsEditing(true);
    }

    return (
        <li className={`task${todo.completed ? " completed" : ""}`}>
            <button
                className="check"
                type="button"
                aria-label={todo.completed ? "ทำเครื่องหมายว่ายังไม่เสร็จ" : "ทำเครื่องหมายว่าเสร็จแล้ว"}
                aria-pressed={todo.completed}
                onClick={() => onToggle(todo.id)}
                disabled={isPending}
            >
                {todo.completed && <Check size={14} strokeWidth={3} />}
            </button>
            <div className="task-info">
                {isEditing ? (
                    <form className="edit-form" onSubmit={handleSave}>
                        <input
                            className="edit-input"
                            value={editFields.title}
                            maxLength={300}
                            aria-label="แก้ไขชื่องาน"
                            disabled={isPending}
                            onChange={(event) => setEditFields((fields) => ({ ...fields, title: event.target.value }))}
                            onKeyDown={(event) => {
                                if (event.key === "Escape") cancelEdit();
                            }}
                            autoFocus
                        />
                        <textarea
                            className="edit-input edit-description"
                            value={editFields.description}
                            maxLength={2000}
                            aria-label="แก้ไขรายละเอียดงาน"
                            placeholder="รายละเอียด (Shift+Enter เพื่อขึ้นบรรทัดใหม่)"
                            disabled={isPending}
                            onChange={(event) => setEditFields((fields) => ({ ...fields, description: event.target.value }))}
                        />
                        <div className="edit-controls-row">
                            <select
                                className="edit-input edit-select"
                                value={editFields.priority}
                                aria-label="แก้ไขความสำคัญ"
                                disabled={isPending}
                                onChange={(event) => setEditFields((fields) => ({ ...fields, priority: event.target.value }))}
                            >
                                <option value="low">ความสำคัญต่ำ</option>
                                <option value="medium">ความสำคัญกลาง</option>
                                <option value="high">ความสำคัญสูง</option>
                                <option value="urgent">เร่งด่วน</option>
                            </select>
                            <input
                                className="edit-input edit-date"
                                type="date"
                                value={editFields.dueDate}
                                aria-label="แก้ไขวันกำหนดส่ง"
                                disabled={isPending}
                                onChange={(event) => setEditFields((fields) => ({ ...fields, dueDate: event.target.value }))}
                            />
                            <button className="edit-action save-btn" type="submit" disabled={isPending}>
                                <Save size={14} />
                                {isPending ? "กำลังบันทึก..." : "บันทึก"}
                            </button>
                            <button className="edit-action cancel-btn" type="button" onClick={cancelEdit} disabled={isPending}>
                                <X size={14} />
                                ยกเลิก
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <div className="task-title" onDoubleClick={startEdit} title="ดับเบิลคลิกเพื่อแก้ไข">
                            {todo.title}
                        </div>
                        {todo.description && <p className="task-description">{todo.description}</p>}
                        <div className="task-meta-row">
                            <span className="priority-badge" data-priority={todo.priority}>
                                <Flag size={11} />
                                {priorityLabels[todo.priority]}
                            </span>
                            {dueDateLabel && (
                                <span className={`due-date-badge${isOverdue ? " is-overdue" : isDueToday ? " is-today" : ""}`}>
                                    {isOverdue ? <AlertCircle size={12} /> : <Calendar size={12} />}
                                    <span>{isOverdue ? "เลยกำหนด " : isDueToday ? "ครบกำหนดวันนี้ " : "กำหนด "}{dueDateLabel}</span>
                                </span>
                            )}
                        </div>
                    </>
                )}
            </div>
            {!isEditing && (
                <div className="task-actions">
                    <span className={`status-pill ${todo.completed ? "status-done" : "status-active"}`}>
                        {todo.completed ? "เสร็จแล้ว" : "รอดำเนินการ"}
                    </span>
                    <button
                        className="icon-action-btn edit"
                        type="button"
                        aria-label={`แก้ไขงาน ${todo.title}`}
                        onClick={startEdit}
                        disabled={isPending}
                        title="แก้ไขงาน"
                    >
                        <Pencil size={15} />
                    </button>
                    <button
                        className="icon-action-btn delete"
                        type="button"
                        aria-label={`ลบงาน ${todo.title}`}
                        onClick={() => onDelete(todo.id)}
                        disabled={isPending}
                        title="ลบงาน"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            )}
        </li>
    );
}
