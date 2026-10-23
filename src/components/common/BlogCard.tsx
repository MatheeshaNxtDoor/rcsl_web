import Image from "next/image";
import Link from "next/link";

interface BlogCardProps {
    title: string;
    shortDescription: string;
    bannerImage?: string | null;
    slug: string;
    locale: string;
    category?: string | null;
    createdAt?: Date | string | null;
}

export default function BlogCard({
    title,
    shortDescription,
    bannerImage,
    slug,
    locale,
    category,
    createdAt,
}: BlogCardProps) {
    const formattedDate = createdAt
        ? new Date(createdAt).toLocaleDateString(
            locale === "ru" ? "ru-RU" : locale === "fr" ? "fr-FR" : "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            }
        )
        : null;

    const isExternalImage = bannerImage?.startsWith("http");

    return (
        <Link
            href={`/${locale}/blogs/${slug}`}
            className="group flex flex-col w-full h-full cursor-pointer focus:outline-none"
        >
            {/* Banner Image Container */}
            <div className="relative w-full aspect-[16/10] overflow-hidden rounded-[0.625rem] bg-[#EDEDED]">
                {bannerImage ? (
                    <Image
                        src={bannerImage}
                        alt={title}
                        fill
                        unoptimized={isExternalImage}
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#E6E1E8] to-[#D5CBD8] text-[#601B59] font-medium text-sm">
                        <span>RCSL Guide</span>
                    </div>
                )}

                {category && (
                    <div className="absolute top-[0.875rem] left-[0.875rem] z-10 rounded-[0.375rem] bg-black/60 backdrop-blur-md px-[0.625rem] py-[0.25rem] text-[0.75rem] font-medium text-white">
                        {category}
                    </div>
                )}
            </div>

            {/* Content Meta & Text */}
            <div className="flex flex-col pt-[1rem] flex-1">
                {formattedDate && (
                    <span className="text-[0.8125rem] text-[#8C8C8C] mb-[0.375rem]">
                        {formattedDate}
                    </span>
                )}

                {/* H3 - Title */}
                <h3 className="text-black text-[1.25rem] md:text-[1.375rem] font-semibold leading-[130%] transition-colors duration-200 group-hover:text-[#601B59] line-clamp-2">
                    {title}
                </h3>

                {/* p - short Description */}
                <p className="text-[#6B6B6B] text-[0.9375rem] md:text-[1rem] leading-[150%] line-clamp-3 mt-[0.5rem]">
                    {shortDescription}
                </p>
            </div>
        </Link>
    );
}
