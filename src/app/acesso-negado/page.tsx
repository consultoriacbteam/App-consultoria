import Link from "next/link";
export default function AccessDenied() { return <main className="standalone-message"><h1>Acesso não autorizado</h1><p>Esta conta não está vinculada ao negócio.</p><Link href="/login" className="button primary">Voltar ao acesso</Link></main>; }
