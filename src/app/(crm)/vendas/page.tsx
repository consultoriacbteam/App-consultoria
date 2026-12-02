import { ContractList } from "@/modules/clients/components/contract-list";
export default async function Sales({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string }> }) { return <ContractList params={await searchParams} sales/>; }
