import { z } from "zod";
import { ai, shrink } from "./ai";
import { extractAccessKey, infoFromKey } from "../lib/nfceUrl";

const schema = z.object({
  accessKey: z.string().optional(),
  storeName: z.string(),
  cnpj: z.string().optional(),
  issuedAt: z.string(),
  totalCents: z.number().int().positive(),
  payment: z.enum(["pix", "dinheiro", "debito", "credito", "desconhecido"]),
  items: z.array(z.object({ description: z.string(), quantity: z.number(), unit: z.string(), totalCents: z.number().int() })).min(1),
  state: z.string().optional(),
});
export type NfceResult = z.infer<typeof schema>;

export class NfceError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function fetchNfce(url: string): Promise<NfceResult> {
  let res: Response;
  try {
    res = await fetch("/api/nfce", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new NfceError("A SEFAZ não respondeu. Tente de novo.", 502);
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const d = (typeof data === "object" && data !== null ? data : {}) as { error?: unknown; code?: unknown };
    const msg = typeof d.error === "string" ? d.error : "Não consegui ler esta nota.";
    throw new NfceError(msg, res.status, typeof d.code === "string" ? d.code : undefined);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new NfceError("Não consegui ler os itens desta nota. O estado pode não ser suportado.", 422);
  return parsed.data;
}

type Receipt = Omit<NfceResult, "state"> & { dateRead?: boolean };

/**
 * Lê a foto do cupom com a IA (Gemini ou Groq, com a chave da pessoa).
 * Serve para qualquer estado e é o caminho de Santa Catarina, cuja consulta pede verificação de robô.
 * fromUrl: o endereço do QR Code, quando houver; a chave de acesso dele completa CNPJ, estado e mês.
 */
export async function readReceiptPhoto(file: File, fromUrl?: string): Promise<NfceResult & { dateRead: boolean }> {
  const img = await shrink(file, 2400);
  const { receipt } = await ai<{ receipt: Receipt }>("receipt", { image: img.data, mime: img.mime });
  const key = (fromUrl ? extractAccessKey(fromUrl) : null) ?? receipt.accessKey ?? null;
  const info = infoFromKey(key);
  const items = receipt.items.filter((i) => i.totalCents > 0);
  const totalCents = receipt.totalCents || items.reduce((s, i) => s + i.totalCents, 0);
  if (!items.length || totalCents <= 0) throw new NfceError("Não consegui ler os itens nesta foto. Tire de novo com o cupom inteiro, reto e bem iluminado.", 422);
  return {
    ...(key ? { accessKey: key } : {}),
    storeName: receipt.storeName,
    ...(receipt.cnpj ?? info.cnpj ? { cnpj: receipt.cnpj ?? info.cnpj } : {}),
    issuedAt: receipt.issuedAt,
    dateRead: receipt.dateRead !== false,
    totalCents,
    payment: receipt.payment,
    items,
    ...(info.state ? { state: info.state } : {}),
  };
}
