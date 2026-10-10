'use client';

import {useEffect, useRef, useState} from 'react';
import {useLocale} from 'next-intl';

type DatePickerProps = {
    /** Selected date as 'YYYY-MM-DD', or '' when empty. */
    value: string;
    onChange: (value: string) => void;
    /** Earliest selectable date, 'YYYY-MM-DD'. */
    min?: string;
    /** Latest selectable date, 'YYYY-MM-DD'. */
    max?: string;
    placeholder?: string;
    className?: string;
    /** Disables the trigger (locked/prefilled fields). */
    disabled?: boolean;
};

type IsoParts = {
    year: number;
    month: number;
    day: number;
};

function toIso(year: number, month: number, day: number) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIso(value: string): IsoParts | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    return {year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3])};
}

export default function DatePicker({value, onChange, min, max, placeholder = 'Select date', className = '', disabled = false}: DatePickerProps) {
    const locale = useLocale();

    const [open, setOpen] = useState(false);
    const [monthPickerOpen, setMonthPickerOpen] = useState(false);
    const [yearPickerOpen, setYearPickerOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const today = new Date();
    const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
    const parsed = value ? parseIso(value) : null;
    const minParts = min ? parseIso(min) : null;
    const maxParts = max ? parseIso(max) : null;

    const [view, setView] = useState(() => ({
        year: parsed?.year ?? today.getFullYear(),
        month: parsed?.month ?? today.getMonth(),
    }));

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
                setMonthPickerOpen(false);
                setYearPickerOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const monthFormatter = new Intl.DateTimeFormat(locale, {month: 'long'});
    const weekdayFormatter = new Intl.DateTimeFormat(locale, {weekday: 'short'});
    const displayFormatter = new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'short', year: 'numeric'});

    const monthNames = Array.from({length: 12}, (_, month) => monthFormatter.format(new Date(2020, month, 1)));
    // 7 Jan 2024 was a Sunday — yields Sunday-first localized weekday names.
    const weekdayNames = Array.from({length: 7}, (_, day) => weekdayFormatter.format(new Date(2024, 0, 7 + day)));

    const minYear = minParts?.year ?? 1900;
    const maxYear = maxParts?.year ?? today.getFullYear();
    const years = Array.from({length: maxYear - minYear + 1}, (_, index) => maxYear - index);

    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const leadingBlanks = new Date(view.year, view.month, 1).getDay();

    const prevDisabled = Boolean(minParts && (view.year < minParts.year || (view.year === minParts.year && view.month <= minParts.month)));
    const nextDisabled = Boolean(maxParts && (view.year > maxParts.year || (view.year === maxParts.year && view.month >= maxParts.month)));

    function shiftMonth(delta: number) {
        setView(({year, month}) => {
            const next = new Date(year, month + delta, 1);
            return {year: next.getFullYear(), month: next.getMonth()};
        });
    }

    function toggleOpen() {
        if (disabled) return;

        setOpen((current) => {
            if (!current && parsed) {
                setView({year: parsed.year, month: parsed.month});
            }
            return !current;
        });
        setMonthPickerOpen(false);
        setYearPickerOpen(false);
    }

    function selectDay(day: number) {
        onChange(toIso(view.year, view.month, day));
        setOpen(false);
    }

    function isDayDisabled(day: number) {
        const iso = toIso(view.year, view.month, day);
        return Boolean((min && iso < min) || (max && iso > max));
    }

    const chevron = (
        <svg viewBox="0 0 12 12" fill="none" className="w-[0.625rem] h-[0.625rem] text-black opacity-60">
            <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <button
                type="button"
                onClick={toggleOpen}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                className="flex w-full items-center justify-between h-[2.625rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white text-left disabled:bg-[#F5F5F5] disabled:cursor-not-allowed"
            >
                <span className={parsed ? 'text-black' : 'text-black opacity-40'}>
                    {parsed ? displayFormatter.format(new Date(parsed.year, parsed.month, parsed.day)) : placeholder}
                </span>
                <svg viewBox="0 0 16 16" fill="none" className="w-[1rem] h-[1rem] text-black opacity-60">
                    <rect x="1.5" y="2.5" width="13" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M1.5 6H14.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M5 1V4M11 1V4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
            </button>

            {open && (
                <div className="absolute left-0 z-20 mt-[0.25rem] w-[18rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white p-[0.75rem] shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                    <div className="relative flex items-center justify-between gap-[0.5rem] pb-[0.5rem]">
                        <button
                            type="button"
                            onClick={() => shiftMonth(-1)}
                            disabled={prevDisabled}
                            aria-label="Previous month"
                            className="flex items-center justify-center w-[1.75rem] h-[1.75rem] rounded-[0.3125rem] hover:bg-[#F5F5F5] disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <svg viewBox="0 0 12 12" fill="none" className="w-[0.75rem] h-[0.75rem] text-black">
                                <path d="M7.5 2.5L4 6L7.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </button>

                        <div className="flex items-center gap-[0.375rem]">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMonthPickerOpen((current) => !current);
                                        setYearPickerOpen(false);
                                    }}
                                    className="flex items-center gap-[0.25rem] px-[0.375rem] py-[0.25rem] rounded-[0.3125rem] hover:bg-[#F5F5F5] text-black font-medium"
                                >
                                    {monthNames[view.month]}
                                    {chevron}
                                </button>
                                {monthPickerOpen && (
                                    <div className="absolute left-0 z-30 mt-[0.25rem] w-[10rem] max-h-[12rem] overflow-y-auto rounded-[0.3125rem] border border-[#D9D9D9] bg-white shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                                        {monthNames.map((name, monthIndex) => (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => {
                                                    setView((current) => ({...current, month: monthIndex}));
                                                    setMonthPickerOpen(false);
                                                }}
                                                className={`block w-full px-[0.75rem] py-[0.5rem] text-left text-black hover:bg-[#F5F5F5] ${monthIndex === view.month ? 'bg-[#F0F0F0]' : 'bg-white'}`}
                                            >
                                                {name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setYearPickerOpen((current) => !current);
                                        setMonthPickerOpen(false);
                                    }}
                                    className="flex items-center gap-[0.25rem] px-[0.375rem] py-[0.25rem] rounded-[0.3125rem] hover:bg-[#F5F5F5] text-black font-medium"
                                >
                                    {view.year}
                                    {chevron}
                                </button>
                                {yearPickerOpen && (
                                    <div className="absolute right-0 z-30 mt-[0.25rem] w-[7rem] max-h-[12rem] overflow-y-auto rounded-[0.3125rem] border border-[#D9D9D9] bg-white shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                                        {years.map((year) => (
                                            <button
                                                key={year}
                                                type="button"
                                                onClick={() => {
                                                    setView((current) => ({...current, year}));
                                                    setYearPickerOpen(false);
                                                }}
                                                className={`block w-full px-[0.75rem] py-[0.5rem] text-left text-black hover:bg-[#F5F5F5] ${year === view.year ? 'bg-[#F0F0F0]' : 'bg-white'}`}
                                            >
                                                {year}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => shiftMonth(1)}
                            disabled={nextDisabled}
                            aria-label="Next month"
                            className="flex items-center justify-center w-[1.75rem] h-[1.75rem] rounded-[0.3125rem] hover:bg-[#F5F5F5] disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <svg viewBox="0 0 12 12" fill="none" className="w-[0.75rem] h-[0.75rem] text-black">
                                <path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-[0.125rem] pb-[0.25rem]">
                        {weekdayNames.map((name, index) => (
                            <span key={`weekday-${index}`} className="h-[1.5rem] flex items-center justify-center text-[0.75rem] text-black opacity-60">
                                {name}
                            </span>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-[0.125rem]">
                        {Array.from({length: leadingBlanks}, (_, index) => (
                            <span key={`blank-${index}`} />
                        ))}
                        {Array.from({length: daysInMonth}, (_, index) => {
                            const day = index + 1;
                            const iso = toIso(view.year, view.month, day);
                            const isSelected = value === iso;
                            const isToday = iso === todayIso;

                            return (
                                <button
                                    key={iso}
                                    type="button"
                                    disabled={isDayDisabled(day)}
                                    onClick={() => selectDay(day)}
                                    className={`h-[2.25rem] rounded-full text-[0.875rem] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed ${isSelected ? 'bg-black text-white' : 'text-black hover:bg-[#F5F5F5]'} ${isToday && !isSelected ? 'border border-[#D9D9D9]' : ''}`}
                                >
                                    {day}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
