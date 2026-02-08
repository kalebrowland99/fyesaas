import React from 'react';

interface DashboardListItemProps {
    leadingAccessory?: React.ReactNode;
    title: React.ReactNode;
    titleIcon?: React.ReactNode;
    subtitle?: React.ReactNode;
    statusBadge?: React.ReactNode;
    date?: React.ReactNode;
    trailingActions?: React.ReactNode;
    onClick?: () => void;
    children?: React.ReactNode;
    className?: string;
    hoverEffect?: boolean;
    clickable?: boolean;
}

const DashboardListItem: React.FC<DashboardListItemProps> = ({
    leadingAccessory,
    title,
    titleIcon,
    subtitle,
    statusBadge,
    date,
    trailingActions,
    onClick,
    children,
    className = '',
    hoverEffect = true,
    clickable = true,
}) => {
    const baseClasses = "flex items-start gap-3 p-3 rounded-md transition-colors duration-150";
    const hoverClasses = hoverEffect && clickable ? "hover:bg-gray-50" : "";
    const cursorClasses = clickable ? "cursor-pointer" : "cursor-default";

    return (
        <div
            className={`${baseClasses} ${hoverClasses} ${cursorClasses} ${className}`}
            onClick={clickable ? onClick : undefined}
        >
            {leadingAccessory && (
                <div className="flex-shrink-0 mt-0.5">{leadingAccessory}</div>
            )}

            <div className="flex-grow min-w-0">
                <div className="flex items-center">
                    {titleIcon && <span className="mr-1.5 flex-shrink-0">{titleIcon}</span>}
                    <span className={`text-sm font-medium text-gray-800 truncate ${typeof title === 'string' && title.includes('\n') ? 'whitespace-pre-line' : ''}`}>
                        {title}
                    </span>
                    {statusBadge && <span className="ml-2 flex-shrink-0">{statusBadge}</span>}
                </div>
                {subtitle && (
                    <div className="text-xs text-gray-500 truncate mt-0.5">
                        {subtitle}
                    </div>
                )}
                {children && <div className="mt-1">{children}</div>}
            </div>

            {(date || trailingActions) && (
                <div className="flex-shrink-0 flex items-center gap-2 ml-2">
                    {date && <div className="text-xs text-gray-400 whitespace-nowrap">{date}</div>}
                    {trailingActions && <div className="flex items-center gap-1">{trailingActions}</div>}
                </div>
            )}
        </div>
    );
};

export default DashboardListItem; 