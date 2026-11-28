import { useRef, useState } from "react";
import { Plus, ListChecks, Calendar, Flag, Folder } from "lucide-react";

const initialFields = { title: "", description: "", priority: "medium", dueDate: "", projectId: "" };

function getPresetDate(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function TodoForm({
    onAddTodo,
    onCancel,
    titleInputRef,
    projects = [],
    activeProjectId = "all",
}) {
    const [fields, setFields] = useState(initialFields);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const descriptionRef = useRef(null);
    const submissionInProgress = useRef(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setFields((current) => ({ ...current, [name]: value }));
    }

    async function submitTask(keepOpen = false) {
        if (submissionInProgress.current || !fields.title.trim()) return;
        submissionInProgress.current = true;
        setIsSubmitting(true);
        try {
            const effectiveProjectId = fields.projectId
                || (activeProjectId !== "all" && activeProjectId !== "none" ? activeProjectId : null);
            const result = await onAddTodo({ ...fields, projectId: effectiveProjectId });
            if (result?.ok) {
                setFields(initialFields);
                if (keepOpen) {
                    requestAnimationFrame(() => titleInputRef?.current?.focus());
                } else {
                    onCancel?.();
                }
            }
        } finally {
            submissionInProgress.current = false;
            setIsSubmitting(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        await submitTask(false);
    }

    function handleDescriptionKeyDown(event) {
        if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            submitTask(false);
        }
    }

    function insertChecklistItem() {
        const input = descriptionRef.current;
        if (!input) return;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const before = fields.description.slice(0, start);
        const after = fields.description.slice(end);
        const prefix = start === 0 || before.endsWith("\n") ? "" : "\n";
        const insertion = `${prefix}- [ ] `;
        const nextDescription = `${before}${insertion}${after}`;
        setFields((current) => ({ ...current, description: nextDescription }));
        requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(start + insertion.length, start + insertion.length);
        });
    }

    return (
        <form className="form" onSubmit={handleSubmit}>
            <input
                ref={titleInputRef}
                id="new-task-title"
                name="title"
                type="text"
                placeholder="พิมพ์ชื่องานใหม่ที่ต้องทำ..."
                maxLength={300}
                aria-label="ชื่องาน"
                value={fields.title}
                onChange={handleChange}
                disabled={isSubmitting}
                autoFocus
                required
            />
            <textarea
                ref={descriptionRef}
                name="description"
                placeholder="รายละเอียดเพิ่มเติม หรือแทรกรายการย่อย (- [ ] งานย่อย) — กด Ctrl+Enter เพื่อบันทึก"
                maxLength={2000}
                aria-label="รายละเอียดงาน"
                value={fields.description}
                onChange={handleChange}
                onKeyDown={handleDescriptionKeyDown}
                disabled={isSubmitting}
            />
            <button className="bullet-button" type="button" onClick={insertChecklistItem} disabled={isSubmitting}>
                <ListChecks size={14} />
                <span>แทรกรายการย่อย (- [ ])</span>
            </button>
            <div className="form-options-row">
                <div className="form-select-group" data-priority={fields.priority}>
                    <Flag size={15} className="input-prefix-icon priority-flag-icon" />
                    <select name="priority" value={fields.priority} onChange={handleChange} aria-label="ระดับความสำคัญ" disabled={isSubmitting}>
                        <option value="low">ความสำคัญต่ำ</option>
                        <option value="medium">ความสำคัญกลาง</option>
                        <option value="high">ความสำคัญสูง</option>
                        <option value="urgent">🔥 เร่งด่วน</option>
                    </select>
                </div>
                {projects.length > 0 && (
                    <div className="form-select-group">
                        <Folder size={15} className="input-prefix-icon" />
                        <select
                            name="projectId"
                            value={fields.projectId || (activeProjectId !== "all" && activeProjectId !== "none" ? activeProjectId : "")}
                            onChange={handleChange}
                            aria-label="หมวดหมู่"
                            disabled={isSubmitting}
                        >
                            <option value="">ไม่มีหมวดหมู่</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                )}
                <div className="due-date-container">
                    <label className={`due-date-field${fields.dueDate ? " has-value" : ""}`}>
                        <Calendar size={15} className="input-prefix-icon" />
                        <span>กำหนดส่ง</span>
                        <input name="dueDate" type="date" value={fields.dueDate} onChange={handleChange} aria-label="วันที่ควรเสร็จ" disabled={isSubmitting} />
                    </label>
                    <div className="date-preset-chips" role="group" aria-label="ปุ่มลัดเลือกวัน">
                        <button
                            type="button"
                            className={`date-chip${fields.dueDate === getPresetDate(0) ? " active" : ""}`}
                            onClick={() => setFields((f) => ({ ...f, dueDate: getPresetDate(0) }))}
                            disabled={isSubmitting}
                        >
                            วันนี้
                        </button>
                        <button
                            type="button"
                            className={`date-chip${fields.dueDate === getPresetDate(1) ? " active" : ""}`}
                            onClick={() => setFields((f) => ({ ...f, dueDate: getPresetDate(1) }))}
                            disabled={isSubmitting}
                        >
                            พรุ่งนี้
                        </button>
                        <button
                            type="button"
                            className={`date-chip${fields.dueDate === getPresetDate(7) ? " active" : ""}`}
                            onClick={() => setFields((f) => ({ ...f, dueDate: getPresetDate(7) }))}
                            disabled={isSubmitting}
                        >
                            +7 วัน
                        </button>
                        {fields.dueDate && (
                            <button
                                type="button"
                                className="date-chip clear-chip"
                                onClick={() => setFields((f) => ({ ...f, dueDate: "" }))}
                                disabled={isSubmitting}
                                title="ล้างวันกำหนดส่ง"
                            >
                                ล้าง
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <div className="create-modal-actions">
                <button type="button" className="btn-cancel" onClick={onCancel} disabled={isSubmitting}>
                    ยกเลิก
                </button>
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => submitTask(true)}
                    disabled={isSubmitting || !fields.title.trim()}
                    title="บันทึกงานนี้แล้วเปิดหน้าต่างไว้เพิ่มงานถัดไป"
                >
                    บันทึก & เพิ่มต่อ
                </button>
                <button className="add-button" type="submit" disabled={isSubmitting}>
                    <Plus size={17} className="add-btn-icon" strokeWidth={2.5} />
                    <span>{isSubmitting ? "กำลังบันทึก..." : "เพิ่มงาน"}</span>
                </button>
            </div>
        </form>
    );
}
