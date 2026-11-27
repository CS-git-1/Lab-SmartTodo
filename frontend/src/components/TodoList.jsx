import TodoItem from "./TodoItem.jsx";
import { Sparkles, SearchX, Plus } from "lucide-react";

export default function TodoList({ todos, hasTasks = todos.length > 0, onStartCreate, onToggle, onDelete, onEdit, priorityLabels, pendingTaskIds }) {
    if (todos.length === 0) {
        return (
            <ul className="todo-list">
                <li className="empty-state-card" role="status">
                    {hasTasks ? (
                        <>
                            <div className="empty-icon-wrap search-empty">
                                <SearchX size={36} />
                            </div>
                            <h3>ไม่พบงานที่ค้นหา</h3>
                            <p>ลองปรับคำค้นหา หรือเปลี่ยนตัวกรองระดับความสำคัญแล้วดูอีกครั้ง</p>
                        </>
                    ) : (
                        <>
                            <div className="empty-icon-wrap celebrate-empty">
                                <Sparkles size={36} />
                            </div>
                            <h3>ยังไม่มีรายการงาน</h3>
                            <p>เริ่มต้นจัดระเบียบวันของคุณด้วยการสร้างงานแรกกันเลย!</p>
                            <button className="empty-create-btn" type="button" onClick={onStartCreate}>
                                <Plus size={16} />
                                <span>สร้างงานแรกของคุณ</span>
                            </button>
                        </>
                    )}
                </li>
            </ul>
        );
    }

    return (
        <ul className="todo-list">
            {todos.map((todo) => (
                <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={onToggle}
                    onDelete={onDelete}
                    onEdit={onEdit}
                    priorityLabels={priorityLabels}
                    isPending={pendingTaskIds?.has(todo.id) ?? false}
                />
            ))}
        </ul>
    );
}
