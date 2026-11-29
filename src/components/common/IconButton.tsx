import {ButtonHTMLAttributes, ReactNode} from "react";

interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  iconAlt?: string;
  children: ReactNode;
}

export default function IconButton({
  icon,
  iconAlt = "Button icon",
  children,
  className = "",
  type = "button",
  ...props
}: IconButtonProps) {
  const resolvedIcon = icon?.startsWith("/images/")
    ? icon.replace("/images/", "https://website-files.dayarathna.me/rcsl/")
    : icon;

  return (
    <button
      type={type}
      {...props}
      className={`flex min-h-[3.25rem] w-full items-center justify-center gap-4 rounded-[0.625rem] border border-[#D9D9D9] bg-white px-6 text-[1rem] font-medium text-black transition-colors duration-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <img
        src={resolvedIcon}
        alt={iconAlt}
        width={30}
        height={30}
        className="h-[30px] w-[30px]"
      />

      <span>{children}</span>
    </button>
  );
}
