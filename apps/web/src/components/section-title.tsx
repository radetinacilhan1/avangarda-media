import styles from "./section-title.module.css";

export function SectionTitle({ title }: { title: string }) {
  const name = title.trim().replace(/[.]+$/u, "");
  return (
    <h1 className={styles.sectionTitle}>
      {name}<span aria-hidden="true">.</span>
    </h1>
  );
}
