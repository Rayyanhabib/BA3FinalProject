// Re-mounts on every navigation, so the CSS in globals.css (.page-enter) plays a short fade and slide.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
