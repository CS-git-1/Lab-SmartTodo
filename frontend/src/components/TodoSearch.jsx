import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

export default function TodoSearch({ keyword, onSearchChange }) {
    const [draft, setDraft] = useState(keyword);

    useEffect(() => {
        setDraft(keyword);
    }, [keyword]);

    function handleSubmit(event) {
        event.preventDefault();
        onSearchChange(draft);
    }

    function handleClear() {
        setDraft("");
        onSearchChange("");
    }

    return (
        <form className="search-form" onSubmit={handleSubmit}>
            <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input
                    className="search-input"
                    type="search"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="ค้นหางาน หรือรายละเอียด..."
                    aria-label="ค้นหาในชื่องานหรือรายละเอียด"
                />
                {draft && (
                    <button
                        type="button"
                        className="search-clear-btn"
                        onClick={handleClear}
                        aria-label="ล้างคำค้นหา"
                    >
                        <X size={15} />
                    </button>
                )}
            </div>
            <button className="search-button" type="submit">
                ค้นหา
            </button>
        </form>
    );
}
