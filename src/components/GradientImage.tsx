import Image from "next/image";
import { CSSProperties } from "react";

type GradientImageDirection =
  | "top"
  | "top-right"
  | "right"
  | "bottom-right"
  | "bottom"
  | "bottom-left"
  | "left"
  | "top-left";

interface GradientImageProps {
  src: string;
  alt: string;
  direction?: GradientImageDirection;
  className?: string;
  priority?: boolean;
}

// Gradient tint flows AWAY from the direction edge toward the opposite side.
const gradientClasses: Record<GradientImageDirection, string> = {
  top: "bg-linear-to-b",
  "top-right": "bg-linear-to-bl",
  right: "bg-linear-to-l",
  "bottom-right": "bg-linear-to-tl",
  bottom: "bg-linear-to-t",
  "bottom-left": "bg-linear-to-tr",
  left: "bg-linear-to-r",
  "top-left": "bg-linear-to-br",
};

// Blur is strongest AT the direction edge (CSS gradient direction for the masks).
const blurDirections: Record<GradientImageDirection, string> = {
  top: "to top",
  "top-right": "to top right",
  right: "to right",
  "bottom-right": "to bottom right",
  bottom: "to bottom",
  "bottom-left": "to bottom left",
  left: "to left",
  "top-left": "to top left",
};

export default function GradientImage({
  src,
  alt,
  direction = "top",
  className = "",
  priority = false,
}: GradientImageProps) {
  return (
    <div
      className={`absolute top-0 left-0 w-full h-full z-0 ${className}`}
      style={{ "--blur-direction": blurDirections[direction] } as CSSProperties}
    >
      <Image src={src} alt={alt} fill priority={priority} className="object-cover" />
      {/* Progressive blur: 0px at the opposite side -> 10px at the direction edge */}
      <div className="progressive-blur">
        <div></div>
        <div></div>
        <div></div>
        <div></div>
      </div>
      {/* Gradient tint: #000000 at 100% opacity at the direction edge -> transparent at the opposite side */}
      <div className={`absolute inset-0 from-black to-transparent ${gradientClasses[direction]}`}></div>
    </div>
  );
}
