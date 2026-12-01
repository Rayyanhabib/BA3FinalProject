// Keep navigation immediate so each route does not replay an entrance animation.
export default function Template({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
