import React from 'react';

export function AutomationsDashboard() {
  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Fluxos Ativos" value="24" icon="check-circle" color="text-green-500" />
        <StatCard title="Fluxos Pausados" value="3" icon="pause-circle" color="text-yellow-500" />
        <StatCard title="E-mails Hoje" value="142" icon="envelope-simple" color="text-rg-orange" />
        <StatCard title="Limite Diário Usado" value="28%" icon="gauge" color="text-blue-500" />
        <StatCard title="Na Fila" value="15" icon="hourglass-high" color="text-purple-500" />
        <StatCard title="Enviados c/ Sucesso" value="1.240" icon="paper-plane-tilt" color="text-emerald-500" />
        <StatCard title="Erros de Envio" value="2" icon="warning-circle" color="text-red-500" />
        <StatCard title="Taxa de Abertura" value="42%" icon="eye" color="text-indigo-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-[#0A0A0A] border border-white/10 p-6">
          <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Últimos Envios</h3>
          <div className="space-y-3">
            {[1,2,3,4].map(i => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-white/5">
                <div>
                  <p className="text-white text-sm">Resumo de Compra #{1000 + i}</p>
                  <p className="text-gray-500 text-xs">joao.silva{i}@email.com</p>
                </div>
                <span className="text-green-500 text-xs">Enviado hoje 12:{i}0</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0A0A0A] border border-white/10 p-6">
          <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Próximos Agendados</h3>
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-white/5">
                <div>
                  <p className="text-white text-sm">Aviso de Evento Começando</p>
                  <p className="text-gray-500 text-xs">Abertura: Sexta Eletrônica</p>
                </div>
                <span className="text-rg-orange text-xs">Hoje 22:00</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string, icon: string, color: string }) {
  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-4 shrink-0 flex items-center gap-4">
      <div className={`w-12 h-12 rounded bg-white/5 flex items-center justify-center ${color}`}>
        <i className={`ph ph-${icon} text-2xl`}></i>
      </div>
      <div>
        <h4 className="text-gray-500 text-xs uppercase font-oswald tracking-widest">{title}</h4>
        <p className="text-2xl font-oswald md:font-alfa font-bold text-white mt-1">{value}</p>
      </div>
    </div>
  );
}
