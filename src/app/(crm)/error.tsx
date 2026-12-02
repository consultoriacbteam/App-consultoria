"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="empty-state panel" role="alert"><h1>Não foi possível carregar esta página.</h1><p>Seus dados não foram alterados. Tente novamente em alguns instantes.</p><button className="button primary" onClick={reset}>Tentar novamente</button></section>;
}
