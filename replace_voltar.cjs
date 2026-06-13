const fs = require('fs');
const files = [
  'src/components/admin/AdminVoucherConfig.tsx',
  'src/components/admin/automations/AutomationsFlowEditor.tsx',
  'src/components/admin/AdminAcessosConfig.tsx',
  'src/components/admin/AdminTrackingConfig.tsx'
];

for(const f of files) {
   let text = fs.readFileSync(f, 'utf8');
   text = text.replace(/<button onClick={onBack} className="[^"]*".*?\/button>/g, `<button onClick={onBack} className="border-2 border-[#ff4d00] text-[#ff4d00] bg-black hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold"><i className="ph ph-arrow-left text-xl"></i> Voltar ao Painel</button>`);
   fs.writeFileSync(f, text);
}
