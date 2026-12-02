import { Orbit } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className="brand"><span className="brand-symbol"><Orbit size={23} strokeWidth={1.7} /></span>
    {!compact && <span><strong>Consultoria<span className="brand-period">.</span></strong><small>CRM COMERCIAL</small></span>}
  </div>;
}
