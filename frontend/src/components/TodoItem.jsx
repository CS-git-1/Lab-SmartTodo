import { useEffect, useRef, useState } from "react";
import { Check, Calendar, AlertCircle, Pencil, Trash2, Save, X, Flag, GripVertical, Clock, CalendarPlus, CheckSquare, Folder, FolderPlus, ChevronUp, ChevronDown } from "lucide-react";

const subtaskRegex = /^- \[([ xX])\] (.*)$/;

const dateFormatter = new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

function getFormattedDate(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function TodoItem({
    todo,
    index,
    onToggle,
    onDelete,
    onEdit,
    priorityLabels,
    projects = [],
    isPending = false,
    draggable = false,
    isDragging = false,
    isDragOver = false,
    onDragStart,
    onDragOver,
    onDragEnd,
    onDrop,
    showTouchReorder = false,
    canMoveUp = false,
    canMoveDown = false,
    onMoveUp,
    onMoveDown,
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [showDuePopover, setShowDuePopover] = useState(false);
    const [showProjectPopover, setShowProjectPopover] = useState(false);
    const popoverRef = useRef(null);
    const projectPopoverRef = useRef(null);
    const [editFields, setEditFields] = useState(() => ({
        title: todo.title,
        description: todo.description,
        priority: todo.priority,
        dueDate: todo.dueDate ?? "",
        projectId: todo.projectId ?? "",
    }));
    const project = projects.find((p) => p.id === todo.projectId);
    const dueDateLabel = todo.dueDate
        ? dateFormatter.format(new Date(`${todo.dueDate}T00:00:00`))
        : "";
    const today = getFormattedDate(0);
    const tomorrow = getFormattedDate(1);
    const nextWeek = getFormattedDate(7);
    const isOverdue = Boolean(todo.dueDate && todo.dueDate < today && !todo.completed);
    const isDueToday = Boolean(todo.dueDate && todo.dueDate === today && !todo.completed);
    const isDueTomorrow = Boolean(todo.dueDate && todo.dueDate === tomorrow && !todo.completed);

    useEffect(() => {
        if (!showDuePopover && !showProjectPopover) return undefined;
        function handleClickOutside(e) {
            if (showDuePopover && popoverRef.current && !popoverRef.current.contains(e.target)) {
                setShowDuePopover(false);
            }
            if (showProjectPopover && projectPopoverRef.current && !projectPopoverRef.current.contains(e.target)) {
                setShowProjectPopover(false);
            }
        }
        function handleEscape(e) {
            if (e.key === "Escape") {
                setShowDuePopover(false);
                setShowProjectPopover(false);
            }
        }
        document.addEventListener("pointerdown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("pointerdown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [showDuePopover, showProjectPopover]);

    async function handleQuickProject(newProjectId) {
        setShowProjectPopover(false);
        const normalized = newProjectId || null;
        if ((todo.projectId ?? null) === normalized) return;
        await onEdit(todo.id, {
            title: todo.title,
            description: todo.description ?? "",
            priority: todo.priority,
            dueDate: todo.dueDate ?? "",
            projectId: normalized,
        });
    }

    async function handleQuickDueDate(newDate) {
        setShowDuePopover(false);
        if ((todo.dueDate ?? "") === newDate) return;
        await onEdit(todo.id, {
            title: todo.title,
            description: todo.description ?? "",
            priority: todo.priority,
            dueDate: newDate,
            projectId: todo.projectId ?? null,
        });
    }

    const descriptionLines = (todo.description ?? "").split("\n");
    const subtasks = descriptionLines
        .map((line, lineIndex) => {
            const match = line.match(subtaskRegex);
            return match ? { lineIndex, done: match[1].toLowerCase() === "x", text: match[2] } : null;
        })
        .filter(Boolean);
    const completedSubtasks = subtasks.filter((s) => s.done).length;

    async function handleToggleSubtask(lineIndex) {
        if (isPending) return;
        const nextLines = descriptionLines.map((line, idx) => {
            if (idx !== lineIndex) return line;
            const match = line.match(subtaskRegex);
            if (!match) return line;
            const nextMark = match[1].toLowerCase() === "x" ? " " : "x";
            return `- [${nextMark}] ${match[2]}`;
        });
        await onEdit(todo.id, {
            title: todo.title,
            description: nextLines.join("\n"),
            priority: todo.priority,
            dueDate: todo.dueDate ?? "",
            projectId: todo.projectId ?? null,
        });
    }

    async function handleSave(event) {
        event.preventDefault();
        const result = await onEdit(todo.id, {
            ...editFields,
            projectId: editFields.projectId || null,
        });
        if (result?.ok) setIsEditing(false);
    }

    function cancelEdit() {
        setEditFields({ title: todo.title, description: todo.description, priority: todo.priority, dueDate: todo.dueDate ?? "", projectId: todo.projectId ?? "" });
        setIsEditing(false);
    }

    function startEdit() {
        setEditFields({ title: todo.title, description: todo.description, priority: todo.priority, dueDate: todo.dueDate ?? "", projectId: todo.projectId ?? "" });
        setIsEditing(true);
    }

    return (
        <li
            className={`task${todo.completed ? " completed" : ""}${isDragging ? " is-dragging" : ""}${isDragOver ? " is-drag-over" : ""} priority-${todo.priority}`}
            draggable={draggable && !isEditing && !isPending}
            onDragStart={(e) => onDragStart?.(e, index)}
            onDragOver={(e) => onDragOver?.(e, index)}
            onDragEnd={onDragEnd}
            onDrop={(e) => onDrop?.(e, index)}
        >
            <div
                className={`task-drag-grip${!draggable ? " is-disabled" : ""}`}
                title={draggable ? "ลากเพื่อสลับลำดับงาน" : "สลับตัวเรียงเป็น 'ตามลำดับที่จัดไว้' เพื่อลากจัดลำดับ"}
                aria-hidden="true"
            >
                <GripVertical size={14} className="drag-handle-icon" />
            </div>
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
                            placeholder="รายละเอียด หรือรายการย่อย (- [ ] งานย่อย) — กด Ctrl+Enter เพื่อบันทึก"
                            disabled={isPending}
                            onChange={(event) => setEditFields((fields) => ({ ...fields, description: event.target.value }))}
                            onKeyDown={(event) => {
                                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                                    event.preventDefault();
                                    handleSave(event);
                                } else if (event.key === "Escape") {
                                    cancelEdit();
                                }
                            }}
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
                            {projects.length > 0 && (
                                <select
                                    className="edit-input edit-select"
                                    value={editFields.projectId}
                                    aria-label="แก้ไขหมวดหมู่"
                                    disabled={isPending}
                                    onChange={(event) => setEditFields((fields) => ({ ...fields, projectId: event.target.value }))}
                                >
                                    <option value="">ไม่มีหมวดหมู่</option>
                                    {projects.map((p) => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            )}
                            <div className="edit-due-date-container">
                                <input
                                    className="edit-input edit-date"
                                    type="date"
                                    value={editFields.dueDate}
                                    aria-label="แก้ไขวันกำหนดส่ง"
                                    disabled={isPending}
                                    onChange={(event) => setEditFields((fields) => ({ ...fields, dueDate: event.target.value }))}
                                />
                                <div className="date-preset-chips" role="group" aria-label="ปุ่มลัดเลือกวัน">
                                    <button
                                        type="button"
                                        className={`date-chip${editFields.dueDate === today ? " active" : ""}`}
                                        onClick={() => setEditFields((f) => ({ ...f, dueDate: today }))}
                                        disabled={isPending}
                                    >
                                        วันนี้
                                    </button>
                                    <button
                                        type="button"
                                        className={`date-chip${editFields.dueDate === tomorrow ? " active" : ""}`}
                                        onClick={() => setEditFields((f) => ({ ...f, dueDate: tomorrow }))}
                                        disabled={isPending}
                                    >
                                        พรุ่งนี้
                                    </button>
                                    {editFields.dueDate && (
                                        <button
                                            type="button"
                                            className="date-chip clear-chip"
                                            onClick={() => setEditFields((f) => ({ ...f, dueDate: "" }))}
                                            disabled={isPending}
                                            title="ล้างวันกำหนดส่ง"
                                        >
                                            ล้าง
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="edit-actions-group">
                                <button className="edit-action save-btn" type="submit" disabled={isPending}>
                                    <Save size={14} />
                                    {isPending ? "กำลังบันทึก..." : "บันทึก"}
                                </button>
                                <button className="edit-action cancel-btn" type="button" onClick={cancelEdit} disabled={isPending}>
                                    <X size={14} />
                                    ยกเลิก
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <>
                        <div className="task-title" onDoubleClick={startEdit} title="ดับเบิลคลิกเพื่อแก้ไข">
                            {todo.title}
                        </div>
                        {todo.description && (
                            <div className="task-description-block">
                                {descriptionLines.map((line, idx) => {
                                    const match = line.match(subtaskRegex);
                                    if (match) {
                                        const isSubDone = match[1].toLowerCase() === "x";
                                        return (
                                            <label key={idx} className={`subtask-item${isSubDone ? " is-done" : ""}`}>
                                                <input
                                                    type="checkbox"
                                                    checked={isSubDone}
                                                    disabled={isPending}
                                                    onChange={() => handleToggleSubtask(idx)}
                                                />
                                                <span className="subtask-text">{match[2]}</span>
                                            </label>
                                        );
                                    }
                                    return line ? <p key={idx} className="task-description">{line}</p> : null;
                                })}
                            </div>
                        )}
                        <div className="task-meta-row">
                            <span className="priority-badge" data-priority={todo.priority}>
                                <Flag size={11} />
                                {priorityLabels[todo.priority]}
                            </span>
                            {projects.length > 0 && (project || !todo.completed) && (
                                <div className="due-date-popover-wrap" ref={projectPopoverRef}>
                                    {project ? (
                                        <button
                                            type="button"
                                            className="project-badge interactive"
                                            onClick={() => !todo.completed && setShowProjectPopover((prev) => !prev)}
                                            disabled={todo.completed || isPending}
                                            title={todo.completed ? undefined : "คลิกเพื่อย้ายหมวดหมู่"}
                                        >
                                            <Folder size={11} />
                                            <span>{project.name}</span>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="add-project-quick-btn"
                                            onClick={() => setShowProjectPopover((prev) => !prev)}
                                            disabled={isPending}
                                            title="ย้ายงานนี้เข้าหมวดหมู่ / โปรเจกต์"
                                        >
                                            <FolderPlus size={12} />
                                            <span>หมวดหมู่</span>
                                        </button>
                                    )}
                                    {showProjectPopover && (
                                        <div className="project-popover" role="dialog" aria-label="เลือกหมวดหมู่">
                                            <p className="project-popover-title">ย้ายไปหมวดหมู่</p>
                                            {projects.map((p) => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    className={`project-popover-item${todo.projectId === p.id ? " is-active" : ""}`}
                                                    onClick={() => handleQuickProject(p.id)}
                                                >
                                                    <Folder size={13} />
                                                    <span>{p.name}</span>
                                                </button>
                                            ))}
                                            {todo.projectId && (
                                                <button
                                                    type="button"
                                                    className="project-popover-item clear"
                                                    onClick={() => handleQuickProject(null)}
                                                >
                                                    <X size={13} />
                                                    <span>นำออกจากหมวดหมู่</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                            {subtasks.length > 0 && (
                                <span className={`subtask-progress-badge${completedSubtasks === subtasks.length ? " all-done" : ""}`}>
                                    <CheckSquare size={11} />
                                    <span>{completedSubtasks}/{subtasks.length}</span>
                                </span>
                            )}
                            {dueDateLabel ? (
                                <div className="due-date-popover-wrap" ref={popoverRef}>
                                    <button
                                        type="button"
                                        className={`due-date-badge interactive${isOverdue ? " is-overdue" : isDueToday ? " is-today" : isDueTomorrow ? " is-tomorrow" : ""}`}
                                        onClick={() => !todo.completed && setShowDuePopover((prev) => !prev)}
                                        disabled={todo.completed || isPending}
                                        title={todo.completed ? undefined : "คลิกเพื่อเปลี่ยนวันกำหนดส่ง"}
                                    >
                                        {isOverdue ? (
                                            <>
                                                <AlertCircle size={12} />
                                                <span>เลยกำหนด ({dueDateLabel})</span>
                                            </>
                                        ) : isDueToday ? (
                                            <>
                                                <Clock size={12} />
                                                <span>ครบกำหนดวันนี้ ({dueDateLabel})</span>
                                            </>
                                        ) : isDueTomorrow ? (
                                            <>
                                                <Calendar size={12} />
                                                <span>ครบกำหนดพรุ่งนี้ ({dueDateLabel})</span>
                                            </>
                                        ) : (
                                            <>
                                                <Calendar size={12} />
                                                <span>กำหนด {dueDateLabel}</span>
                                            </>
                                        )}
                                    </button>
                                    {showDuePopover && (
                                        <div className="due-popover" role="dialog" aria-label="ตั้งค่าวันกำหนดส่ง">
                                            <div className="due-popover-presets">
                                                <button type="button" className={`date-chip${todo.dueDate === today ? " active" : ""}`} onClick={() => handleQuickDueDate(today)}>วันนี้</button>
                                                <button type="button" className={`date-chip${todo.dueDate === tomorrow ? " active" : ""}`} onClick={() => handleQuickDueDate(tomorrow)}>พรุ่งนี้</button>
                                                <button type="button" className={`date-chip${todo.dueDate === nextWeek ? " active" : ""}`} onClick={() => handleQuickDueDate(nextWeek)}>+7 วัน</button>
                                            </div>
                                            <input
                                                type="date"
                                                className="due-popover-input"
                                                value={todo.dueDate || ""}
                                                onChange={(e) => handleQuickDueDate(e.target.value)}
                                                aria-label="เลือกวันกำหนดส่ง"
                                            />
                                            <button type="button" className="due-popover-clear" onClick={() => handleQuickDueDate("")}>
                                                <X size={12} />
                                                <span>ล้างวันกำหนดส่ง</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : !todo.completed && (
                                <div className="due-date-popover-wrap" ref={popoverRef}>
                                    <button
                                        type="button"
                                        className="add-due-date-quick-btn"
                                        onClick={() => setShowDuePopover((prev) => !prev)}
                                        disabled={isPending}
                                        title="คลิกเพื่อกำหนดวันส่งงานนี้"
                                    >
                                        <CalendarPlus size={12} className="btn-icon" />
                                        <span>กำหนดวัน</span>
                                    </button>
                                    {showDuePopover && (
                                        <div className="due-popover" role="dialog" aria-label="ตั้งค่าวันกำหนดส่ง">
                                            <div className="due-popover-presets">
                                                <button type="button" className="date-chip" onClick={() => handleQuickDueDate(today)}>วันนี้</button>
                                                <button type="button" className="date-chip" onClick={() => handleQuickDueDate(tomorrow)}>พรุ่งนี้</button>
                                                <button type="button" className="date-chip" onClick={() => handleQuickDueDate(nextWeek)}>+7 วัน</button>
                                            </div>
                                            <input
                                                type="date"
                                                className="due-popover-input"
                                                value=""
                                                onChange={(e) => handleQuickDueDate(e.target.value)}
                                                aria-label="เลือกวันกำหนดส่ง"
                                            />
                                        </div>
                                    )}
                                </div>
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
                    {showTouchReorder && (
                        <div className="touch-reorder-btns" role="group" aria-label="จัดลำดับงาน">
                            <button
                                className="icon-action-btn move-btn"
                                type="button"
                                aria-label={`เลื่อนงาน ${todo.title} ขึ้น`}
                                onClick={onMoveUp}
                                disabled={!canMoveUp || isPending}
                                title="เลื่อนขึ้น"
                            >
                                <ChevronUp size={15} />
                            </button>
                            <button
                                className="icon-action-btn move-btn"
                                type="button"
                                aria-label={`เลื่อนงาน ${todo.title} ลง`}
                                onClick={onMoveDown}
                                disabled={!canMoveDown || isPending}
                                title="เลื่อนลง"
                            >
                                <ChevronDown size={15} />
                            </button>
                        </div>
                    )}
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
                        onClick={() => onDelete(todo)}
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
