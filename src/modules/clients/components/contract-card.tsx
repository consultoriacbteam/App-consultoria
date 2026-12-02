import Link from "next/link";
import { formatMoney, formatDate } from "@/lib/format";
import { contractState, finances } from "../rules";
export function ContractCard({ contract: c, days }: { contract: { id: string; planName: string; valueCents: number; startsAt: Date; endsAt: Date; canceledAt: Date | null; originName: string; client: { id: string; contact: { name: string } }; payments: { kind: string; amountCents: number }[] }; days: number }) {
  const f = finances(c.valueCents, c.payments);
  return <article className="panel contract-card"><div className="panel-heading"><div><Link className="lead-name" href={`/clientes/${c.client.id}`}>{c.client.contact.name}</Link><h2>{c.planName}</h2></div><span className="subtle-tag">{contractState(c, days)}</span></div><p>{formatDate(c.startsAt)} a {formatDate(c.endsAt)} · {c.originName}</p><dl className="financial-grid"><div><dt>Contratado</dt><dd>{formatMoney(c.valueCents)}</dd></div><div><dt>Recebido líquido</dt><dd>{formatMoney(f.net)}</dd></div><div><dt>Saldo pendente</dt><dd>{formatMoney(f.balance)}</dd></div></dl><p className="muted">{f.status}</p><Link className="button secondary" href={`/contratos/${c.id}`}>Ver contrato e pagamentos</Link></article>;
}
