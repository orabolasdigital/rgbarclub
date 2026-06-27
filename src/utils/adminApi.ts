/**
 * utilitário frontend único para salvar dados administrativos de forma segura via backend
 */

export interface AdminApiResponse {
  success: boolean;
  id?: string;
  error?: string;
}

export async function adminGet(collectionName: string, docId: string): Promise<any> {
  const adminUsername = sessionStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || "";
  try {
    const res = await fetch("/api/admin/get", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName, docId, adminUsername, adminPassword })
    });
    if (!res.ok) throw new Error("Erro ao buscar documento");
    const data = await res.json();
    return data.success ? data.data : null;
  } catch (e: any) {
    console.warn("Aviso adminGet:", e.message);
    return null;
  }
}

export async function adminList(collectionName: string): Promise<any[]> {
  const adminUsername = sessionStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || "";
  try {
    const res = await fetch("/api/admin/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName, adminUsername, adminPassword })
    });
    if (!res.ok) throw new Error("Erro ao listar coleção");
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (e: any) {
    console.warn("Aviso adminList:", e.message);
    return [];
  }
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

    if (!res.ok) {
      let errMsg = "Erro desconhecido ao salvar";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      throw new Error(errMsg);
    }
    const data = await res.json();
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

    if (!res.ok) {
      let errMsg = "Erro desconhecido ao excluir";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      throw new Error(errMsg);
    }
    const data = await res.json();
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

    if (!res.ok) {
      let errMsg = "Erro desconhecido ao duplicar";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      throw new Error(errMsg);
    }
    const data = await res.json();
    return data;
  } catch (error: any) {
    console.error(`[adminDuplicate] Erro ao duplicar documento ${docId} na coleção ${collectionName}:`, error);
    return { success: false, error: error?.message || String(error) };
  }
}
