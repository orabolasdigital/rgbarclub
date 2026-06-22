/**
 * utilitário frontend único para salvar dados administrativos de forma segura via backend
 */

export interface AdminApiResponse {
  success: boolean;
  id?: string;
  error?: string;
}

/**
 * Salva (cria ou atualiza) um documento administrativo via backend bypassing client security rules
 */
export async function adminSave(
  collectionName: string,
  docId: string | null | undefined,
  payload: any
): Promise<AdminApiResponse> {
  const adminUsername = sessionStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId: docId || null,
        payload,
        adminUsername,
        adminPassword
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Erro desconhecido ao salvar");
    }
    return data;
  } catch (error: any) {
    console.error(`[adminSave] Erro ao salvar na coleção ${collectionName}:`, error);
    return { success: false, error: error?.message || String(error) };
  }
}

/**
 * Exclui um documento administrativo via backend
 */
export async function adminDelete(
  collectionName: string,
  docId: string
): Promise<AdminApiResponse> {
  const adminUsername = sessionStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId,
        adminUsername,
        adminPassword
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Erro desconhecido ao excluir");
    }
    return data;
  } catch (error: any) {
    console.error(`[adminDelete] Erro ao excluir document ${docId} na coleção ${collectionName}:`, error);
    return { success: false, error: error?.message || String(error) };
  }
}

/**
 * Duplica um documento administrativo via backend
 */
export async function adminDuplicate(
  collectionName: string,
  docId: string
): Promise<AdminApiResponse> {
  const adminUsername = sessionStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/duplicate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId,
        adminUsername,
        adminPassword
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Erro desconhecido ao duplicar");
    }
    return data;
  } catch (error: any) {
    console.error(`[adminDuplicate] Erro ao duplicar documento ${docId} na coleção ${collectionName}:`, error);
    return { success: false, error: error?.message || String(error) };
  }
}
