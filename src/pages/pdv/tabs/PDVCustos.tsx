import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { Trash, Plus, FloppyDisk, Warning } from "@phosphor-icons/react";

const CATEGORIAS = ["ESTRUTURA", "INSUMOS", "ESTRATÉGICOS", "OPERACIONAIS"];
const FREQUENCIAS = ["Mensal", "Semanal", "Diário", "Fixo/Prazo"];

export function PDVCustos() {
  const [custos, setCustos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "custos"),
      (snap) => {
        const data = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        if (data.length === 0) {
          const SEED_DATA = [
            // ESTRUTURA
            { categoria: "ESTRUTURA", nome: "ALUGUEL", valor: 3000.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "IPTU", valor: 500.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "ENERGIA", valor: 1300.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "ÁGUA", valor: 500.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "INTERNET", valor: 300.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "SISTEMA", valor: 83.25, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "ESTRUTURA", nome: "TX MP", valor: 2178.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },

            // INSUMOS
            { categoria: "INSUMOS", nome: "BEBIDAS", valor: 12000.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "INSUMOS", nome: "MANUTENÇÃO", valor: 3000.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },
            { categoria: "INSUMOS", nome: "ECOMMERCE", valor: 1500.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "" },

            // ESTRATÉGICOS
            { categoria: "ESTRATÉGICOS", nome: "PROLABORE", valor: 5120.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Anderson" },
            { categoria: "ESTRATÉGICOS", nome: "PRODUTOR", valor: 640.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Cristiano" },
            { categoria: "ESTRATÉGICOS", nome: "MARKETING", valor: 1230.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Cristiano (15% Venda Online)" },
            { categoria: "ESTRATÉGICOS", nome: "MÍDIA", valor: 500.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Meta Ads" },

            // OPERACIONAIS
            { categoria: "OPERACIONAIS", nome: "GERENTE", valor: 2400.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Anderson" },
            { categoria: "OPERACIONAIS", nome: "BARMAN", valor: 2000.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Colaço / Marcelo" },
            { categoria: "OPERACIONAIS", nome: "LIMPEZA", valor: 1600.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Anderson" },
            { categoria: "OPERACIONAIS", nome: "INTERATIVO", valor: 960.00, frequencia: "Mensal", duracaoMeses: 12, vencimento: "10", observacao: "Freela" }
          ];
          SEED_DATA.forEach(item => {
            addDoc(collection(db, "custos"), item).catch(err => console.error("Error seeding:", err));
          });
        }
        setCustos(data);
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  const handleAdd = async (categoria: string) => {
    await addDoc(collection(db, "custos"), {
      categoria,
      nome: "",
      valor: 0,
      frequencia: "Mensal",
      duracaoMeses: 1,
      vencimento: "",
      observacao: "",
    });
  };

  const handleUpdate = async (id: string, field: string, value: any) => {
    await updateDoc(doc(db, "custos", id), {
      [field]: value,
    });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja remover este custo?")) {
      await deleteDoc(doc(db, "custos", id));
    }
  };

  if (loading && custos.length === 0)
    return (
      <div className="text-gray-400 p-4 font-barlow">Carregando custos...</div>
    );

  return (
    <div className="flex flex-col gap-8 font-barlow pb-10">
      <div className="bg-black border border-white/10 p-6 rounded-lg shadow-lg">
        <h2 className="font-oswald text-2xl text-white uppercase tracking-widest mb-2">
          Gestão de Custos
        </h2>
        <p className="text-gray-400 text-sm">
          Configure seus centros de custo para que sejam contabilizados no DRE.
        </p>
      </div>

      {CATEGORIAS.map((cat) => {
        const catCustos = custos.filter((c) => c.categoria === cat);
        const catTotal = catCustos.reduce(
          (acc, curr) => acc + Number(curr.valor || 0),
          0,
        );

        return (
          <div
            key={cat}
            className="bg-[#111] border border-white/10 rounded-lg overflow-hidden"
          >
            <div className="bg-black border-b border-white/10 p-4 flex justify-between items-center">
              <h3 className="font-oswald text-[#ff4d00] text-lg uppercase tracking-widest">
                CUSTOS {cat}
              </h3>
              <div className="font-bold text-white text-lg">
                Total: R$ {catTotal.toFixed(2).replace(".", ",")}
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left whitespace-nowrap text-sm text-gray-300 min-w-[800px]">
                <thead className="bg-black/50 text-gray-500 uppercase tracking-widest text-xs font-oswald border-b border-white/10">
                  <tr>
                    <th className="p-3">Nome / Descrição</th>
                    <th className="p-3">Valor (R$)</th>
                    <th className="p-3">Frequência</th>
                    <th className="p-3">Duração (Meses)</th>
                    <th className="p-3">Vencimento (Dia/Data)</th>
                    <th className="p-3">Observação / Favorecido</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {catCustos.map((c) => {
                    const today = new Date();
                    let isVencido = false;
                    if (c.vencimento) {
                      const match = c.vencimento.match(
                        /^(\d{4})-(\d{2})-(\d{2})$/,
                      );
                      const matchDM = c.vencimento.match(
                        /^(\d{1,2})\/(\d{1,2})$/,
                      );
                      if (match) {
                        const vDate = new Date(c.vencimento);
                        if (vDate < today) isVencido = true;
                      } else if (matchDM) {
                        const dia = parseInt(matchDM[1], 10);
                        const mes = parseInt(matchDM[2], 10) - 1;
                        const vDate = new Date(today.getFullYear(), mes, dia);
                        if (vDate < today) isVencido = true;
                      } else {
                        // Dia do mês (ex: 05, 10, 15)
                        const dia = parseInt(c.vencimento, 10);
                        if (!isNaN(dia) && today.getDate() > dia) {
                          // Dependendo do mês, já venceu
                          // Simplificado: se hoje > dia de vencimento, venceu no mês atual.
                          isVencido = true;
                        }
                      }
                    }

                    return (
                      <tr
                        key={c.id}
                        className="border-b border-white/5 hover:bg-white/5"
                      >
                        <td className="p-2">
                          <input
                            type="text"
                            value={c.nome}
                            onChange={(e) =>
                              handleUpdate(c.id, "nome", e.target.value)
                            }
                            placeholder="Ex: Aluguel"
                            className="bg-black border border-white/10 p-2 rounded text-white w-full outline-none focus:border-[#ff4d00] transition-colors"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            value={c.valor || ""}
                            onChange={(e) =>
                              handleUpdate(
                                c.id,
                                "valor",
                                Number(e.target.value),
                              )
                            }
                            placeholder="0.00"
                            className="bg-black border border-white/10 p-2 rounded text-white w-24 outline-none focus:border-[#ff4d00] transition-colors"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={c.frequencia}
                            onChange={(e) =>
                              handleUpdate(c.id, "frequencia", e.target.value)
                            }
                            className="bg-black border border-white/10 p-2 rounded text-white outline-none focus:border-[#ff4d00] transition-colors"
                          >
                            {FREQUENCIAS.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            disabled={c.frequencia !== "Fixo/Prazo" && c.frequencia !== "Mensal"}
                            value={c.duracaoMeses || ""}
                            onChange={(e) =>
                              handleUpdate(
                                c.id,
                                "duracaoMeses",
                                Number(e.target.value),
                              )
                            }
                            placeholder="N/A"
                            className="bg-black border border-white/10 p-2 rounded text-white w-20 outline-none focus:border-[#ff4d00] transition-colors disabled:opacity-50"
                          />
                        </td>
                        <td className="p-2 relative">
                          <input
                            type="text"
                            value={c.vencimento}
                            onChange={(e) =>
                              handleUpdate(c.id, "vencimento", e.target.value)
                            }
                            placeholder="Ex: 05, ou 2026-07-15"
                            className="bg-black border border-white/10 p-2 rounded text-white w-full outline-none focus:border-[#ff4d00] transition-colors"
                          />
                          {isVencido && (
                            <span
                              title="Vencido!"
                              className="absolute right-4 top-1/2 -translate-y-1/2"
                            >
                              <Warning size={16} className="text-red-500" />
                            </span>
                          )}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={c.observacao}
                            onChange={(e) =>
                              handleUpdate(c.id, "observacao", e.target.value)
                            }
                            placeholder="Detalhes..."
                            className="bg-black border border-white/10 p-2 rounded text-white w-full outline-none focus:border-[#ff4d00] transition-colors"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => handleDelete(c.id)}
                            className="text-red-500 hover:text-red-400 p-2 transition-colors"
                          >
                            <Trash size={20} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-white/10">
              <button
                onClick={() => handleAdd(cat)}
                className="flex items-center gap-2 text-[#ff4d00] font-oswald uppercase tracking-widest text-sm hover:text-white transition-colors"
              >
                <Plus size={16} /> Adicionar Custo
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
