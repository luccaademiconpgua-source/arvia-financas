const ONLY_KEY = /^\d{44}$/;

export function extractAccessKey(input: string): string | null {
  const compact = input.replace(/\s+/g, "");
  if (ONLY_KEY.test(compact)) return compact;
  const fromP = /[?&]p=(\d{44})/.exec(input);
  if (fromP?.[1]) return fromP[1];
  const loose = /(?<!\d)(\d{44})(?!\d)/.exec(input.replace(/[\s.]/g, ""));
  return loose?.[1] ?? null;
}

/** Chave de 44 dígitos sozinha: não dá para consultar, falta a URL. */
export function isAccessKeyOnly(input: string): boolean {
  return ONLY_KEY.test(input.replace(/\s+/g, ""));
}

export function isNfceUrl(input: string): boolean {
  const s = input.trim();
  if (!/^https?:\/\//i.test(s)) return false;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return false;
  }
  const hay = `${url.hostname}${url.pathname}`.toLowerCase();
  if (/nfce|fazenda\.|sefaz|nfe/.test(hay)) return true;
  return /[?&]p=\d{44}/.test(s);
}

const UF: Record<string, string> = {
  "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO", "21": "MA", "22": "PI", "23": "CE",
  "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA", "31": "MG", "32": "ES", "33": "RJ", "35": "SP",
  "41": "PR", "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF",
};

/** O que a chave de acesso já diz sozinha: estado, CNPJ de quem emitiu e o mês da emissão. */
export function infoFromKey(key: string | null | undefined): { state?: string; cnpj?: string; month?: string } {
  if (!key || !/^\d{44}$/.test(key)) return {};
  const state = UF[key.slice(0, 2)];
  const yy = key.slice(2, 4);
  const mm = key.slice(4, 6);
  return {
    ...(state ? { state } : {}),
    cnpj: key.slice(6, 20),
    ...(Number(mm) >= 1 && Number(mm) <= 12 ? { month: `20${yy}-${mm}` } : {}),
  };
}

/** Santa Catarina: a consulta da SEF/SC pede verificação de robô, então a nota é lida pela foto do cupom. */
export function isScNfce(url: string): boolean {
  try {
    if (/(^|\.)sef\.sc\.gov\.br$/i.test(new URL(url.trim()).hostname)) return true;
  } catch {
    /* não é URL */
  }
  return infoFromKey(extractAccessKey(url)).state === "SC";
}
