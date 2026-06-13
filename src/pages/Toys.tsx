import React, { useState } from 'react';
import { 
  Link, 
  GameController, 
  TShirt, 
  ShieldCheck, 
  Storefront, 
  Plus, 
  Check,
  WhatsappLogo
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { useWhatsApp } from '../hooks/useWhatsApp';

const CATALOG = [
  { id: 'd1', cat: 'dominacao', name: 'Chicotes, Floggers e Cordas', price: 20, icon: <Link size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'b1', cat: 'brinquedos', name: 'Dildos médios e Plugs', price: 30, icon: <GameController size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'b2', cat: 'brinquedos', name: 'Dildos grandes (espessuras variadas)', price: 40, icon: <GameController size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v1', cat: 'vestuario', name: 'Quepes, Luvas e Vendas', price: 20, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v2', cat: 'vestuario', name: 'Coletes de Couro', price: 30, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v3', cat: 'vestuario', name: 'Harness ou Jockstrap', price: 30, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v4', cat: 'vestuario', name: 'Botas de Couro e Militar', price: 30, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v5', cat: 'vestuario', name: 'Calças de Couro', price: 40, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> },
  { id: 'v6', cat: 'vestuario', name: 'Jaquetas de Couro', price: 40, icon: <TShirt size={32} weight="duotone" className="text-rg-orange" /> }
];

export function Toys() {
  const [selectedItems, setSelectedItems] = useState<typeof CATALOG>([]);
  const [userName, setUserName] = useState('');
  const { config } = useWhatsApp();

  const toggleItem = (id: string) => {
    const isSelected = selectedItems.find(i => i.id === id);
    if (isSelected) {
      setSelectedItems(selectedItems.filter(i => i.id !== id));
    } else {
      const item = CATALOG.find(i => i.id === id);
      if (item) setSelectedItems([...selectedItems, item]);
    }
  };

  const total = selectedItems.reduce((acc, curr) => acc + curr.price, 0);

  const handleWhatsApp = () => {
    if (!userName.trim()) {
      alert("Por favor, preencha o seu nome.");
      return;
    }
    if (selectedItems.length === 0) {
      alert("Selecione pelo menos 1 item.");
      return;
    }
    
    let itemsStr = "";
    selectedItems.forEach(item => {
        itemsStr += `\n👉 ${item.name} (R$ ${item.price})`;
    });

    let msg = config.msgAcessorios || "Oi Rick,\nGostaria de consultar os seguintes acessórios:\n\n- Nome: {nome}\n- Itens: {itens}";
    msg = msg.replace(/{itens}/gi, itemsStr);
    msg = msg.replace(/{nome}/gi, userName);
    
    const wppNum = (config.centralNumber || '5511925256659').replace(/\D/g, '');
    window.open(`https://wa.me/${wppNum}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const renderGrid = (category: string) => {
    const items = CATALOG.filter(i => i.cat === category);
    return (
      <div className={`grid grid-cols-2 ${category === 'vestuario' ? 'md:grid-cols-2 lg:grid-cols-3' : 'lg:grid-cols-2'} gap-2 md:gap-4`}>
        {items.map(item => {
          const isSelected = selectedItems.find(i => i.id === item.id);
          return (
            <div 
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className={`flex flex-col items-center text-center p-2 md:p-4 transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] cursor-pointer
                ${isSelected 
                  ? 'bg-rg-orange/5 border border-rg-orange shadow-[0_0_15px_rgba(255,77,0,0.2)]' 
                  : 'bg-rg-card border border-white/10 hover:border-rg-orange'
                }`}
            >
              <div className="hidden md:flex w-12 h-12 rounded-none border border-white/10 items-center justify-center mb-3">
                  {item.icon}
              </div>
              <div className="w-full flex flex-col flex-grow items-center justify-center">
                  <h4 className="font-alfa text-white uppercase text-[10px] md:text-sm lg:text-lg leading-tight md:mb-2 text-center break-words">{item.name}</h4>
                  <p className="font-barlow text-rg-orange text-sm md:text-xl font-bold md:mb-3 uppercase">R$ {item.price}</p>
              </div>
              <div className="w-full py-1.5 md:py-2 mt-2 border border-white/10 text-[9px] md:text-xs font-oswald uppercase tracking-wider text-rg-muted flex justify-center items-center transition-colors">
                  {isSelected ? (
                    <span className="text-rg-orange flex items-center justify-center"><Check className="mr-1 w-3 h-3 md:w-auto md:h-auto" /> Selecionado</span>
                  ) : (
                    <span className="flex items-center justify-center"><Plus className="mr-1 w-3 h-3 md:w-auto md:h-auto" /> Selecionar</span>
                  )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
      {/* CATÁLOGO INTERATIVO */}
      <section className="w-full relative z-30">
          <div className="w-full flex flex-col items-center">
              
              <div className="text-center mb-6 hidden md:block">
                  <h2 className="font-oswald text-3xl md:text-4xl text-white uppercase flex items-center justify-center gap-3">
                      <Storefront size={40} className="text-rg-orange" /> Acervo Disponível
                  </h2>
              </div>

              {/* BARRA FIXA (STICKY): CARRINHO E WHATSAPP */}
              <div className="sticky top-20 z-50 bg-rg-card border-y border-rg-orange p-4 mb-10 shadow-[0_10px_30px_rgba(0,0,0,0.8)] w-full">
                  <div className="flex flex-col gap-3">
                      <p className="font-barlow text-rg-muted text-center text-sm md:text-base uppercase tracking-wide">
                          Você pode adicionar os itens para consulta e enviar para o nosso WhatsApp.
                      </p>
                      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                          <div className="flex-1 w-full">
                              <p className="font-oswald text-white uppercase tracking-wide flex justify-between items-center mb-2">
                                  <span>Itens Selecionados: <span className="text-rg-orange font-bold">{selectedItems.length}</span></span>
                                  <span className="text-rg-muted text-sm border px-2 py-1 border-white/20">Total: R$ {total}</span>
                              </p>
                              <input 
                                type="text" 
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                placeholder="Qual o seu nome?" 
                                className="bg-rg-black border border-white/20 text-white font-barlow text-base md:text-lg p-2.5 w-full focus:border-rg-orange outline-none transition-colors" 
                              />
                          </div>
                          <div className="flex-shrink-0 w-full md:w-auto mt-3 md:mt-0 flex justify-center items-center">
                              <button 
                                onClick={handleWhatsApp} 
                                className="font-oswald font-bold uppercase tracking-widest bg-transparent border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-black transition-colors px-6 py-3 w-full md:w-auto flex items-center justify-center gap-2"
                              >
                                  <WhatsappLogo size={24} weight="fill" /> Consultar WhatsApp
                              </button>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Categoria 1: Dominação e Brinquedos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 w-full">
                  <div>
                      <h3 className="font-oswald text-2xl text-rg-orange border-b border-white/10 pb-2 mb-6 uppercase flex items-center justify-center md:justify-start">
                          <Link size={32} className="mr-3 hidden md:block" /> Dominação e Submissão
                      </h3>
                      {renderGrid('dominacao')}
                  </div>

                  <div>
                      <h3 className="font-oswald text-2xl text-rg-orange border-b border-white/10 pb-2 mb-6 uppercase flex items-center justify-center md:justify-start">
                          <GameController size={32} className="mr-3 hidden md:block" /> Brinquedos Eróticos
                      </h3>
                      {renderGrid('brinquedos')}
                  </div>
              </div>

              {/* Categoria 3: Vestuário */}
              <div className="mb-10 w-full">
                  <h3 className="font-oswald text-2xl text-rg-orange border-b border-white/10 pb-2 mb-6 uppercase flex items-center justify-center md:justify-start">
                      <TShirt size={32} className="mr-3 hidden md:block" /> Vestuário Fetichista
                  </h3>
                  {renderGrid('vestuario')}
                  <p className="font-barlow text-rg-muted mt-4 text-xs md:text-sm text-center uppercase tracking-wider">
                      Importante: O vestuário não possui todas as numerações. A disponibilidade de tamanho é verificada no dia no Clube.
                  </p>
              </div>
          </div>
      </section>

      {/* SEGURANÇA E HIGIENIZAÇÃO */}
      <section className="py-16 px-4 bg-rg-black w-full border-t border-white/10">
          <div className="max-w-4xl mx-auto w-full">
              <h2 className="font-alfa text-3xl md:text-4xl text-white uppercase mb-8 flex flex-col md:flex-row items-center justify-center md:justify-center text-center">
                  <ShieldCheck className="text-rg-orange md:mr-3 mb-2 md:mb-0" size={40} /> Segurança & Higiene
              </h2>
              <ul className="space-y-6 font-barlow text-base md:text-lg text-gray-300">
                  <li className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-4">
                      <Check className="text-rg-orange shrink-0 mt-1" size={24} weight="bold" />
                      <p>Após cada uso, todos os brinquedos são lavados, desinfetados e esterilizados pela nossa equipe, garantindo total segurança para o próximo usuário.</p>
                  </li>
                  <li className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-4">
                      <Check className="text-rg-orange shrink-0 mt-1" size={24} weight="bold" />
                      <p>As peças de couro são tratadas regularmente com produtos específicos para hidratar, polir e manter a qualidade original e o cheiro característico.</p>
                  </li>
                  <li className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-4">
                      <Check className="text-rg-orange shrink-0 mt-1" size={24} weight="bold" />
                      <p>Nossa equipe no balcão e no lounge está sempre disponível para orientações de uso durante o evento.</p>
                  </li>
              </ul>
              
              <div className="mt-10 bg-rg-card border border-rg-orange/20 p-6 flex flex-col items-center text-center">
                  <p className="font-oswald text-rg-orange uppercase tracking-wide flex items-center justify-center mb-3">
                      <span className="font-bold">Regra da Casa</span>
                  </p>
                  <p className="font-barlow text-gray-400 text-sm md:text-base max-w-3xl uppercase tracking-wider">
                      Os acessórios e brinquedos locados devem ser usados <strong>APENAS</strong> dentro do clube. Não é permitido levá-los para casa. A não devolução resultará em multa e medidas de cobrança do valor integral do objeto.
                  </p>
              </div>
          </div>
      </section>

      {/* BAZAR: TROCA TROCA LEATHER */}
      <section className="py-16 px-4 w-full bg-gradient-to-b from-[#a855f7]/5 to-black border-y border-[#a855f7]/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-[#a855f7]/10 animate-pulse mix-blend-overlay"></div>
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-12 items-center relative z-10">
              <div className="w-full md:w-5/12 bg-transparent shadow-[0_0_30px_rgba(168,85,247,0.3)] border border-[#a855f7]/30">
                  <img src="https://static.wixstatic.com/media/02c8e0_3ab4f14dd1874dfd9942448a6a7972d9~mv2.png" alt="All Leather" className="w-full h-auto grayscale hover:grayscale-0 transition-all duration-500" />
              </div>
              <div className="w-full md:w-7/12 flex flex-col items-center md:items-start text-center md:text-left">
                  <div className="mb-4">
                      <span className="inline-block px-3 py-1 bg-black border border-[#a855f7] text-[#a855f7] font-oswald text-[10px] md:text-sm tracking-widest uppercase">3ª Sexta do Mês</span>
                  </div>
                  <h2 className="font-alfa text-3xl md:text-4xl lg:text-5xl text-white uppercase mb-4 leading-tight">
                      Troca-Troca Leather <br/><span className="text-[#a855f7] drop-shadow-[0_0_15px_rgba(168,85,247,0.5)] leading-tight">O Bazar Oficial</span>
                  </h2>
                  <p className="font-barlow text-base md:text-lg text-gray-300 mb-4 uppercase tracking-wider leading-relaxed">
                      Toda 3ª sexta-feira do mês, durante o evento <strong className="text-white">ALL LEATHER</strong>, o RG Bar Club abre espaço para a troca, a renovação e o fortalecimento da comunidade com o nosso bazar oficial de acessórios e vestimentas.
                  </p>
                  <p className="font-barlow text-base md:text-lg text-gray-300 mb-8 uppercase tracking-wider leading-relaxed">
                      O bar se transforma em um espaço de negócios, trocas e descobertas. A noite é perfeita para quem quer trocar aquele acessório que não usa mais, vender uma peça antiga, barganhar com o clube ou até deixar produtos consignados.
                  </p>
                  <Button href="/agenda" variant="secondary" className="w-full md:w-auto" style={{borderColor: '#a855f7', color: '#a855f7'}}>
                      Ver Agenda All Leather
                  </Button>
              </div>
          </div>
      </section>
      </div>
    </div>
  );
}

