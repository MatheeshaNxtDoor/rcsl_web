"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

interface FAQCardProps {
    question: string;
    answer: string;
    isExpanded: boolean;
    onToggle: () => void;
    disabled?: boolean;
}

export default function FAQCard({ question, answer, isExpanded, onToggle, disabled = false }: FAQCardProps) {
    const contentRef = useRef<HTMLDivElement>(null);
    const isMounted = useRef(false);

    useGSAP(() => {
        if (!contentRef.current) return;

        if (!isMounted.current) {
            isMounted.current = true;
            return;
        }

        if (isExpanded) {
            gsap.fromTo(
                contentRef.current,
                { height: 0, opacity: 0 },
                {
                    height: "auto",
                    opacity: 1,
                    duration: 0.35,
                    ease: "power2.out",
                    overwrite: true,
                }
            );
        } else {
            gsap.fromTo(
                contentRef.current,
                { height: contentRef.current.scrollHeight, opacity: 1 },
                {
                    height: 0,
                    opacity: 0,
                    duration: 0.3,
                    ease: "power2.inOut",
                    overwrite: true,
                }
            );
        }
    }, [isExpanded]);

    const toggle = () => {
        if (disabled) return;
        onToggle();
    };

    const Icon = isExpanded ? "−" : "+";

    return (
        <div
            className="flex flex-col w-full overflow-hidden rounded-[0.625rem] bg-[#EDEDED] cursor-pointer p-[1rem]"
            onClick={toggle}
        >
            <div className="flex flex-row items-center justify-between w-full">
                <span className="text-base leading-normal font-medium text-black max-w-[40.625rem]">{question}</span>
                <span className="text-lg font-bold select-none ml-4">{Icon}</span>
            </div>

            <div
                ref={contentRef}
                className="max-w-[50rem] overflow-hidden"
                style={{
                    height: isExpanded ? "auto" : 0,
                    opacity: isExpanded ? 1 : 0,
                }}
            >
                <p className="text-[#6B6B6B] font-medium leading-relaxed text-base pt-[0.75rem]">
                    {answer}
                </p>
            </div>
        </div>
    );
}