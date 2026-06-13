const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminDashboard.tsx', 'utf8');

const replacement = `          <div className="space-y-12">
             {/* OPERAÇÕES */}
             <div>
               <h2 className="font-alfa text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">Operações</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <a href="/pdv" className="bg-black border border-[#ff4d00]/50 p-6 rounded-lg flex flex-col items-center justify-center gap-4 hover:border-[#ff4d00] hover:bg-[#ff4d00]/5 transition-all group shadow-[0_0_15px_rgba(255,77,0,0.15)] text-center h-full">
                   <div className="w-16 h-16 rounded-full bg-[#ff4d00]/10 flex items-center justify-center text-[#ff4d00] group-hover:scale-110 transition-transform">
                     <i className="ph ph-monitor text-3xl"></i>
                   </div>
                   <div>
                     <h3 className="font-alfa text-xl text-[#ff4d00] mb-2 group-hover:text-[#ff4d00] transition-colors">Sistema PDV / Caixa</h3>
                     <p className="font-barlow text-sm text-gray-400">Controle de entrada, comandas, armários, bar e fechamentos.</p>
                   </div>
                 </a>
                 <button onClick={() => setActiveTab('crm')} className="bg-black border border-blue-500/50 p-6 rounded-lg flex flex-col items-center justify-center gap-4 hover:border-blue-500 hover:bg-blue-500/5 transition-all group shadow-[0_0_15px_rgba(59,130,246,0.15)] text-center h-full">
                   <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                     <i className="ph ph-users text-3xl"></i>
                   </div>
                   <div>
                     <h3 className="font-alfa text-xl text-blue-500 mb-2 group-hover:text-blue-500 transition-colors">Cadastros</h3>
                     <p className="font-barlow text-sm text-gray-400">Visualizar e gerenciar cadastros, tags e histórico.</p>
                   </div>
                 </button>
                 <button onClick={() => setActiveTab('emailConfig')} className="bg-black border border-emerald-500/50 p-6 rounded-lg flex flex-col items-center justify-center gap-4 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all group shadow-[0_0_15px_rgba(16,185,129,0.15)] text-center h-full">
                   <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                     <i className="ph ph-envelope text-3xl"></i>
                   </div>
                   <div>
                     <h3 className="font-alfa text-xl text-emerald-500 mb-2 group-hover:text-emerald-500 transition-colors">Automações</h3>
                     <p className="font-barlow text-sm text-gray-400">Edite fluxos de automações e e-mails.</p>
                   </div>
                 </button>
               </div>
             </div>

             {/* SERVIÇOS */}
             <div>
               <h2 className="font-alfa text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">Serviços</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <AdminCard onClick={() => setActiveTab('events')} title="EVENTOS" icon="calendar-blank" color="#44cd14" description="Gerencie a programação do clube." />
                 <AdminCard onClick={() => setActiveTab('locationConfig')} title="LOCAÇÃO" icon="map-pin" color="#8b5cf6" description="Configuração de reservas, parcerias e gravação." />
                 <AdminCard onClick={() => setActiveTab('menuItems')} title="CARDÁPIO" icon="fork-knife" color="#f59e0b" description="Atualize opções do cardápio." />
                 <AdminCard onClick={() => setActiveTab('combos')} title="COMBOS" icon="beer-bottle" color="#38bdf8" description="Gerencie combos promocionais." />
                 <AdminCard onClick={() => setActiveTab('accessories')} title="ACESSÓRIOS" icon="fire" color="#ff4d00" description="Atualize o acervo de acessórios." />
                 <AdminCard onClick={() => setActiveTab('storeConfig')} title="LOJA" icon="t-shirt" color="#594aa1" description="Gerencie as peças e produtos vendidos." />
               </div>
             </div>

             {/* CONFIGURAÇÕES */}
             <div className="mt-12">
               <h2 className="font-alfa text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">Configurações</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <AdminCard onClick={() => setActiveTab('voucherConfig')} title="MENSAGENS" icon="chats-circle" color="#eab308" description="WhatsApp, Voucher, Tags e Número Central." />
                 <AdminCard onClick={() => setActiveTab('shippingConfig')} title="FRETE" icon="truck" color="#ec4899" description="Configure Correios e Entrega no local." />
                 <AdminCard onClick={() => setActiveTab('mercadopago')} title="PAGAMENTO" icon="credit-card" color="#0ea5e9" description="Configurar chaves do Mercado Pago e Taxas." />
                 <AdminCard onClick={() => setActiveTab('trackingConfig')} title="VINCULAÇÕES" icon="trend-up" color="#14b8a6" description="Google Analytics, Meta, TikTok e Catálogos XML." />
                 <AdminCard onClick={() => setActiveTab('media')} title="DRIVE" icon="hard-drives" color="#8b5cf6" description="Banco de Imagens, Vídeos e Arquivos." />
                 <AdminCard onClick={() => setActiveTab('acessos')} title="ACESSOS" icon="users-three" color="#f43f5e" description="Gerenciar logins, senhas e níveis de permissão." />
               </div>
             </div>

             {/* PÁGINAS */}
             <div className="mt-12">
               <h2 className="font-alfa text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">Páginas</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <AdminCard onClick={() => setActiveTab('homeConfig')} title="INÍCIO" icon="house" color="#ff4d00" description="Textos, botões e grade da tela inicial." />
                 <AdminCard onClick={() => setActiveTab('sobreConfig')} title="SOBRE" icon="info" color="#10b981" description="SEO, Imagens e Textos da página sobre." />
                 <AdminCard onClick={() => setActiveTab('galleryConfig')} title="GALERIA" icon="images" color="#a855f7" description="Gerencie Categorias, Fotos e Mídias." />
                 <AdminCard onClick={() => setActiveTab('eventDetailsConfig')} title="AGENDA" icon="calendar-star" color="#3b82f6" description="Avisos, Estrutura e Restrições de eventos." />
                 <AdminCard onClick={() => setActiveTab('guides')} title="BLOG" icon="article" color="#ef4444" description="Publique e edite conteúdos do blog." />
                 <AdminCard onClick={() => setActiveTab('rules')} title="REGRAS" icon="shield-check" color="#6366f1" description="Adicione ou remova regras do clube." />
                 <AdminCard onClick={() => setActiveTab('compras')} title="POLÍTICAS" icon="ticket" color="#f59e0b" description="Configurar textos da página de compras e reservas." />
                 <AdminCard onClick={() => setActiveTab('termos')} title="TERMOS" icon="file-text" color="#14b8a6" description="Alterar e corrigir os textos legais." />
                 
                 <div className="bg-[#0A0A0A] rounded-lg border border-white/5 hover:border-[#ff4d00]/50 p-6 flex flex-col justify-start transition-colors group">
                    <div className="flex items-start gap-4 h-full">
                       <div className="w-12 h-12 bg-[#ff4d00]/10 text-[#ff4d00] flex items-center justify-center rounded-sm shrink-0 border border-[#ff4d00]/20">
                          <i className="ph ph-plus-circle text-2xl"></i>
                       </div>
                       <div>
                         <h3 className="font-alfa text-lg uppercase tracking-tight text-white mb-1 group-hover:text-[#ff4d00] transition-colors">Mais Páginas</h3>
                         <a href="https://wa.me/5511980295452?text=Olá, desejo solicitar novas páginas para o meu sistema." target="_blank" rel="noopener noreferrer" className="font-barlow text-sm text-gray-500 hover:text-[#ff4d00] underline decoration-current underline-offset-4 leading-tight">
                           Solicite páginas exclusivas pelo Suporte.
                         </a>
                       </div>
                    </div>
                 </div>
               </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminCard({ title, icon, color, description, onClick }: { title: string, icon: string, color: string, description: string, onClick: () => void }) {
  return (
    <div onClick={onClick} className="bg-[#0A0A0A] rounded-lg border border-white/5 hover:border-white/20 p-6 flex items-start gap-4 transition-colors cursor-pointer group hover:-translate-y-1 duration-300">
      <div className="w-12 h-12 flex items-center justify-center rounded shrink-0 border border-white/10 group-hover:border-transparent transition-colors" style={{ backgroundColor: \`\${color}15\`, color: color }}>
         <i className={\`ph ph-\${icon} text-2xl\`}></i>
      </div>
      <div>
        <h3 className="font-alfa text-lg uppercase tracking-tight text-white mb-1 group-hover:text-white transition-colors">{title}</h3>
        <p className="font-barlow text-sm text-gray-500 leading-tight">{description}</p>
      </div>
    </div>
  );
}`;

code = code.replace(/<div className="space-y-12">[\s\S]*\}?/, replacement);
fs.writeFileSync('src/pages/AdminDashboard.tsx', code);
