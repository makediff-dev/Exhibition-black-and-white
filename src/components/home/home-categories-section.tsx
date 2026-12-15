import Link from "next/link";
import { SERVICE_CATEGORIES } from "@/constants/categories";
import { HOME_IMAGES, pickHomeImage } from "@/constants/home-images";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { HomeScrollSection } from "./home-scroll-section";
import styles from "./home-page.module.css";

export function HomeCategoriesSection() {
  return (
    <HomeScrollSection
      title="Популярные категории услуг"
      linkHref="/services"
      linkLabel="Все услуги"
      showFilters={false}
      mobileCount={4}
    >
      {SERVICE_CATEGORIES.map((category, index) => (
        <Link
          key={category}
          href={`/services?category=${encodeURIComponent(category)}`}
          className={styles.categoryCard}
        >
          <div className={styles.categoryImage}>
            <ResponsiveImage
              src={pickHomeImage(HOME_IMAGES.categories, index)}
              alt=""
              fill
              className={`${styles.categoryImagePhoto} ${styles.categoryImageDesktop}`}
              sizes="(max-width: 767px) 50vw, 259px"
            />
            <ResponsiveImage
              src={pickHomeImage(HOME_IMAGES.categoriesMobile, index)}
              alt=""
              fill
              className={`${styles.categoryImagePhoto} ${styles.categoryImageMobile}`}
              sizes="(max-width: 767px) 50vw, 163px"
            />
          </div>
          <p className={styles.categoryLabel}>
            <span className={styles.categoryLabelText}>{category}</span>
          </p>
        </Link>
      ))}
    </HomeScrollSection>
  );
}
