import { Brand } from "@/components/brand";
import { LoginForm } from "./login-form";
import { ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return <main className="auth-page"><section className="auth-story"><Brand /><div><p className="eyebrow">MAIS CLAREZA. MAIS PROXIMIDADE.</p><h1>Cuide das relações.<br /><span>Organize o crescimento.</span></h1><p>O espaço comercial da sua consultoria, pensado para você acompanhar cada oportunidade com atenção.</p></div><span className="auth-story-footer">Consultoria online · Gestão comercial</span></section><section className="auth-form-area"><div className="auth-card"><span className="pill"><ShieldCheck size={15} /> Acesso privado</span><h2>Bem-vindo de volta.</h2><p>Acesse seu espaço de trabalho.</p><LoginForm /><p className="auth-footnote">Seus dados, suas conversas, seu negócio.</p></div></section></main>;
}
