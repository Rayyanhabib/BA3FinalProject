import { PageHeader } from "@/components/ui";
import styles from "./charity.module.css";

/** Page frame for the charity pages: one header, then the content. The shared tab bar handles navigation. */
export function CharityPage({
  title,
  intro,
  backHref,
  actions,
  children,
}: {
  title: string;
  intro?: string;
  backHref?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.page}>
      <PageHeader title={title} subtitle={intro} backHref={backHref} actions={actions} />
      {children}
    </div>
  );
}
