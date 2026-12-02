"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, Columns3, ListTodo, UserRoundCheck, Wallet, ChartNoAxesCombined, Settings2, LogOut, Menu, X, ShieldCheck } from "lucide-react";
import { Brand } from "./brand";
import { authClient } from "./auth-client";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads e oportunidades", icon: Users },
  { href: "/pipeline", label: "Pipeline comercial", icon: Columns3 },
  { href: "/tarefas", label: "Follow-ups e tarefas", icon: ListTodo },
  { href: "/clientes", label: "Clientes", icon: UserRoundCheck },
  { href: "/vendas", label: "Vendas e faturamento", icon: Wallet },
  { href: "/relatorios", label: "Relatórios", icon: ChartNoAxesCombined },
  { href: "/metas", label: "Metas e simulador", icon: ChartNoAxesCombined },
  { href: "/revisao-semanal", label: "Revisão semanal", icon: ListTodo },
  { href: "/configuracoes", label: "Configurações", icon: Settings2 },
];

export function AppShell({ children, businessName, userName }: { children: React.ReactNode; businessName: string; userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const current = navigation.find(item => pathname.startsWith(item.href));
  async function signOut() {
    setLeaving(true); setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error();
      router.replace("/login"); router.refresh();
    } catch { setError("Não foi possível sair. Tente novamente."); setLeaving(false); }
  }
  return <div className="app-shell">
    <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
    {open && <button className="sidebar-backdrop" aria-label="Fechar navegação" onClick={() => setOpen(false)} />}
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <div className="sidebar-brand"><Brand /><button className="icon-button mobile-only" aria-label="Fechar menu" onClick={() => setOpen(false)}><X size={20} /></button></div>
      <div className="workspace"><span className="workspace-avatar">{businessName.slice(0, 1).toUpperCase()}</span><span><strong>{businessName}</strong><small>Seu espaço de trabalho</small></span></div>
      <p className="nav-caption">OPERAÇÃO COMERCIAL</p>
      <nav aria-label="Navegação principal">{navigation.map(({ href, label, icon: Icon }) => <Link onClick={() => setOpen(false)} aria-current={pathname.startsWith(href) ? "page" : undefined} className={`nav-link ${pathname.startsWith(href) ? "active" : ""}`} key={href} href={href}><Icon size={19} strokeWidth={1.7} /><span>{label}</span></Link>)}</nav>
      <div className="sidebar-bottom"><div className="private-note"><ShieldCheck size={17} /><span>Espaço privado</span></div><div className="user-row"><span className="user-avatar">{userName.slice(0, 1).toUpperCase()}</span><span className="user-detail"><strong>{userName}</strong><small>Proprietário</small></span><button className="icon-button" title="Sair da conta" aria-label="Sair da conta" onClick={signOut} disabled={leaving}><LogOut size={18} /></button></div>{error && <p className="form-error" role="alert">{error}</p>}</div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="icon-button mobile-only" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={22} /></button><span>Meu negócio</span><span className="breadcrumb-slash">/</span><strong>{current?.label ?? (pathname.startsWith("/contratos") ? "Contratos" : pathname.startsWith("/renovacoes") ? "Renovações" : "Visão geral")}</strong></div><Link className="button primary topbar-new" href="/leads/novo">+ Novo lead</Link></header><main id="conteudo" className="main-content">{children}</main><footer className="app-footer"><span>Consultoria CRM · Seu comercial, organizado.</span><span>Horário de Fortaleza</span></footer></div>
  </div>;
}
