const fs = require('fs');
const file = './src/pages/pdv/tabs/PDVConfiguracoes.tsx';
let content = fs.readFileSync(file, 'utf8');

const sResp = content.indexOf("case 'responsaveis':");
const sEntr = content.indexOf("case 'entradas':");
const sArma = content.indexOf("case 'armarios':");
const sPaga = content.indexOf("case 'pagamentos':");
const sSist = content.indexOf("case 'sistema':");
const sLayo = content.indexOf("case 'layout':");
const sEnd = content.indexOf("if (loading && !entradas.length) {");

if (sResp > -1 && sEntr > -1 && sArma > -1 && sPaga > -1 && sSist > -1 && sLayo > -1) {
  content = content.substring(0, sResp) + `case 'responsaveis':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00]">Responsáveis pelo Caixa</h3>
                  <div className="space-y-4 mb-4 flex w-full flex-col">
                     {responsaveis.map((resp, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                           <div className="flex-1 w-full md:w-auto">
                              <label className="text-[10px] uppercase font-oswald text-gray-500 block mb-1">Nome</label>
                              <input type="text" value={resp.nome || ""} onChange={e => { const n = [...responsaveis]; n[idx].nome = e.target.value; setResponsaveis(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Nome" />
                          </div>
                          <div className="flex-1 w-full md:w-auto">
                              <label className="text-[10px] uppercase font-oswald text-gray-500 block mb-1">Sobrenome</label>
                              <input type="text" value={resp.sobrenome || ""} onChange={e => { const n = [...responsaveis]; n[idx].sobrenome = e.target.value; setResponsaveis(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Sobrenome" />
                          </div>
                          <div className="flex-1 w-full md:w-auto">
                              <label className="text-[10px] uppercase font-oswald text-gray-500 block mb-1">WhatsApp</label>
                              <input type="text" value={resp.whatsapp || ""} onChange={e => { const n = [...responsaveis]; n[idx].whatsapp = e.target.value; setResponsaveis(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="WhatsApp" />
                          </div>
                          <div className="flex-1 w-full md:w-auto">
                              <label className="text-[10px] uppercase font-oswald text-gray-500 block mb-1">E-mail</label>
                              <input type="email" value={resp.email || ""} onChange={e => { const n = [...responsaveis]; n[idx].email = e.target.value; setResponsaveis(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="E-mail" />
                          </div>
                          <div className="w-full md:w-32">
                              <label className="text-[10px] uppercase font-oswald text-gray-500 block mb-1">Função</label>
                              <select value={resp.funcao || "Apoio"} onChange={e => { const n = [...responsaveis]; n[idx].funcao = e.target.value; setResponsaveis(n); }} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00]">
                                 <option value="Proprietário">Proprietário</option>
                                 <option value="Administrador">Administrador</option>
                                 <option value="Barman">Barman</option>
                                 <option value="Freela">Freela</option>
                                 <option value="Apoio">Apoio</option>
                              </select>
                          </div>
                          <button onClick={() => { const n = [...responsaveis]; n.splice(idx,1); setResponsaveis(n); }} className="text-red-500 hover:text-red-400 p-2 mt-4 md:mt-0"><Trash size={20} /></button>
                       </div>
                    ))}
                 </div>
                 <div className="flex gap-4 border-t border-white/10 pt-6">
                   <button onClick={() => setResponsaveis([...responsaveis, {nome: "", sobrenome: "", email: "", whatsapp: "", funcao: "Apoio"}])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                   <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto hover:bg-white transition-colors"><FloppyDisk /> Salvar</button>
                 </div>
              </div>
           );
        case 'entradas':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00]">Ingressos de Eventos (Padrão)</h3>
                  <p className="text-gray-400 text-sm mb-4">Atualize o valor (Portaria e Site) dos eventos cadastrados no banco de dados.</p>
                  <div className="space-y-4 flex flex-col mb-8">
                      {eventos.map((evt, idx) => (
                         <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                            <div className="flex-1 w-full text-sm">
                                <p className="font-bold text-rg-orange uppercase">{evt.title}</p>
                                {evt.date && <p className="text-gray-400 font-oswald text-xs">{evt.date}</p>}
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Portaria (R$)</label>
                                <input type="number" value={evt.priceDoor || ''} onChange={e => { const n = [...eventos]; n[idx].priceDoor = e.target.value; setEventos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-right rounded outline-none focus:border-[#ff4d00]" />
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Site (R$)</label>
                                <input type="number" value={evt.priceAdvance || ''} onChange={e => { const n = [...eventos]; n[idx].priceAdvance = e.target.value; setEventos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-right rounded outline-none focus:border-[#ff4d00]" />
                            </div>
                         </div>
                      ))}
                  </div>
                  
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00] border-t border-white/10 pt-6">Ingressos Específicos & Períodos Extras</h3>
                  <p className="text-gray-400 text-sm mb-4">Adicione valores para períodos do dia específicos ou vincule a tipos adicionais (Ex: VIP Após as 20h).</p>
                  <div className="space-y-4 mb-4 flex w-full flex-col">
                     {entradas.map((ent, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                           <input type="text" value={ent.nome} onChange={e => { const n = [...entradas]; n[idx].nome = e.target.value; setEntradas(n); }} className="flex-1 bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Nome do Ingresso" />
                           <input type="text" value={ent.vinculo || ''} onChange={e => { const n = [...entradas]; n[idx].vinculo = e.target.value; setEntradas(n); }} className="flex-1 bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Vinculo Evento ou Dia" />
                           <div className="flex items-center gap-2">
                              <span className="font-oswald text-gray-500 text-xs uppercase">R$</span>
                              <input type="number" value={ent.valor} onChange={e => { const n = [...entradas]; n[idx].valor = Number(e.target.value); setEntradas(n); }} className="bg-[#111] border border-white/20 p-2 w-28 text-right rounded outline-none focus:border-[#ff4d00]" placeholder="Valor" />
                           </div>
                           <button onClick={() => { const n = [...entradas]; n.splice(idx,1); setEntradas(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button>
                        </div>
                     ))}
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setEntradas([...entradas, {nome: '', vinculo: '', valor: 0}])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar Custom</button>
                    <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto hover:bg-white transition-colors"><FloppyDisk /> Salvar Alterações</button>
                  </div>
               </div>
            );
        case 'armarios':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-2 text-[#ff4d00]">Categorias (Armários e Cabines)</h3>
                  <p className="text-gray-400 mb-6 text-sm">Defina os tipos disponíveis, valores e as regras de operação que serão exibidas para os clientes e PDV.</p>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[25%]">Categoria</th>
                               <th className="py-2 px-2 w-[15%]">Quantidade</th>
                               <th className="py-2 px-2 w-[20%]">Ícone</th>
                               <th className="py-2 px-2 w-[15%]">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[15%]">Valor (R$)</th>
                               <th className="py-2 px-2 w-[10%] text-center">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {armarios.map((arm, idx) => (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2"><input type="text" value={arm.nome || ''} onChange={e => { const n = [...armarios]; n[idx].nome = e.target.value; setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Nome" /></td>
                                  <td className="p-2"><input type="number" value={arm.quantidade || ''} onChange={e => { const n = [...armarios]; n[idx].quantidade = Number(e.target.value); setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-center rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-2"><input type="text" value={arm.icone || ''} onChange={e => { const n = [...armarios]; n[idx].icone = e.target.value; setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Archive" /></td>
                                  <td className="p-2"><input type="color" value={arm.cor || '#06b6d4'} onChange={e => { const n = [...armarios]; n[idx].cor = e.target.value; setArmarios(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2"><input type="number" value={arm.valor || 0} onChange={e => { const n = [...armarios]; n[idx].valor = Number(e.target.value); setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-right rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...armarios]; n.splice(idx,1); setArmarios(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setArmarios([...armarios, {nome: 'Nova Categoria', icone: 'Archive', cor: '#ffffff', quantidade: 10, valor: 0, regras: ''}])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <button onClick={async () => {
                      if (window.confirm("ATENÇÃO: Recriar reseta o status de todos os armários no banco. Deseja prosseguir?")) {
                        setLoading(true);
                        try {
                           const { getDocs, deleteDoc, setDoc, doc, collection } = await import('firebase/firestore');
                           const snap = await getDocs(collection(db, 'pdv_armarios'));
                           for (const d of snap.docs) { await deleteDoc(d.ref); }
                           let count = 1;
                           for (const conf of armarios) {
                             for (let i = 0; i < (conf.quantidade || 0); i++) {
                               const numStr = count.toString().padStart(3, '0');
                               await setDoc(doc(db, 'pdv_armarios', numStr), { numero: numStr, categoria: conf.nome, icone: conf.icone || '', cor: conf.cor || '#ff4d00', status: 'livre', clienteNome: '', comandaAtualId: '' });
                               count++;
                             }
                           }
                           await saveConfig();
                           alert("Armários recriados com sucesso no banco de dados!");
                        } catch (e) { alert("Erro ao recriar armários"); }
                        setLoading(false);
                      }
                    }} className="bg-red-500/20 text-red-500 font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 hover:bg-red-500 hover:text-white transition-colors">Recriar Armários</button>
                    <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto hover:bg-white transition-colors"><FloppyDisk /> Salvar</button>
                  </div>
               </div>
            );
        case 'pagamentos':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00]">Formas de Pagamento</h3>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse">
                        <thead>
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[40%]">Categoria</th>
                               <th className="py-2 px-2 w-[25%]">Ícone</th>
                               <th className="py-2 px-2 w-[20%]">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[15%] text-center">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {pagamentos.map((pgto, idx) => (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2"><input type="text" value={pgto.categoria || ''} onChange={e => { const n = [...pagamentos]; n[idx].categoria = e.target.value; setPagamentos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Categoria" /></td>
                                  <td className="p-2"><input type="text" value={pgto.icone || ''} onChange={e => { const n = [...pagamentos]; n[idx].icone = e.target.value; setPagamentos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="CreditCard" /></td>
                                  <td className="p-2"><input type="color" value={pgto.cor || '#06b6d4'} onChange={e => { const n = [...pagamentos]; n[idx].cor = e.target.value; setPagamentos(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...pagamentos]; n.splice(idx,1); setPagamentos(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setPagamentos([...pagamentos, { categoria: 'Novo', icone: 'Money', cor: '#ffffff' }])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto hover:bg-white transition-colors"><FloppyDisk /> Salvar Alterações</button>
                  </div>
               </div>
            );
        case 'sistema':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00]">Operação e Sistema</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Trava Lógica (Segurança Caixa)</label>
                         <select value={sistema.travaLogica} onChange={e => setSistema({...sistema, travaLogica: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]">
                            <option value="24h">Travar PDV após 24h em aberto (Recomendado)</option>
                            <option value="unlimited">Permitir caixa aberto indeterminado</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Moeda Padrão</label>
                         <select value={sistema.moeda} onChange={e => setSistema({...sistema, moeda: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]">
                            <option value="BRL">Real (R$)</option>
                            <option value="USD">Dólar (USD)</option>
                            <option value="EUR">Euro (€)</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Fuso Horário Operacional</label>
                         <select value={sistema.fuso} onChange={e => setSistema({...sistema, fuso: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]">
                            <option value="America/Sao_Paulo">América/Sao_Paulo (Auto)</option>
                            <option value="GMT">GMT 0</option>
                         </select>
                     </div>
                     <div className="md:col-span-2 mt-4 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6">
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">CNPJ da Empresa</label>
                             <input type="text" value={sistema.cnpj || ''} onChange={e => setSistema({...sistema, cnpj: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]" placeholder="00.000.000/0000-00" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Contato / Telefone</label>
                             <input type="text" value={sistema.contato || ''} onChange={e => setSistema({...sistema, contato: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]" placeholder="(11) 99999-9999" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Endereço da Empresa</label>
                             <input type="text" value={sistema.endereco || ''} onChange={e => setSistema({...sistema, endereco: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded outline-none text-white focus:border-[#ff4d00]" placeholder="Rua, número, bairro" />
                         </div>
                     </div>
                     <div className="md:col-span-2 flex justify-end">
                       <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 mt-4 hover:bg-white transition-colors"><FloppyDisk /> Salvar Definições</button>
                     </div>
                  </div>
               </div>
            );
        case 'layout':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-alfa text-xl mb-4 text-[#ff4d00]">Tributação & Fiscal</h3>
                  <p className="text-gray-400 text-sm mb-6">Configure NCM, CEST, CFOP e CST por categoria de produto cadastrada para uso na emissão de nota fiscal/receita.</p>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse min-w-[1200px]">
                        <thead>
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[15%]">Categoria</th>
                               <th className="py-2 px-2">NCM</th>
                               <th className="py-2 px-2">CEST</th>
                               <th className="py-2 px-2">CFOP</th>
                               <th className="py-2 px-2">CST ICMS</th>
                               <th className="py-2 px-2">CSOSN</th>
                               <th className="py-2 px-2">CST PIS</th>
                               <th className="py-2 px-2">CST COFINS</th>
                               <th className="py-2 px-2">CST IPI</th>
                           </tr>
                        </thead>
                        <tbody>
                           {categoriasMenu.map((cat, idx) => {
                              const trb = tributacao[cat] || {};
                              const setTrb = (field, val) => {
                                 setTributacao(prev => ({...prev, [cat]: {...(prev[cat]||{}), [field]: val}}));
                              };
                              return (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2 font-bold text-rg-orange uppercase text-[11px]">{cat}</td>
                                  <td className="p-1"><input type="text" value={trb.ncm || ''} onChange={e=>setTrb('ncm', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cest || ''} onChange={e=>setTrb('cest', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cfop || ''} onChange={e=>setTrb('cfop', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cstIcms || ''} onChange={e=>setTrb('cstIcms', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.csosn || ''} onChange={e=>setTrb('csosn', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cstPis || ''} onChange={e=>setTrb('cstPis', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cstCofins || ''} onChange={e=>setTrb('cstCofins', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-1"><input type="text" value={trb.cstIpi || ''} onChange={e=>setTrb('cstIpi', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                              </tr>
                           )})}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={saveConfig} className="bg-[#ff4d00] text-black font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto hover:bg-white transition-colors"><FloppyDisk /> Salvar Tributação</button>
                  </div>
               </div>
            );
` + content.substring(sEnd);
}

fs.writeFileSync(file, content);
