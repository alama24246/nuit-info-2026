import Link from "next/link";

// Page d'accueil provisoire : elle sera remplacée par le sujet national jeudi soir.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold">Nuit de l&apos;Info 2026</h1>
      <p className="max-w-md opacity-70">Le sujet national sera révélé le jeudi 3 décembre à 16h39.</p>
      <Link href="/jumeau" className="rounded-full bg-zinc-900 px-6 py-3 text-white dark:bg-white dark:text-zinc-900">
        Voir le jumeau numérique →
      </Link>
    </main>
  );
}
