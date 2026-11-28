import { ChevronDown } from "lucide-react";

export default function IconSelect({
    icon: IconComponent,
    iconClassName = "",
    value,
    onChange,
    ariaLabel,
    title,
    name,
    disabled = false,
    className = "",
    dataPriority,
    children,
}) {
    return (
        <label
            className={`icon-select-pill${className ? ` ${className}` : ""}`}
            data-priority={dataPriority}
            title={title || ariaLabel}
        >
            {IconComponent && (
                <IconComponent
                    size={14}
                    className={`icon-select-prefix${iconClassName ? ` ${iconClassName}` : ""}`}
                    aria-hidden="true"
                />
            )}
            <select
                name={name}
                value={value}
                onChange={onChange}
                aria-label={ariaLabel}
                disabled={disabled}
            >
                {children}
            </select>
            <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
        </label>
    );
}
