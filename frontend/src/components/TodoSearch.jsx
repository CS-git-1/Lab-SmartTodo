import { Search, X } from "lucide-react";

export default function TodoSearch({ keyword, onSearchChange, searchInputRef }) {
    function handleChange(event) {
        onSearchChange(event.target.value);
    }

    function handleClear() {
        onSearchChange("");
    }

    function handleSubmit(event) {
        event.preventDefault();
    }

    return (
        <form className="search-form" onSubmit={handleSubmit} role="search">
            <div className="search-input-wrapper">
                <Search size={18} className="search-icon" aria-hidden="true" />
                <input
                    ref={searchInputRef}
                    className="search-input"
                    type="search"
                    value={keyword}
                    onChange={handleChange}
                    placeholder="ค้นหางาน หรือรายละเอียด... (กด / เพื่อค้นหา)"
                    aria-label="ค้นหาในชื่องานหรือรายละเอียด"
                />
                {keyword && (
                    <button
                        type="button"
                        className="search-clear-btn"
                        onClick={handleClear}
                        aria-label="ล้างคำค้นหา"
                        title="ล้างคำค้นหา"
                    >
                        <X size={15} />
                    </button>
                )}
            </div>
        </form>
    );
}
