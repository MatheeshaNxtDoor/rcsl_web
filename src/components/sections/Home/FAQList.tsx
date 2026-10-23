"use client";

import { useState } from "react";
import FAQCard from "@/components/common/FAQCard";

export interface FAQItem {
    id: string;
    question: string;
    answer: string;
}

export default function FAQList({ items }: { items: FAQItem[] }) {
    const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

    const handleToggle = (index: number) => {
        setExpandedIndex((prev) => (prev === index ? null : index));
    };

    // Split items into 2 columns (even & odd)
    const leftColumn = items.filter((_, i) => i % 2 === 0);
    const rightColumn = items.filter((_, i) => i % 2 !== 0);

    return (
        <div className="flex flex-col md:flex-row gap-[1.5625rem] w-full items-start">
            {/* Left Column */}
            <div className="flex flex-col gap-[1.5625rem] w-full md:w-1/2">
                {leftColumn.map((faq, i) => {
                    const originalIndex = i * 2;
                    return (
                        <FAQCard
                            key={faq.id}
                            question={faq.question}
                            answer={faq.answer}
                            isExpanded={expandedIndex === originalIndex}
                            onToggle={() => handleToggle(originalIndex)}
                        />
                    );
                })}
            </div>

            {/* Right Column */}
            <div className="flex flex-col gap-[1.5625rem] w-full md:w-1/2">
                {rightColumn.map((faq, i) => {
                    const originalIndex = i * 2 + 1;
                    return (
                        <FAQCard
                            key={faq.id}
                            question={faq.question}
                            answer={faq.answer}
                            isExpanded={expandedIndex === originalIndex}
                            onToggle={() => handleToggle(originalIndex)}
                        />
                    );
                })}
            </div>
        </div>
    );
}
