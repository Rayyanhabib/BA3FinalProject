import { Logo } from "./Logo";

/** Shell for sign-in and sign-up pages: logo and one centered column, no tabs. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className="auth-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
