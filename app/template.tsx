// Recréé à chaque navigation : sert de transition douce entre les pages.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in mx-auto w-full max-w-7xl">{children}</div>;
}
