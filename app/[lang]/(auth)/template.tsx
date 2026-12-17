// A template (unlike a layout) re-mounts on every navigation, so each auth page eases in
// while the brand panel and language switcher stay in place.
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="auth-enter">{children}</div>;
}
