import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, AlertCircle, ListTodo, ArrowRight, Folder, Calendar, X } from "lucide-react";

function getDateKey(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const shortDayFormatter = new Intl.DateTimeFormat("th-TH", { weekday: "short", day: "numeric" });

function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
}

export default function DashboardView({
    todos,
    projects,
    onSelectProject,
    onSelectSmartView,
    onGoToTasks,
}) {
    const [donutHover, setDonutHover] = useState(null);
    const [activeTooltip, setActiveTooltip] = useState(null);
    const [selectedProjId, setSelectedProjId] = useState("all");
    const dashboardRef = useRef(null);
    const todayStr = getDateKey(0);

    useEffect(() => {
        if (!activeTooltip && !donutHover) return undefined;
        function handlePointerDown(e) {
            if (!e.target.closest?.(".has-tooltip, .donut-svg-wrap, .donut-legend-item")) {
                setActiveTooltip(null);
                setDonutHover(null);
            }
        }
        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [activeTooltip, donutHover]);

    const scopedTodos = selectedProjId === "all"
        ? todos
        : selectedProjId === "none"
            ? todos.filter((t) => !t.projectId)
            : todos.filter((t) => t.projectId === selectedProjId);

    const selectedProjName = selectedProjId === "all"
        ? null
        : selectedProjId === "none"
            ? "ไม่มีหมวดหมู่"
            : (projects.find((p) => p.id === selectedProjId)?.name || "หมวดหมู่");

    const total = scopedTodos.length;
    const completed = scopedTodos.filter((t) => t.completed).length;
    const overdue = scopedTodos.filter((t) => !t.completed && t.dueDate && t.dueDate < todayStr).length;
    const activeOnTime = total - completed - overdue;
    const completionRate = pct(completed, total);
    const activeRate = pct(activeOnTime, total);
    const overdueRate = pct(overdue, total);

    // Donut chart math (radius = 52, circumference = 2 * pi * 52)
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const completedLen = total > 0 ? (completed / total) * circumference : 0;
    const activeLen = total > 0 ? (activeOnTime / total) * circumference : 0;
    const overdueLen = total > 0 ? (overdue / total) * circumference : 0;

    // Priority breakdown
    const priorityRows = [
        { key: "urgent", label: "🔥 เร่งด่วน", color: "#ef4444" },
        { key: "high", label: "สำคัญมาก", color: "#f97316" },
        { key: "medium", label: "ปานกลาง", color: "#3b82f6" },
        { key: "low", label: "น้อย", color: "#10b981" },
    ].map((item) => {
        const list = scopedTodos.filter((t) => t.priority === item.key);
        const done = list.filter((t) => t.completed).length;
        return {
            ...item,
            total: list.length,
            done,
            percentOfAll: pct(list.length, total),
            donePercent: pct(done, list.length),
        };
    });

    // Project stacked status breakdown (always shows all projects so user can switch filter)
    const buildProjectRow = (id, name, list) => {
        const rowTotal = list.length;
        const rowDone = list.filter((t) => t.completed).length;
        const rowOverdue = list.filter((t) => !t.completed && t.dueDate && t.dueDate < todayStr).length;
        const rowActive = rowTotal - rowDone - rowOverdue;
        return {
            id,
            name,
            total: rowTotal,
            done: rowDone,
            active: rowActive,
            overdue: rowOverdue,
            donePct: pct(rowDone, rowTotal),
            activePct: pct(rowActive, rowTotal),
            overduePct: pct(rowOverdue, rowTotal),
        };
    };

    const projectRows = [
        ...projects.map((p) => buildProjectRow(p.id, p.name, todos.filter((t) => t.projectId === p.id))),
        buildProjectRow("none", "ไม่มีหมวดหมู่", todos.filter((t) => !t.projectId)),
    ];

    // Upcoming 7-day workload
    const upcomingDays = Array.from({ length: 7 }, (_, idx) => {
        const dateKey = getDateKey(idx);
        const dateObj = new Date(`${dateKey}T00:00:00`);
        const count = scopedTodos.filter((t) => !t.completed && t.dueDate === dateKey).length;
        return {
            dateKey,
            label: idx === 0 ? "วันนี้" : idx === 1 ? "พรุ่งนี้" : shortDayFormatter.format(dateObj),
            count,
            isToday: idx === 0,
        };
    });
    const totalUpcoming7Days = upcomingDays.reduce((sum, d) => sum + d.count, 0);
    const maxDayCount = Math.max(1, ...upcomingDays.map((d) => d.count));

    const donutSegments = [
        { key: "completed", label: "เสร็จแล้ว", count: completed, rate: completionRate, color: "#10b981" },
        { key: "active", label: "รอดำเนินการ", count: activeOnTime, rate: activeRate, color: "#0284c7" },
        { key: "overdue", label: "เลยกำหนด", count: overdue, rate: overdueRate, color: "#ef4444" },
    ];

    return (
        <section ref={dashboardRef} className="dashboard-view" aria-label="ภาพรวมและกราฟสถิติงาน">
            <div className="dashboard-hero">
                <div>
                    <p className="eyebrow">Analytics & Overview</p>
                    <h1><span className="title-gradient">ภาพรวมของงาน (Dashboard)</span></h1>
                    <p className="intro">สรุปสถานะ ความสำคัญ หมวดหมู่ และภาระงานล่วงหน้า 7 วัน (ชี้หรือแตะบนกราฟเพื่อดู %)</p>
                </div>
                <button
                    type="button"
                    className="dashboard-go-tasks-btn"
                    onClick={() => (selectedProjId !== "all" ? onSelectProject(selectedProjId) : onGoToTasks())}
                >
                    <span>{selectedProjName ? `ดูรายการ "${selectedProjName}"` : "ไปที่รายการงาน"}</span>
                    <ArrowRight size={15} />
                </button>
            </div>

            {/* KPI Cards */}
            <div className="dashboard-kpi-grid">
                <button type="button" className="kpi-card" onClick={() => onSelectSmartView({ status: "all", due: "all" })}>
                    <div className="stat-icon-wrap total"><ListTodo size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-label">งานทั้งหมด</span>
                        <span className="stat-value">{total}</span>
                    </div>
                </button>
                <button type="button" className="kpi-card" onClick={() => onSelectSmartView({ status: "completed", due: "all" })}>
                    <div className="stat-icon-wrap completed"><CheckCircle2 size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-label">เสร็จแล้ว ({completionRate}%)</span>
                        <span className="stat-value">{completed}</span>
                    </div>
                </button>
                <button type="button" className="kpi-card" onClick={() => onSelectSmartView({ status: "active", due: "all" })}>
                    <div className="stat-icon-wrap active"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-label">ยังไม่เสร็จ ({activeRate}%)</span>
                        <span className="stat-value">{activeOnTime}</span>
                    </div>
                </button>
                <button type="button" className="kpi-card danger" onClick={() => onSelectSmartView({ status: "all", due: "overdue" })}>
                    <div className="stat-icon-wrap overdue"><AlertCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-label">เลยกำหนด ({overdueRate}%)</span>
                        <span className="stat-value">{overdue}</span>
                    </div>
                </button>
            </div>

            {/* Charts Grid */}
            <div className="dashboard-charts-grid">
                {/* Chart 1: Status Donut Chart */}
                <article className="chart-card">
                    <div className="chart-head-row">
                        <h3 className="chart-title">สัดส่วนสถานะงาน</h3>
                        {selectedProjName && (
                            <button
                                type="button"
                                className="dashboard-filter-pill"
                                onClick={() => setSelectedProjId("all")}
                                title="คลิกเพื่อล้างตัวกรอง (แสดงทุกหมวดหมู่)"
                            >
                                <Folder size={12} />
                                <span>{selectedProjName}</span>
                                <X size={12} />
                            </button>
                        )}
                    </div>
                    <div className="donut-chart-layout">
                        <div className="donut-svg-wrap">
                            {donutHover && (
                                <div className="chart-tooltip is-visible" role="status">
                                    <strong>{donutHover.label}:</strong> {donutHover.count} งาน ({donutHover.rate}%)
                                </div>
                            )}
                            <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label={`สำเร็จ ${completionRate} เปอร์เซ็นต์`}>
                                <circle
                                    cx="70"
                                    cy="70"
                                    r={radius}
                                    fill="none"
                                    className="donut-track"
                                    strokeWidth="16"
                                />
                                {total > 0 && (
                                    <>
                                        <circle
                                            cx="70"
                                            cy="70"
                                            r={radius}
                                            fill="none"
                                            stroke="#10b981"
                                            strokeWidth="16"
                                            className="donut-arc"
                                            strokeDasharray={`${completedLen} ${circumference}`}
                                            strokeDashoffset={0}
                                            transform="rotate(-90 70 70)"
                                            onMouseEnter={() => setDonutHover(donutSegments[0])}
                                            onMouseLeave={() => setDonutHover(null)}
                                            onClick={() => setDonutHover((prev) => (prev?.key === donutSegments[0].key ? null : donutSegments[0]))}
                                        />
                                        <circle
                                            cx="70"
                                            cy="70"
                                            r={radius}
                                            fill="none"
                                            stroke="#0284c7"
                                            strokeWidth="16"
                                            className="donut-arc"
                                            strokeDasharray={`${activeLen} ${circumference}`}
                                            strokeDashoffset={-completedLen}
                                            transform="rotate(-90 70 70)"
                                            onMouseEnter={() => setDonutHover(donutSegments[1])}
                                            onMouseLeave={() => setDonutHover(null)}
                                            onClick={() => setDonutHover((prev) => (prev?.key === donutSegments[1].key ? null : donutSegments[1]))}
                                        />
                                        <circle
                                            cx="70"
                                            cy="70"
                                            r={radius}
                                            fill="none"
                                            stroke="#ef4444"
                                            strokeWidth="16"
                                            className="donut-arc"
                                            strokeDasharray={`${overdueLen} ${circumference}`}
                                            strokeDashoffset={-(completedLen + activeLen)}
                                            transform="rotate(-90 70 70)"
                                            onMouseEnter={() => setDonutHover(donutSegments[2])}
                                            onMouseLeave={() => setDonutHover(null)}
                                            onClick={() => setDonutHover((prev) => (prev?.key === donutSegments[2].key ? null : donutSegments[2]))}
                                        />
                                    </>
                                )}
                            </svg>
                            <div className="donut-center-label">
                                <span className="donut-percent">{donutHover ? `${donutHover.rate}%` : `${completionRate}%`}</span>
                                <span className="donut-sub">{donutHover ? donutHover.label : "สำเร็จ"}</span>
                            </div>
                        </div>
                        <ul className="donut-legend">
                            {donutSegments.map((seg) => (
                                <li
                                    key={seg.key}
                                    className="donut-legend-item"
                                    role="button"
                                    tabIndex={0}
                                    onMouseEnter={() => setDonutHover(seg)}
                                    onMouseLeave={() => setDonutHover(null)}
                                    onClick={() => setDonutHover((prev) => (prev?.key === seg.key ? null : seg))}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setDonutHover((prev) => (prev?.key === seg.key ? null : seg));
                                        }
                                    }}
                                >
                                    <span className="legend-dot" style={{ background: seg.color }} />
                                    <span className="legend-name">{seg.label}</span>
                                    <strong className="legend-val">{seg.count} ({seg.rate}%)</strong>
                                </li>
                            ))}
                        </ul>
                    </div>
                </article>

                {/* Chart 2: Priority Bar Chart */}
                <article className="chart-card">
                    <h3 className="chart-title">งานแยกตามระดับความสำคัญ</h3>
                    <div className="hbar-list">
                        {priorityRows.map((row) => {
                            const tipKey = `prio-${row.key}`;
                            const isVisible = activeTooltip === tipKey;
                            return (
                            <div
                                key={row.key}
                                className="hbar-item has-tooltip"
                                role="button"
                                tabIndex={0}
                                onClick={() => setActiveTooltip((prev) => (prev === tipKey ? null : tipKey))}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        setActiveTooltip((prev) => (prev === tipKey ? null : tipKey));
                                    }
                                }}
                            >
                                <div className={`chart-tooltip${isVisible ? " is-visible" : ""}`}>
                                    <strong>{row.label}:</strong> {row.percentOfAll}% ของงานทั้งหมด · ทำเสร็จ {row.done}/{row.total} ({row.donePercent}%)
                                </div>
                                <div className="hbar-label-row">
                                    <span className="hbar-name">{row.label}</span>
                                    <span className="hbar-count">
                                        {row.total} งาน ({row.percentOfAll}%)
                                    </span>
                                </div>
                                <div className="hbar-track">
                                    <div
                                        className="hbar-fill"
                                        style={{ width: `${row.percentOfAll}%`, background: row.color }}
                                    />
                                </div>
                            </div>
                            );
                        })}
                    </div>
                </article>

                {/* Chart 3: Upcoming 7 Days Bar Chart */}
                <article className="chart-card">
                    <h3 className="chart-title">
                        <Calendar size={16} className="chart-title-icon" />
                        <span>งานครบกำหนด 7 วันข้างหน้า (ยังไม่เสร็จ)</span>
                    </h3>
                    <div className="vbar-chart">
                        {upcomingDays.map((day) => {
                            const heightPercent = day.count > 0 ? Math.max(14, Math.round((day.count / maxDayCount) * 100)) : 4;
                            const dayPct = pct(day.count, totalUpcoming7Days);
                            const tipKey = `day-${day.dateKey}`;
                            const isVisible = activeTooltip === tipKey;
                            return (
                                <div
                                    key={day.dateKey}
                                    className={`vbar-col has-tooltip${day.isToday ? " is-today" : ""}`}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setActiveTooltip((prev) => (prev === tipKey ? null : tipKey))}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setActiveTooltip((prev) => (prev === tipKey ? null : tipKey));
                                        }
                                    }}
                                >
                                    <div className={`chart-tooltip${isVisible ? " is-visible" : ""}`}>
                                        <strong>{day.label}:</strong> {day.count} งาน ({dayPct}% ของสัปดาห์นี้)
                                    </div>
                                    <span className="vbar-value">{day.count > 0 ? day.count : ""}</span>
                                    <div className="vbar-track">
                                        <div
                                            className={`vbar-fill${day.count === 0 ? " is-empty" : ""}`}
                                            style={{ height: `${heightPercent}%` }}
                                        />
                                    </div>
                                    <span className="vbar-label">{day.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </article>

                {/* Chart 4: Stacked Status Breakdown by Category / Project */}
                <article className="chart-card">
                    <div className="chart-head-row">
                        <h3 className="chart-title">
                            <Folder size={16} className="chart-title-icon" />
                            <span>สัดส่วนสถานะงานตามหมวดหมู่</span>
                        </h3>
                        <div className="stacked-legend" aria-hidden="true">
                            <span><i style={{ background: "#10b981" }} />เสร็จ</span>
                            <span><i style={{ background: "#0284c7" }} />รอ</span>
                            <span><i style={{ background: "#ef4444" }} />เลยกำหนด</span>
                        </div>
                    </div>
                    <div className="project-progress-list">
                        {projectRows.map((proj) => {
                            const isSelected = selectedProjId === proj.id;
                            return (
                                <button
                                    key={proj.id}
                                    type="button"
                                    className={`project-progress-row has-tooltip${isSelected ? " is-selected" : ""}`}
                                    onClick={() => setSelectedProjId((prev) => (prev === proj.id ? "all" : proj.id))}
                                    title={isSelected ? "คลิกอีกครั้งเพื่อแสดงทุกหมวดหมู่" : `คลิกเพื่อกรองกราฟดูเฉพาะ "${proj.name}"`}
                                >
                                    <div className="chart-tooltip">
                                        <strong>{proj.name}:</strong> เสร็จ {proj.donePct}% · รอ {proj.activePct}% · เลยกำหนด {proj.overduePct}%
                                    </div>
                                    <div className="hbar-label-row">
                                        <span className="hbar-name">{proj.name}</span>
                                        <span className="hbar-count">
                                            {proj.total > 0
                                                ? `เสร็จ ${proj.done} · รอ ${proj.active} · เลย ${proj.overdue} (รวม ${proj.total})`
                                                : "ยังไม่มีงาน"}
                                        </span>
                                    </div>
                                    <div className="stacked-bar-track">
                                        {proj.total > 0 && (
                                            <>
                                                {proj.done > 0 && (
                                                    <div
                                                        className="stacked-bar-seg done"
                                                        style={{ width: `${proj.donePct}%` }}
                                                    />
                                                )}
                                                {proj.active > 0 && (
                                                    <div
                                                        className="stacked-bar-seg active"
                                                        style={{ width: `${proj.activePct}%` }}
                                                    />
                                                )}
                                                {proj.overdue > 0 && (
                                                    <div
                                                        className="stacked-bar-seg overdue"
                                                        style={{ width: `${proj.overduePct}%` }}
                                                    />
                                                )}
                                            </>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </article>
            </div>
        </section>
    );
}
