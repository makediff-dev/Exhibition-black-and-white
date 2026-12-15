import styles from "./home-page.module.css";

interface HomeArrowIconProps {
  className?: string;
  direction?: "left" | "right";
  color?: string;
}

export function HomeArrowIcon({
  className,
  direction = "right",
}: HomeArrowIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/home/arrow-3d.png"
      alt=""
      width={22}
      height={14}
      className={`${styles.homeArrow} ${direction === "left" ? styles.homeArrowLeft : ""} ${className ?? ""}`.trim()}
    />
  );
}
