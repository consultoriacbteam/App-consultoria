import Link from "next/link";
export default function NotFound() { return <main className="standalone-message"><p className="eyebrow">PÁGINA NÃO ENCONTRADA</p><h1>Este caminho não existe.</h1><Link href="/dashboard" className="button primary">Ir para o início</Link></main>; }
