// Cache de dados no localStorage do aparelho: evita refazer requests a cada
// troca de aba e serve o último dado conhecido quando o backend está offline.

const PREFIX = 'sc-cache:';
const DEFAULT_TTL_MS = 60_000;

interface Entry<T> {
  data: T;
  ts: number;
}

function read<T>(key: string): Entry<T> | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as Entry<T>) : null;
  } catch {
    return null;
  }
}

function write<T>(key: string, data: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ data, ts: Date.now() }));
  } catch {
    /* quota cheia: segue sem cachear */
  }
}

/**
 * Retorna o valor em cache se ainda estiver dentro do TTL (sem ir à rede).
 * Caso contrário busca, salva e retorna. Se a busca falhar e existir um
 * valor antigo em cache, retorna o antigo (fallback offline).
 */
export async function cached<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
  const hit = read<T>(key);
  if (hit && Date.now() - hit.ts < ttlMs) return hit.data;
  try {
    const data = await fetcher();
    write(key, data);
    return data;
  } catch (e) {
    if (hit) return hit.data;
    throw e;
  }
}

/** Remove as entradas cujo nome começa com algum dos prefixos dados. */
export function invalidate(...prefixes: string[]): void {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(PREFIX)) continue;
    const bare = k.slice(PREFIX.length);
    if (prefixes.some((p) => bare.startsWith(p))) localStorage.removeItem(k);
  }
}

/** Limpa todo o cache de dados (pull-to-refresh, reset, ações do agente). */
export function bustCache(): void {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) localStorage.removeItem(k);
  }
}
