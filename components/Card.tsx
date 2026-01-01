
import React from 'react';

interface CardProps {
    title?: string;
    children: React.ReactNode;
    className?: string;
    actions?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children, className = '', actions }) => {
    return (
        <div className={`bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col ${className}`}>
            {(title || actions) && (
                <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                    {title && <h2 className="text-lg font-bold text-slate-100 tracking-tight uppercase">{title}</h2>}
                    {actions && <div className="flex gap-2">{actions}</div>}
                </div>
            )}
            <div className="p-5 flex-1">
                {children}
            </div>
        </div>
    );
};

export default Card;
