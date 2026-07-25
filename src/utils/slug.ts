/**
 * Strict Slug Generator (Conforme Seção 12.4 do Supercomando Integrado)
 * Regras:
 * - Apenas letras minúsculas e números
 * - Palavras concatenadas sem hífen, underscore, espaço ou acentuação
 * - Impedir caracteres especiais
 * Ex: "Quem Somos" -> "quemsomos"
 * Ex: "Case: Marca X - 2026" -> "casemarcax2026"
 */
export function createStrictSlug(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .replace(/[^a-z0-9]/g, "");     // Remove espaços, hífens e símbolos
}

/**
 * Slug amigável padrão (com hífens) para legibilidade externa caso necessário
 */
export function createKebabSlug(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
