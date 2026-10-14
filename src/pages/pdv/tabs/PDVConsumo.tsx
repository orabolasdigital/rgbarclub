import React, { useState, useEffect, useMemo } from "react";
import {
  Wine,
  Plus,
  Minus,
  Trash,
  MagnifyingGlass,
  Receipt,
  Clock,
  Check,
  CaretDown,
  CaretUp,
  MonitorPlay,
  PencilSimple,
} from "@phosphor-icons/react";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { registrarAuditoria } from '../utils/auditoria';

import { ValidatedInput } from '../../../components/ValidatedInput';
import { validateName, validatePhone, validateEmail, formatPhone, formatName } from '../../../lib/validations';
import { arePhonesEquivalent, areEmailsEquivalent, checkStrictContactDuplicate } from '../../../utils/crm';

export function PDVConsumo({
  activeComandaId,
  setActiveComandaId,
  setActiveTab,
  eventoCaixa,
  caixaAberto,
}: any) {
  const [comanda, setComanda] = useState<any>(null);
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showComandasList, setShowComandasList] = useState(!activeComandaId);

  const [clientPoints, setClientPoints] = useState<number>(0);
  const [pointsLoading, setPointsLoading] = useState<boolean>(false);
  const [clientVoucher, setClientVoucher] = useState<any>(null);

  const [showEditClientModal, setShowEditClientModal] = useState(false);
  const [editClientNome, setEditClientNome] = useState("");
  const [editClientSobrenome, setEditClientSobrenome] = useState("");
  const [editClientWhatsapp, setEditClientWhatsapp] = useState("");
  const [editClientEmail, setEditClientEmail] = useState("");
  const [editClientErrors, setEditClientErrors] = useState<any>({});

  const [showEditProductModal, setShowEditProductModal] = useState<any>(null);
  const [editProductName, setEditProductName] = useState("");
  const [editProductPrice, setEditProductPrice] = useState("");
  const [editProductStock, setEditProductStock] = useState("");

  const openEditProductModal = (product: any, e: React.MouseEvent) => {
     e.stopPropagation();
     setEditProductName(product.name || "");
     setEditProductPrice(String(product.price || 0));
     setEditProductStock(String(product.estoqueAtual || 0));
     setShowEditProductModal(product);
  };

  const handleEditProductSubmit = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!showEditProductModal) return;
     try {
        setLoading(true);
        const ref = doc(db, showEditProductModal.origin || "pdv_produtos", showEditProductModal.id);
        const updatedPrice = Number(editProductPrice.replace(',', '.')) || 0;
        const updatedStock = Number(editProductStock) || 0;
        await updateDoc(ref, {
           nome: editProductName.trim(),
           venda: updatedPrice,
           estoqueAtual: updatedStock
        });
        
        // Update local state
        setProducts(products.map(p => {
           if (p.id === showEditProductModal.id) {
              return {
                 ...p,
                 name: editProductName.trim(),
                 price: updatedPrice,
                 estoqueAtual: updatedStock
              };
           }
           return p;
        }));
        
        setShowEditProductModal(null);
     } catch (err) {
        console.error("Erro ao atualizar produto:", err);
        alert("Erro ao atualizar o produto.");
     } finally {
        setLoading(false);
     }
  };

  const handleEditClientSubmit = async (e: any) => {
     e.preventDefault();
     
     const errors: any = {};
     const nameValidation = validateName(editClientNome);
     if (!nameValidation.isValid) errors.nome = nameValidation.message;
     
     let surnameValidation = { isValid: true, message: '', formatted: editClientSobrenome };
     if (editClientSobrenome.trim()) {
       surnameValidation = validateName(editClientSobrenome);
       if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
     }

     const hasPhone = !!editClientWhatsapp.trim();
     const hasEmail = !!editClientEmail.trim();

     if (!hasPhone && !hasEmail && !comanda?.clienteCpf) {
       errors.whatsapp = "Preencha WhatsApp ou E-mail";
       errors.email = "Preencha WhatsApp ou E-mail";
       alert("⚠️ É expressamente necessário cadastrar o cliente com um WhatsApp válido, E-mail válido ou CPF válido. Não é permitido salvar apenas o nome!");
       setEditClientErrors(errors);
       return;
     }

     let phoneValidation = { isValid: true, message: '', formatted: '' };
     if (hasPhone) {
       phoneValidation = validatePhone(editClientWhatsapp);
       if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;
     }

     let emailValidation = { isValid: true, message: '', formatted: '' };
     if (hasEmail) {
       emailValidation = validateEmail(editClientEmail);
       if (!emailValidation.isValid) errors.email = emailValidation.message;
     }

     if (Object.keys(errors).length > 0) {
       setEditClientErrors(errors);
       return;
     }

     try {
        setLoading(true);
        const cleanEmail = emailValidation.formatted ? emailValidation.formatted.toLowerCase().trim() : '';
        const cleanPhone = phoneValidation.formatted ? phoneValidation.formatted.replace(/\D/g, '') : '';

        // 1. Verificar duplicidade em outras comandas abertas
        const openSnap = await getDocs(query(collection(db, 'comandas'), where('status', '==', 'aberta')));
        for (const docSnap of openSnap.docs) {
          if (docSnap.id === comanda.id) continue;
          const other = docSnap.data();
          const otherPhone = (other.clienteWhatsapp || '').replace(/\D/g, '');
          const otherEmail = (other.clienteEmail || '').toLowerCase().trim();

          if (cleanPhone && otherPhone && arePhonesEquivalent(cleanPhone, otherPhone)) {
            alert(`⚠️ Não é possível alterar: Já existe outra ficha/comanda aberta (Ativa) no armário ${other.armarioNumero} para "${other.clienteNome}" com este mesmo WhatsApp (${editClientWhatsapp}).`);
            setLoading(false);
            return;
          }

          if (cleanEmail && otherEmail && areEmailsEquivalent(cleanEmail, otherEmail)) {
            alert(`⚠️ Não é possível alterar: Já existe outra ficha/comanda aberta (Ativa) no armário ${other.armarioNumero} para "${other.clienteNome}" com este mesmo E-mail (${editClientEmail}).`);
            setLoading(false);
            return;
          }
        }

        // 2. Verificar duplicidade no CRM/Leads
        const dupResult = await checkStrictContactDuplicate(
          { email: cleanEmail, whatsapp: cleanPhone, documento: comanda.clienteCpf },
          comanda.clienteId
        );
        if (dupResult.hasDuplicate) {
          alert(`⚠️ Não é possível alterar: ${dupResult.reason || 'Este dado já pertence a outro cliente cadastrado no sistema.'}`);
          setLoading(false);
          return;
        }

        const fullName = `${nameValidation.formatted} ${surnameValidation.formatted}`.trim();
        
        const batch = writeBatch(db);
        const comandaRef = doc(db, "comandas", comanda.id);
        
        batch.update(comandaRef, {
           clienteNome: fullName,
           clienteWhatsapp: phoneValidation.formatted || '',
           clienteEmail: emailValidation.formatted || ''
        });
        
        // Update armário se existir
        if (comanda.armarioNumero) {
           const qs = await getDocs(query(collection(db, 'pdv_armarios'), where('numero', '==', comanda.armarioNumero)));
           if (!qs.empty) {
              batch.update(doc(db, 'pdv_armarios', qs.docs[0].id), {
                 clienteNome: fullName,
                 clienteWhatsapp: phoneValidation.formatted || editClientWhatsapp.trim()
              });
           }
        }

        // Update no CRM / Leads se tiver clienteId
        if (comanda.clienteId) {
           try {
             const crmRef = doc(db, 'crm_contatos', comanda.clienteId);
             const crmSnap = await getDoc(crmRef);
             if (crmSnap.exists()) {
               batch.update(crmRef, {
                 nome: nameValidation.formatted,
                 sobrenome: surnameValidation.formatted,
                 whatsapp: phoneValidation.formatted || '',
                 email: emailValidation.formatted || '',
                 updatedAt: new Date().toISOString()
               });
             } else {
               const leadRef = doc(db, 'leads', comanda.clienteId);
               const leadSnap = await getDoc(leadRef);
               if (leadSnap.exists()) {
                 batch.update(leadRef, {
                   name: fullName,
                   whatsapp: phoneValidation.formatted || '',
                   email: emailValidation.formatted || '',
                   updatedAt: new Date().toISOString()
                 });
               }
             }
           } catch (eSync) {
             console.error("Erro ao sincronizar CRM no update:", eSync);
           }
        }
        
        await batch.commit();
        
        setComanda({
           ...comanda,
           clienteNome: fullName,
           clienteWhatsapp: phoneValidation.formatted || editClientWhatsapp.trim(),
           clienteEmail: emailValidation.formatted || editClientEmail.trim()
        });
        setShowEditClientModal(false);
     } catch (err) {
        console.error("Erro ao atualizar cliente:", err);
        alert("Erro ao atualizar os dados do cliente.");
     } finally {
        setLoading(false);
     }
  };

  const openEditClientModal = () => {
     const parts = (comanda?.clienteNome || '').split(' ');
     setEditClientNome(formatName(parts[0] || ''));
     setEditClientSobrenome(formatName(parts.slice(1).join(' ') || ''));
     setEditClientWhatsapp(formatPhone(comanda?.clienteWhatsapp || ''));
     setEditClientEmail(comanda?.clienteEmail || '');
     setShowEditClientModal(true);
  };

  useEffect(() => {
    if (comanda) {
      const fetchPointsAndVoucher = async () => {
        setPointsLoading(true);
        try {
          const { calculateAndSyncPoints, findContactDuplicate } = await import("../../../utils/crm");
          const pts = await calculateAndSyncPoints(
            comanda.clienteEmail || "",
            comanda.clienteWhatsapp || "",
            comanda.clienteNome || ""
          );
          setClientPoints(pts);

          const crmDoc = await findContactDuplicate({
            email: comanda.clienteEmail || "",
            whatsapp: comanda.clienteWhatsapp || "",
            nome: comanda.clienteNome || ""
          });

          if (crmDoc && crmDoc.voucherStatus === 'Ativo') {
             setClientVoucher(crmDoc);
          } else {
             setClientVoucher(null);
          }
        } catch (e) {
          console.error("Erro ao buscar pontos ou voucher do cliente:", e);
        } finally {
          setPointsLoading(false);
        }
      };
      fetchPointsAndVoucher();
    } else {
      setClientPoints(0);
      setClientVoucher(null);
    }
  }, [comanda?.id, comanda?.clienteNome, comanda?.clienteWhatsapp, comanda?.clienteEmail]);

  const handleApplyVoucher = async () => {
     if (!comanda || !clientVoucher) return;
     const newItem = {
        id: Math.random().toString(),
        produtoId: 'voucher_30',
        nome: `VOUCHER $30: ${clientVoucher.codigoVoucher || 'PROMO'}`,
        preco: -30,
        categoria: "voucher",
        qtd: 1,
     };
     const novas = [...(comanda.itens || []), newItem];
     const updated = { ...comanda, itens: novas };
     setComanda(updated);
     updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
     
     const tags = Array.isArray(clientVoucher.tags) ? clientVoucher.tags : [];
     const updatePayload: any = { voucherStatus: 'Utilizado' };
     
     if (tags.includes('NEW')) {
       updatePayload.tags = tags.filter((t: string) => t !== 'NEW');
       if (!updatePayload.tags.includes('MEMBRO')) updatePayload.tags.push('MEMBRO');
     }

     updateDoc(doc(db, 'crm_contatos', clientVoucher.id), updatePayload);
     setClientVoucher(null);
  };

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(["Todos"]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [productSearch, setProductSearch] = useState("");
  const [categoryColorsMap, setCategoryColorsMap] = useState<Record<string, string>>({});

  // Sincronização em tempo real das comandas abertas
  useEffect(() => {
    const q1 = query(
      collection(db, "comandas"),
      where("status", "in", ["aberta", "reservado"]),
    );
    const unsub = onSnapshot(q1, (snap) => {
      const res = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setComandasAbertas(res);
      setLoading(false);
    }, (err) => {
      console.error("Erro no listener de comandas abertas:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // Sincronização em tempo real da comanda ativa
  useEffect(() => {
    if (!activeComandaId) {
      setComanda(null);
      setShowComandasList(true);
      return;
    }
    setShowComandasList(false);
    const unsub = onSnapshot(doc(db, "comandas", activeComandaId), (docSnap) => {
      if (docSnap.exists()) {
        setComanda({ id: docSnap.id, ...docSnap.data() });
      }
      setLoading(false);
    }, (err) => {
      console.error("Erro no listener da comanda ativa:", err);
      setLoading(false);
    });

    return () => unsub();
  }, [activeComandaId]);

  useEffect(() => {
    const fetchAllProducts = async () => {
      try {
        const [sPdv, sPdvConfig] =
          await Promise.all([
            getDocs(collection(db, "pdv_produtos")),
            getDoc(doc(db, "system_settings", "pdv")),
          ]);

        let list: any[] = [];
        const predefinedColors: Record<string, string> = {
          "Cervejas": "#ca8a04",
          "Refrigerantes": "#16a34a",
          "Doses": "#ea580c",
          "Drinks": "#db2777",
          "Águas": "#3b82f6",
          "Energéticos": "#2563eb",
          "Serviços": "#9333ea",
          "Coquetéis": "#d97706",
          "Combos": "#4f46e5",
          "Autorais": "#7c3aed",
          "Toys": "#e11d48",
          "Loja": "#ff4d00"
        };
        let categoryColors: Record<string, string> = {};
        Object.keys(predefinedColors).forEach(k => {
           categoryColors[k.toUpperCase()] = predefinedColors[k];
           categoryColors[k.toUpperCase() + "S"] = predefinedColors[k];
        });

        if (sPdvConfig.exists() && sPdvConfig.data().tributacao) {
           const trib = sPdvConfig.data().tributacao;
           Object.keys(trib).forEach(cat => {
              if (trib[cat].cor) {
                 categoryColors[cat.toUpperCase()] = trib[cat].cor;
              }
           });
        }
        setCategoryColorsMap(categoryColors);

        if (!sPdv.empty) {
          sPdv.docs.forEach((d) => {
            const data = d.data();
            if (data.hideFromPDV === true) {
              return; 
            }
            list.push({
              id: d.id,
              name: data.nome || data.name,
              price: Number(data.venda || data.preco || data.price) || 0,
              category: data.categoria || data.category || "Geral",
              origin: data.sourceCollection || "pdv_produtos",
              description: data.descricao || data.description || "",
              comboItems: data.comboItems || undefined,
              estoqueAtual: Number(data.estoqueAtual) || 0,
              estoqueMinimo: Number(data.estoqueMinimo) || 0,
            });
          });
        }

        setProducts(list);
        const originalCats = Array.from(new Set(list.map((x) => x.category))).filter(Boolean) as string[];

        // User requested order:
        const orderedAllowedCats = [
           "Cerveja", "Cervejas", 
           "Refrigerante", "Refrigerantes", 
           "Drinks", 
           "Doses", "Dose", 
           "Coquetéis", "Coquetel", "Coqueteis", 
           "Águas", "Água", "Agua", "Aguas", 
           "Energéticos", "Energético", "Energeticos", "Energetico", 
           "Autorais", "Autoral", 
           "Combos", "Combo", 
           "Serviços", "Serviço", "Servicos", "Servico", 
           "Toys", "Toy",
           "Loja"
         ];
        
        let activeTabs: string[] = [];
        orderedAllowedCats.forEach(cat => {
            const foundInDbCat = originalCats.find(c => c.toLowerCase() === cat.toLowerCase());
            if (foundInDbCat) {
               activeTabs.push(foundInDbCat);
            }
        });

        if (sPdvConfig.exists() && sPdvConfig.data().tributacao) {
          const trib = sPdvConfig.data().tributacao;
          activeTabs = activeTabs.filter(cat => {
            const matchedKey = Object.keys(trib).find(
              k => k.toLowerCase() === cat.toLowerCase()
            );
            if (matchedKey) {
              return trib[matchedKey].exibirNaComanda !== 'false';
            }
            return true;
          });
        }
        
        // Ensure no duplicates by exact name case ignoring
        const uniqueKeys = new Set();
        const deduplicatedTabs = [];
        for (const t of activeTabs) {
            const k = t.toLowerCase();
            if (!uniqueKeys.has(k)) {
                uniqueKeys.add(k);
                deduplicatedTabs.push(t);
            }
        }

        setCategories(["Todos", ...deduplicatedTabs]);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAllProducts();
  }, []);

  const loadComanda = async (id: string) => {
    if (!comanda) setLoading(true);
    const docRef = await getDoc(doc(db, "comandas", id));
    if (docRef.exists()) {
      setComanda({ id: docRef.id, ...docRef.data() });
    }
    setLoading(false);
  };

  const loadComandasAbertas = async () => {
    if (comandasAbertas.length === 0) setLoading(true);
    const q1 = query(
      collection(db, "comandas"),
      where("status", "==", "aberta"),
    );
    const q2 = query(
      collection(db, "comandas"),
      where("status", "==", "reservado"),
    );
    // Since naive OR implies two queries:
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    const res = [...snap1.docs, ...snap2.docs].map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    setComandasAbertas(res);
    setLoading(false);
  };

  // Funções mocadas para adicionar item
  const handleAddItem = async (product: any) => {
    if (!caixaAberto) {
       alert("Você precisa abrir o caixa antes de adicionar um produto.");
       return;
    }
    if (!comanda) {
       alert("Selecione ou abra uma comanda primeiro.");
       return;
    }

    // 3. VALIDAÇÃO DAS COMANDAS: Evitar consumos negativos, validar o produto e a comanda
    if (product.price < 0) {
       alert("ERRO CRÍTICO: Preço do produto não pode ser negativo!");
       return;
    }
    if (!product.id || !product.name) {
       alert("ERRO CRÍTICO: Produto inválido ou inexistente!");
       return;
    }
    if (comanda.status !== 'aberta') {
       alert("ERRO CRÍTICO: Esta comanda não está ativa (Status: " + comanda.status + ")!");
       return;
    }

    // Validação de estoque para produtos com controle de estoque
    if (product.estoqueAtual !== undefined && product.estoqueAtual <= 0) {
       alert("ERRO: Este produto está ESGOTADO!");
       return;
    }

    // Simulando a adição offline para ser rápido (na prática atualizar no Firebase)
    let newItem: any = {
      id: Math.random().toString(),
      produtoId: product.id,
      nome: product.name,
      preco: product.price,
      categoria: product.category?.toLowerCase() || "",
      qtd: 1,
    };

    if (product.category?.toLowerCase() === "combos" || product.origin?.toLowerCase() === "combos" || (product.comboItems && Array.isArray(product.comboItems) && product.comboItems.length > 0)) {
      newItem.isCombo = true;
      const rawComboItems = Array.isArray(product.comboItems)
        ? product.comboItems
        : [];
      newItem.comboItems = rawComboItems.map((ci: any) => ({
        produtoId: ci.produtoId,
        nome: ci.nome,
        qtdTotal: ci.quantidade || ci.qtdTotal || 1,
        qtdEntregue: 0,
      }));
    }

    const novas = [...(comanda.itens || []), newItem];
    const updated = { ...comanda, itens: novas };
    setComanda(updated);

    // Update firebase comanda
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

    // Atualizar estoque no banco e no estado local
    if (product.estoqueAtual !== undefined && product.id) {
      const novoEstoque = Math.max(0, (product.estoqueAtual || 0) - 1);
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, estoqueAtual: novoEstoque } : p));
      
      const targetCol = product.origin || "pdv_produtos";
      updateDoc(doc(db, targetCol, product.id), { estoqueAtual: novoEstoque }).catch(() => {});
      if (product.id.startsWith("loja_")) {
        updateDoc(doc(db, "loja", product.id), { estoqueAtual: novoEstoque }).catch(() => {});
      }
    }

    // LOG AUDITORIA: item adicionado
    registrarAuditoria('adicionar_item', {
      armarioNumero: comanda.armarioNumero || 'N/A',
      clienteNome: comanda.clienteNome || 'S/N',
      comandaId: comanda.id,
      produto: product.name,
      qtd: 1,
      valor: product.price,
    }).catch(() => {});
  };

  const handleSetComboSubItemQty = (
    comboItemIndex: number,
    subItemIndex: number,
    qty: number,
  ) => {
    if (!comanda) return;
    const novas = [...comanda.itens];
    const item = novas[comboItemIndex];
    if (item && item.isCombo && item.comboItems) {
      const subItem = item.comboItems[subItemIndex];
      if (subItem.qtdEntregue === qty) {
        subItem.qtdEntregue = qty - 1;
      } else {
        subItem.qtdEntregue = qty;
      }
    }
    const updated = { ...comanda, itens: novas };
    setComanda(updated);
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
  };

  const handleRemoveItem = (index: number) => {
    if (!comanda) return;
    const removedItem = comanda.itens?.[index];
    const novas = [...comanda.itens];
    novas.splice(index, 1);
    const updated = { ...comanda, itens: novas };
    setComanda(updated);
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

    // Devolver estoque se o item tiver produtoId
    if (removedItem?.produtoId) {
      const foundProd = products.find(p => p.id === removedItem.produtoId);
      if (foundProd && foundProd.estoqueAtual !== undefined) {
        const estqDevolvido = (foundProd.estoqueAtual || 0) + 1;
        setProducts(prev => prev.map(p => p.id === foundProd.id ? { ...p, estoqueAtual: estqDevolvido } : p));
        const targetCol = foundProd.origin || "pdv_produtos";
        updateDoc(doc(db, targetCol, foundProd.id), { estoqueAtual: estqDevolvido }).catch(() => {});
        if (foundProd.id.startsWith("loja_")) {
          updateDoc(doc(db, "loja", foundProd.id), { estoqueAtual: estqDevolvido }).catch(() => {});
        }
      }
    }
  };

  // Ticker for time
  const [elapsed, setElapsed] = useState("");
  const [timeLeftWarning, setTimeLeftWarning] = useState(false);
  const [expandedCombos, setExpandedCombos] = useState<Record<string, boolean>>(
    {},
  );

  useEffect(() => {
    if (!comanda?.horaEntrada) return;
    
    const updateElapsed = () => {
      const ms = new Date().getTime() - new Date(comanda.horaEntrada).getTime();
      const hrs = Math.floor(ms / 3600000);
      const mins = Math.floor((ms % 3600000) / 60000);
      setElapsed(`${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m`);

      if (eventoCaixa?.date) {
         const evDate = new Date(eventoCaixa.date + 'T12:00:00');
         const endDateTime = new Date(evDate);
         endDateTime.setDate(endDateTime.getDate() + 1);
         endDateTime.setHours(6, 0, 0, 0);

         const timeLeftMs = endDateTime.getTime() - new Date().getTime();
         if (timeLeftMs > 0 && timeLeftMs <= 3600000) {
            setTimeLeftWarning(true);
         } else {
            setTimeLeftWarning(false);
         }
      }
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 15000);
    return () => clearInterval(interval);
  }, [comanda?.horaEntrada, eventoCaixa?.date]);

  const valorEntrada =
    comanda?.ingresso?.tipo === "site" ? 0 : Number(comanda?.ingresso?.valor || 0);

  const comandaAtualSubtotal =
    comanda?.itens?.reduce((acc: number, item: any) => {
      return acc + (Number(item.preco) || 0) * (Number(item.qtd) || 1);
    }, 0) || 0;

  const processedComandaData = {
    items: comanda?.itens || [],
    subtotal: comandaAtualSubtotal,
  };
  const creditoVoucher = Number(comanda?.creditoVoucher || 0);
  const creditoPromocional = Number(comanda?.creditoPromocional || 0);
  const creditoRestanteConsumo = Math.max(0, creditoPromocional - valorEntrada);

  const totalGeral = creditoPromocional > 0
    ? Math.max(0, comandaAtualSubtotal - creditoRestanteConsumo - creditoVoucher)
    : Math.max(0, comandaAtualSubtotal + valorEntrada - creditoVoucher);

  return (
    <div className="flex h-full w-full gap-4 md:gap-6 overflow-hidden">
      {/* Lado Esquerdo: Produtos */}
      <div className="flex-1 flex flex-col gap-3 min-w-0 h-full overflow-hidden">
        {/* Categorias como Botões */}
        <div className="flex flex-wrap gap-2 pb-1 shrink-0">
          {categories.map((c) => {
            const cleanCat = (c || '').trim().toUpperCase();
            const catColor = "#ff4d00";
            return (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                style={selectedCategory === c ? { backgroundColor: catColor || '#ff4d00', borderColor: catColor || '#ff4d00', color: '#fff' } : { borderColor: catColor || 'rgba(255,255,255,0.1)', color: catColor || '#9ca3af' }}
                className={`px-3.5 py-1.5 whitespace-nowrap rounded border font-barlow font-bold uppercase tracking-wider text-xs md:text-sm ${selectedCategory === c ? "" : "bg-black hover:brightness-150"}`}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="bg-black p-3 rounded border border-white/5 flex gap-4 shrink-0">
          <input
            type="text"
            placeholder="Buscar produto por nome..."
            className="flex-1 bg-[#111] border border-white/10 p-2.5 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
          />
        </div>
        <div className="overflow-y-auto pr-1 pb-6 w-full flex-1 min-h-0 flex flex-col gap-5 custom-scrollbar">
          {(() => {
            const filtered = products.filter((p) => {
              if (
                selectedCategory !== "Todos" &&
                p.category !== selectedCategory
              )
                return false;
              if (
                productSearch &&
                !p.name?.toLowerCase().includes(productSearch.toLowerCase())
              )
                return false;
              return true;
            });

            if (selectedCategory === "Todos") {
              // Group by category
              const grouped: Record<string, any[]> = {};
              filtered.forEach((p) => {
                const cat = p.category || "Geral";
                if (!grouped[cat]) grouped[cat] = [];
                grouped[cat].push(p);
              });

              const sortedEntries = Object.entries(grouped).sort(([catA], [catB]) => {
                let idxA = categories.indexOf(catA);
                let idxB = categories.indexOf(catB);
                if (idxA === -1) idxA = 999;
                if (idxB === -1) idxB = 999;
                return idxA - idxB;
              });

              return sortedEntries.map(([catName, catsProducts]) => {
                const cleanCatName = (catName || '').trim().toUpperCase();
                const catNameColor = "#ff4d00";
                return (
                <div key={catName} className="flex flex-col gap-2.5">
                  <h3 className="font-oswald text-base md:text-lg uppercase tracking-widest border-b border-white/5 pb-1.5" style={{ color: catNameColor || '#ff4d00' }}>
                    {catName}
                  </h3>
                  <div className="flex flex-wrap gap-2.5 content-start items-start">
                    {catsProducts.map((p) => {
                      const cleanPCat = (p.category || '').trim().toUpperCase();
                      const pCatColor = "#ff4d00";
                      const isEsgotado = p.estoqueAtual !== undefined && Number(p.estoqueAtual) <= 0;
                      const isUltimaPeca = p.estoqueAtual !== undefined && Number(p.estoqueAtual) === 1;

                      return (
                      <div
                        onClick={() => {
                          if (isEsgotado) {
                            alert("Produto esgotado no estoque.");
                            return;
                          }
                          handleAddItem(p);
                        }}
                        key={p.id}
                        className={`w-[215px] shrink-0 bg-[#050505] border p-3 rounded-lg flex flex-col justify-between text-left h-[115px] transition-colors group relative overflow-hidden select-none ${
                          isEsgotado
                            ? 'opacity-40 cursor-not-allowed border-red-500/40 bg-red-950/10'
                            : 'cursor-pointer hover:brightness-125'
                        }`}
                        style={{ borderColor: isEsgotado ? 'rgba(239,68,68,0.4)' : (pCatColor ? `${pCatColor}80` : 'rgba(255,255,255,0.2)') }}
                      >
                        <button
                            onClick={(e) => openEditProductModal(p, e)}
                            className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-white/10 rounded flex items-center justify-center text-gray-400 hover:text-white transition-colors z-20"
                            title="Editar Produto"
                        >
                            <PencilSimple size={15} />
                        </button>
                        {p.imagemPDV && (
                           <div className="absolute right-2 bottom-2 w-14 h-14 opacity-25 group-hover:opacity-50 transition-opacity pointer-events-none">
                               <img src={p.imagemPDV} alt="" className="w-full h-full object-contain drop-shadow-lg" />
                           </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap pr-7">
                            <h3 className="font-barlow font-bold text-white tracking-wide text-sm sm:text-base leading-tight line-clamp-2 uppercase relative z-10">
                              {p.name}
                            </h3>
                            {isEsgotado && (
                              <span className="text-[10px] font-oswald uppercase tracking-wider bg-red-600/90 text-white px-1.5 py-0.5 rounded font-black shrink-0">
                                ESGOTADO
                              </span>
                            )}
                            {isUltimaPeca && (
                              <span className="text-[10px] font-oswald uppercase tracking-wider bg-amber-500 text-black px-1.5 py-0.5 rounded font-black shrink-0 animate-pulse">
                                ÚLTIMA PEÇA
                              </span>
                            )}
                          </div>
                          {p.description && (
                            <span className="font-barlow text-xs text-gray-400 leading-tight line-clamp-1 mt-0.5 relative z-10 w-full pr-7">
                              {p.description}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-2 relative z-10 w-full justify-between">
                            <div className="font-barlow font-bold text-base sm:text-lg" style={{ color: isEsgotado ? '#ef4444' : (pCatColor || '#ff4d00') }}>
                              R$ {(p.price || 0).toFixed(2).replace(".", ",")}
                            </div>
                            <div className="flex items-center gap-1">
                              {isEsgotado ? (
                                <div className="text-[10px] font-oswald uppercase tracking-widest text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 font-bold">
                                  0 UN
                                </div>
                              ) : isUltimaPeca ? (
                                <div className="text-[10px] font-oswald uppercase tracking-widest text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 font-bold">
                                  1 UN
                                </div>
                              ) : p.estoqueAtual <= p.estoqueMinimo ? (
                                <div className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                                  Estoque: {p.estoqueAtual || 0}
                                </div>
                              ) : null}
                            </div>
                        </div>
                      </div>
                    )})}
                  </div>
                </div>
              )});
            }

            return (
              <div className="flex flex-wrap gap-2.5 content-start items-start">
                {filtered.map((p) => {
                  const cleanFilterCat = (p.category || '').trim().toUpperCase();
                  const filterCatColor = "#ff4d00";
                  const isEsgotado = p.estoqueAtual !== undefined && Number(p.estoqueAtual) <= 0;
                  const isUltimaPeca = p.estoqueAtual !== undefined && Number(p.estoqueAtual) === 1;

                  return (
                  <div
                    onClick={() => {
                      if (isEsgotado) {
                        alert("Produto esgotado no estoque.");
                        return;
                      }
                      handleAddItem(p);
                    }}
                    key={p.id}
                    className={`w-[215px] shrink-0 bg-[#050505] border p-3 rounded-lg flex flex-col justify-between text-left h-[115px] transition-colors group relative overflow-hidden select-none ${
                      isEsgotado
                        ? 'opacity-40 cursor-not-allowed border-red-500/40 bg-red-950/10'
                        : 'cursor-pointer hover:brightness-125'
                    }`}
                    style={{ borderColor: isEsgotado ? 'rgba(239,68,68,0.4)' : (filterCatColor ? `${filterCatColor}80` : 'rgba(255,255,255,0.2)') }}
                  >
                    <button
                        onClick={(e) => openEditProductModal(p, e)}
                        className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-white/10 rounded flex items-center justify-center text-gray-400 hover:text-white transition-colors z-20"
                        title="Editar Produto"
                    >
                        <PencilSimple size={15} />
                    </button>
                    {p.imagemPDV && (
                       <div className="absolute right-2 bottom-2 w-14 h-14 opacity-25 group-hover:opacity-50 transition-opacity pointer-events-none">
                           <img src={p.imagemPDV} alt="" className="w-full h-full object-contain drop-shadow-lg" />
                       </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap pr-7">
                        <h3 className="font-barlow font-bold text-white tracking-wide text-sm sm:text-base leading-tight line-clamp-2 uppercase relative z-10">
                          {p.name}
                        </h3>
                        {isEsgotado && (
                          <span className="text-[10px] font-oswald uppercase tracking-wider bg-red-600/90 text-white px-1.5 py-0.5 rounded font-black shrink-0">
                            ESGOTADO
                          </span>
                        )}
                        {isUltimaPeca && (
                          <span className="text-[10px] font-oswald uppercase tracking-wider bg-amber-500 text-black px-1.5 py-0.5 rounded font-black shrink-0 animate-pulse">
                            ÚLTIMA PEÇA
                          </span>
                        )}
                      </div>
                      {p.description && (
                        <span className="font-barlow text-xs text-gray-400 leading-tight line-clamp-1 mt-0.5 relative z-10 w-full pr-7">
                          {p.description}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2 relative z-10 w-full justify-between">
                        <div className="font-barlow font-bold text-base sm:text-lg" style={{ color: isEsgotado ? '#ef4444' : (filterCatColor || '#ff4d00') }}>
                          R$ {(p.price || 0).toFixed(2).replace(".", ",")}
                        </div>
                        <div className="flex items-center gap-1">
                          {isEsgotado ? (
                            <div className="text-[10px] font-oswald uppercase tracking-widest text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 font-bold">
                              0 UN
                            </div>
                          ) : isUltimaPeca ? (
                            <div className="text-[10px] font-oswald uppercase tracking-widest text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 font-bold">
                              1 UN
                            </div>
                          ) : p.estoqueAtual <= p.estoqueMinimo ? (
                            <div className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                              Estoque: {p.estoqueAtual || 0}
                            </div>
                          ) : null}
                        </div>
                    </div>
                  </div>
                )})}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Lado Direito: Comanda Aberta e Lista de Comandas (Slider) */}
      <div className="w-[480px] lg:w-[500px] xl:w-[520px] 2xl:w-[540px] h-full bg-black border border-white/10 rounded flex-shrink-0 relative overflow-hidden flex flex-col shadow-2xl">
        {/* Painel da Comanda Ativa */}
        <div
          className={`absolute inset-0 flex flex-col bg-black transition-transform duration-300 ease-in-out ${showComandasList ? "-translate-x-full" : "translate-x-0"}`}
        >
          <div className="p-4 md:p-5 border-b border-white/10 bg-white/5 shrink-0">
            <div className="flex justify-between items-start mb-4 gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-barlow font-bold text-2xl md:text-3xl text-white leading-none mb-1 whitespace-nowrap overflow-hidden text-ellipsis">
                  Armário {comanda?.armarioNumero || "..."}
                </h3>
                <p className={`font-oswald uppercase tracking-widest text-sm flex items-center gap-2 whitespace-nowrap overflow-hidden text-ellipsis ${timeLeftWarning ? 'text-red-500 animate-pulse' : 'text-[#ff4d00]'}`}>
                  <Clock size={16} className="shrink-0" /> <span className="truncate">Tempo: {elapsed || "00:00:00"}</span>
                  {timeLeftWarning && <span className="ml-2 text-xs bg-red-500/20 px-2 py-0.5 rounded text-red-500 shrink-0">{"<"} 1H</span>}
                </p>
              </div>
              <div className="flex gap-2 shrink-0 items-center">
                <span title="Ativo" className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]">
                </span>
                <button
                  title="Espelhar Comanda"
                  onClick={() => {
                     const current = localStorage.getItem('activeEspelhoId');
                     if (current === comanda.id) {
                        localStorage.removeItem('activeEspelhoId');
                        // Force storage event for same window (sometimes doesn't trigger)
                        window.dispatchEvent(new StorageEvent('storage', { key: 'activeEspelhoId', newValue: null }));
                     } else {
                        localStorage.setItem('activeEspelhoId', comanda.id);
                        window.dispatchEvent(new StorageEvent('storage', { key: 'activeEspelhoId', newValue: comanda.id }));
                     }
                  }}
                  className={`flex items-center justify-center p-2 rounded transition-colors border ${localStorage.getItem('activeEspelhoId') === comanda?.id ? 'bg-green-500/20 text-green-500 border-green-500/50' : 'bg-transparent text-gray-400 border-white/20 hover:text-white'}`}
                >
                  <MonitorPlay size={16} />
                </button>
                <button
                  onClick={() => setShowComandasList(true)}
                  className="bg-[#ff4d00] hover:bg-white text-black text-[11px] uppercase font-bold font-oswald px-3 py-2 rounded transition-colors tracking-widest border border-[#ff4d00] whitespace-nowrap"
                >
                  Ver Tudo
                </button>
              </div>
            </div>

            <div className="bg-black/50 border border-white/10 p-3 rounded flex flex-col gap-1">
              <p className="font-oswald text-gray-400 text-xs uppercase tracking-widest mb-1">
                Cliente
              </p>
              <div className="flex items-center gap-2 mb-2">
                <p className="font-barlow font-bold uppercase text-white text-xl leading-none">
                  {comanda?.clienteNome || "Carregando..."}
                </p>
                {comanda?.clienteNome && (
                  <button onClick={openEditClientModal} className="text-gray-400 hover:text-white transition p-1 rounded hover:bg-white/10" title="Editar Cliente">
                    <PencilSimple size={16} />
                  </button>
                )}
              </div>

              {comanda?.clienteNome && (
                <div className="flex flex-col gap-2 mb-2 w-full">
                  <div className="flex items-center gap-1.5 bg-pink-500/10 border border-pink-500/20 px-2.5 py-1 rounded w-fit">
                    <span className="text-xs text-gray-300 font-medium whitespace-nowrap">🪙 Saldo de Pontos:</span>
                    <span className="font-mono text-sm text-pink-500 font-bold whitespace-nowrap">
                      {pointsLoading ? "..." : `${clientPoints} pts`}
                    </span>
                  </div>
                  {clientVoucher && (
                    <div className="flex flex-col gap-1.5 bg-green-500/10 border border-green-500/30 p-2 rounded">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-gray-300 font-medium whitespace-nowrap">🎟️ Voucher Ativo:</span>
                        <span className="text-xs text-green-400 font-bold uppercase truncate">{clientVoucher.codigoVoucher}</span>
                      </div>
                      <button 
                         onClick={(e) => { e.stopPropagation(); handleApplyVoucher(); }}
                         className="w-full bg-green-500/20 text-green-500 border border-green-500/50 hover:bg-green-500/30 py-1.5 rounded font-oswald text-xs uppercase cursor-pointer transition-colors"
                      >
                         Aplicar (-R$ 30,00)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {((comanda?.creditoPromocional || 0) > 0 || comanda?.ingresso?.subTipo?.toUpperCase() === 'INTERATIVO' || comanda?.ingresso?.subTipo?.toUpperCase() === 'DESAFIO') && (() => {
                 const totalCredito = comanda?.creditoPromocional || 120;
                 const valorEntrada = Number(comanda?.ingresso?.valor || 60);
                 const entradaAbatida = Math.min(totalCredito, valorEntrada);
                 const saldoConsumoDisponivel = Math.max(0, totalCredito - entradaAbatida - comandaAtualSubtotal);

                 return (
                   <div className="flex flex-col gap-1.5 bg-gradient-to-r from-purple-900/40 to-pink-900/40 border border-purple-500/40 p-3 rounded my-2 shadow-lg">
                      <div className="flex justify-between items-center text-xs font-oswald uppercase tracking-widest text-purple-300">
                         <span>🎁 Crédito Promocional:</span>
                         <span className="font-bold text-white text-sm">R$ {totalCredito.toFixed(2).replace('.', ',')}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-barlow text-gray-300">
                         <span>Entrada Abatida do Crédito:</span>
                         <span className="text-red-400 font-mono">- R$ {entradaAbatida.toFixed(2).replace('.', ',')}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-oswald uppercase tracking-widest border-t border-white/10 pt-1.5 mt-1">
                         <span className="text-green-400 font-bold">Saldo Disponível Consumo:</span>
                         <span className="font-bold text-green-400 text-sm font-mono">R$ {saldoConsumoDisponivel.toFixed(2).replace('.', ',')}</span>
                      </div>
                   </div>
                 );
              })()}

              <div className="flex flex-col gap-1 border-t border-white/5 pt-3">
                <div className="flex justify-between items-center">
                  <span className="font-barlow text-gray-400 text-sm">
                    Entrada:
                  </span>
                  <span className="font-oswald uppercase text-white tracking-widest text-sm text-right">
                    {comanda?.ingresso?.tipo === "vip"
                      ? `VIP ${comanda.ingresso.subTipo || "Convidado"}`
                      : comanda?.ingresso?.tipo === "promo"
                        ? `Promoção ${comanda.ingresso.subTipo?.toUpperCase() === 'INTERATIVO' ? 'DESAFIO' : (comanda.ingresso.subTipo || "DESAFIO")}`
                        : comanda?.ingresso?.tipo === "site"
                          ? "Site Antecipado"
                          : "Balcão"}
                  </span>
                </div>
                {comanda?.ingresso?.codigoSite && (
                  <div className="flex justify-between items-center">
                    <span className="font-barlow text-gray-400 text-sm">
                      Voucher:
                    </span>
                    <span className="font-oswald uppercase text-[#ff4d00] tracking-widest text-sm">
                      #{comanda.ingresso.codigoSite}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center mt-1">
                  {comanda?.ingresso?.tipo === "site" ? (
                    <>
                      <span className="font-barlow text-gray-400 text-sm">
                        Valor pago antecipadamente:
                      </span>
                      <span className="font-oswald md:font-alfa font-bold text-gray-400">
                        R${" "}
                        {(comanda?.ingresso?.valor || 0)
                          .toFixed(2)
                          .replace(".", ",")}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-barlow text-gray-400 text-sm">
                        Valor Entrada:
                      </span>
                      <span className="font-oswald md:font-alfa font-bold text-[#ff4d00]">
                        R${" "}
                        {(comanda?.ingresso?.valor || 0)
                          .toFixed(2)
                          .replace(".", ",")}
                      </span>
                    </>
                  )}
                </div>
                {comanda?.ingresso?.tipo === "site" && (
                  <div className="flex justify-between items-center mt-1">
                    <span className="font-barlow text-gray-500 text-xs text-right w-full">
                      (Ingresso site validado - não somado na comanda)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 flex flex-col gap-2.5 custom-scrollbar">
            {processedComandaData.items.length > 0 ? (
              processedComandaData.items.map((item: any, idx: number) => {
                const itemId = `${comanda?.id}-${idx}`;
                const isComboFullyConsumed =
                  item.isCombo &&
                  item.comboItems &&
                  item.comboItems.every(
                    (ci: any) => ci.qtdEntregue >= ci.qtdTotal,
                  );
                const isComboExpanded =
                  expandedCombos[itemId] ?? !isComboFullyConsumed;

                return (
                  <div
                    key={idx}
                    className="flex flex-col bg-[#111] border border-white/5 p-3 rounded group relative"
                  >
                    <div className="flex justify-between items-center w-full">
                      <div className="flex-1">
                        <h4 className="font-barlow text-white text-sm">
                          {item.nome}{" "}
                          {item.isCombo && (
                            <span className="text-[#ff4d00] text-xs bg-[#ff4d00]/10 px-1 py-0.5 rounded ml-2 uppercase font-bold">
                              Combo
                            </span>
                          )}
                        </h4>
                        <span className="font-oswald md:font-alfa font-bold text-gray-400 text-xs text-[#ff4d00]">
                          R$ {item.preco.toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-oswald md:font-alfa font-bold text-white">{item.qtd}</span>
                      </div>
                      <div className="font-oswald md:font-alfa font-bold text-white w-24 text-right text-sm break-words">
                        R${" "}
                        {(item.preco * item.qtd).toFixed(2).replace(".", ",")}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveItem(idx);
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-white scale-0 group-hover:scale-100 transition-transform shadow-lg cursor-pointer z-10"
                      >
                        <Trash size={12} weight="bold" />
                      </button>
                    </div>

                    {item.isCombo &&
                      item.comboItems &&
                      item.comboItems.length > 0 && (
                        <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-2">
                          <div
                            className="flex justify-between items-center mb-1 cursor-pointer"
                            onClick={() =>
                              setExpandedCombos((prev) => ({
                                ...prev,
                                [itemId]: !isComboExpanded,
                              }))
                            }
                          >
                            {isComboFullyConsumed ? (
                              <span className="text-green-500 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
                                <Check size={14} weight="bold" /> Consumido
                                Totalmente
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">
                                Itens do Combo
                              </span>
                            )}
                            {isComboExpanded ? (
                              <CaretUp size={14} className="text-gray-400" />
                            ) : (
                              <CaretDown size={14} className="text-gray-400" />
                            )}
                          </div>
                          {isComboExpanded &&
                            item.comboItems.map((ci: any, ciIdx: number) => (
                              <div
                                key={ciIdx}
                                className="flex flex-col gap-1 pl-2 bg-white/5 p-2 rounded"
                              >
                                <span className="text-sm text-white font-barlow">
                                  {ci.nome}{" "}
                                  <span className="text-gray-400 text-xs">
                                    ({ci.qtdEntregue}/{ci.qtdTotal})
                                  </span>
                                </span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {Array.from({ length: ci.qtdTotal }).map(
                                    (_, i) => (
                                      <div
                                        key={i}
                                        onClick={() =>
                                          handleSetComboSubItemQty(
                                            idx,
                                            ciIdx,
                                            i + 1,
                                          )
                                        }
                                        className={`w-6 h-6 rounded-sm border cursor-pointer flex items-center justify-center transition-colors ${i < ci.qtdEntregue ? "bg-[#ff4d00] border-[#ff4d00]" : "border-white/20 bg-black hover:border-white/40"}`}
                                      >
                                        {i < ci.qtdEntregue && (
                                          <Check
                                            size={14}
                                            weight="bold"
                                            className="text-black"
                                          />
                                        )}
                                      </div>
                                    ),
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                  </div>
                );
              })
            ) : (
              <div className="text-center text-gray-500 font-barlow text-sm mt-10">
                Nenhum item adicionado à comanda.
              </div>
            )}
          </div>

          <div className="p-4 bg-[#111] border-t border-white/10 flex flex-col gap-3 shrink-0 shadow-2xl">
            <div className="flex justify-between font-barlow text-gray-400 text-sm">
              <span>Subtotal (Consumo):</span>
              <span className="font-mono text-white font-semibold">
                R$ {comandaAtualSubtotal.toFixed(2).replace(".", ",")}
              </span>
            </div>
            {creditoVoucher > 0 && (
              <div className="flex justify-between font-barlow text-[#f22288] text-sm">
                <span>Desconto Voucher:</span>
                <span className="font-mono font-semibold">
                  - R$ {creditoVoucher.toFixed(2).replace(".", ",")}
                </span>
              </div>
            )}
            <div className="flex justify-between font-oswald md:font-alfa font-bold text-2xl text-[#ff4d00] border-t border-white/10 pt-2">
              <span>Total:</span>
              <span>R$ {totalGeral.toFixed(2).replace(".", ",")}</span>
            </div>
            <button
              onClick={() => setActiveTab("fechamento")}
              className="w-full bg-[#ff4d00] text-black font-oswald font-bold text-base md:text-lg uppercase py-3.5 rounded hover:bg-white transition-colors tracking-wider shadow-lg shrink-0 cursor-pointer"
            >
              Fechar Comanda
            </button>
          </div>
        </div>

        {/* Painel da Lista de Comandas (Slider) */}
        <div
          className={`absolute inset-0 bg-[#0a0a0a] flex flex-col transition-transform duration-300 ease-in-out ${showComandasList ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="p-4 md:p-5 border-b border-white/10 flex justify-between items-center bg-white/5 shrink-0">
            <h2 className="font-oswald text-xl md:text-2xl text-white uppercase tracking-wider">
              Comandas abertas ({comandasAbertas.length})
            </h2>
            {activeComandaId && (
              <button
                onClick={() => setShowComandasList(false)}
                className="bg-[#ff4d00] text-black hover:bg-white px-3.5 py-1.5 font-oswald uppercase text-xs tracking-widest rounded shadow-[0_0_15px_rgba(255,77,0,0.3)] transition-colors text-center inline-flex items-center font-bold"
              >
                Voltar
              </button>
            )}
          </div>

          <div className="p-3 border-b border-white/10 shrink-0">
            <div className="relative">
              <MagnifyingGlass
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={16}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar Cliente ou Armário..."
                className="w-full bg-[#111] border border-white/10 p-2.5 pl-9 text-white outline-none rounded focus:border-[#ff4d00] text-sm font-barlow"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 flex flex-col gap-3 custom-scrollbar">
            <div className="grid grid-cols-3 gap-3 pb-8">
              {comandasAbertas
                .filter(
                  (c) =>
                    c.clienteNome
                      ?.toLowerCase()
                      .includes(searchTerm.toLowerCase()) ||
                    String(c.armarioNumero).includes(searchTerm),
                )
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveComandaId(c.id)}
                    className="bg-black border border-white/10 p-4 rounded flex flex-col items-center justify-center gap-2 hover:border-[#ff4d00] hover:bg-[#ff4d00]/5 transition-all text-center aspect-square"
                  >
                    <Receipt size={24} className="text-[#ff4d00] opacity-80" />
                    <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white leading-none">
                      {c.armarioNumero}
                    </h3>
                    <p className="font-barlow text-[11px] text-gray-400 font-bold uppercase truncate w-full">
                      {c.clienteNome}
                    </p>
                  </button>
                ))}
              {comandasAbertas.length === 0 && !loading && (
                <div className="col-span-2 py-10 text-center text-gray-500 font-barlow text-sm">
                  Nenhuma comanda aberta.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {showEditClientModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur z-[80] flex items-center justify-center p-4">
           <div className="bg-[#111] p-6 rounded border border-white/10 w-full max-w-md shadow-2xl">
              <h3 className="font-oswald font-bold text-2xl uppercase text-white mb-2">Editar Cliente</h3>
              <p className="font-barlow text-gray-400 text-sm mb-6">Atualize os dados do cliente da comanda. Isso também atualizará no armário.</p>
              
              <form onSubmit={handleEditClientSubmit} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ValidatedInput
                       label="Nome *"
                       value={editClientNome}
                       onChange={e=>setEditClientNome(formatName(e.target.value))}
                       required
                       error={editClientErrors.nome}
                       onClearError={() => setEditClientErrors({ ...editClientErrors, nome: '' })}
                    />
                    <ValidatedInput
                       label="Sobrenome"
                       value={editClientSobrenome}
                       onChange={e=>setEditClientSobrenome(formatName(e.target.value))}
                       error={editClientErrors.sobrenome}
                       onClearError={() => setEditClientErrors({ ...editClientErrors, sobrenome: '' })}
                    />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ValidatedInput
                       label="WhatsApp *"
                       value={editClientWhatsapp}
                       onChange={e=>setEditClientWhatsapp(formatPhone(e.target.value))}
                       required
                       placeholder="(11) 98029-5452"
                       error={editClientErrors.whatsapp}
                       onClearError={() => setEditClientErrors({ ...editClientErrors, whatsapp: '' })}
                    />
                    <ValidatedInput
                       label="E-mail"
                       type="email"
                       value={editClientEmail}
                       onChange={e=>setEditClientEmail(e.target.value)}
                       error={editClientErrors.email}
                       onClearError={() => setEditClientErrors({ ...editClientErrors, email: '' })}
                    />
                 </div>
                 
                 <div className="flex gap-4 pt-4 border-t border-white/10 mt-6">
                    <button type="button" onClick={() => setShowEditClientModal(false)} className="flex-1 bg-white/5 text-white font-oswald uppercase tracking-widest py-3 rounded hover:bg-white/10 transition-colors">Cancelar</button>
                    <button type="submit" disabled={loading} className="flex-1 bg-[#ff4d00] text-black font-oswald font-bold text-lg uppercase py-3 rounded hover:bg-white transition-colors disabled:opacity-50">
                       {loading ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {showEditProductModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur z-[80] flex items-center justify-center p-4">
           <div className="bg-[#111] p-6 rounded border border-white/10 w-full max-w-md shadow-2xl">
              <h3 className="font-oswald font-bold text-2xl uppercase text-white mb-2">Editar Produto</h3>
              <p className="font-barlow text-gray-400 text-sm mb-6">Altere as informações deste produto e atualize o estoque.</p>
              
              <form onSubmit={handleEditProductSubmit} className="space-y-4">
                 <div>
                    <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">Nome *</label>
                    <input type="text" value={editProductName} onChange={e=>setEditProductName(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none rounded" required />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                       <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">Valor Venda (R$) *</label>
                       <input type="text" value={editProductPrice} onChange={e=>setEditProductPrice(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none rounded" required />
                    </div>
                    <div>
                       <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">Estoque</label>
                       <input type="number" value={editProductStock} onChange={e=>setEditProductStock(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none rounded" />
                    </div>
                 </div>
                 
                 <div className="flex gap-4 pt-4 border-t border-white/10 mt-6">
                    <button type="button" onClick={() => setShowEditProductModal(null)} className="flex-1 bg-white/5 text-white font-oswald uppercase tracking-widest py-3 rounded hover:bg-white/10 transition-colors">Cancelar</button>
                    <button type="submit" disabled={loading} className="flex-1 bg-[#ff4d00] text-black font-oswald font-bold text-lg uppercase py-3 rounded hover:bg-white transition-colors disabled:opacity-50">
                       {loading ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
