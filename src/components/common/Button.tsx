import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export default function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  const styles =
    variant === "primary"
      ? "bg-[#601B59] text-white hover:bg-white hover:text-black border border-[#601B59]"
      : "bg-white text-black border border-[#601B59] hover:bg-[#601B59] hover:text-white";

  return (
    <button
      {...props}
      className={`px-[1.875rem] min-h-[2.8125rem] w-fit whitespace-nowrap cursor-pointer rounded-[0.625rem] text-[1rem] font-medium transition-colors duration-300 ${styles} ${className}`}
    />
  );
}