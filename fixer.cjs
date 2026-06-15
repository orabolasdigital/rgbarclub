const fs = require('fs');
let file = fs.readFileSync('src/pages/Location.tsx', 'utf8');
const lines = file.split('\n');

const startIdx = 361;
const endIdx = 384; 

const replacement = `                        <p className="font-barlow text-gray-300 text-sm md:text-base mb-2">Preencha os dados abaixo para verificar a disponibilidade. Você será contatado pela nossa equipe de concierge em breve.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="flex flex-col gap-2">
                              <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Nome *</label>
                              <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-rg-orange outline-none transition-colors" placeholder="Nome" autoComplete="given-name" />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Sobrenome *</label>
                              <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-rg-orange outline-none transition-colors" placeholder="Sobrenome" autoComplete="family-name" />
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="flex flex-col gap-2">
                              <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">WhatsApp (com DDD) *</label>
                              <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-rg-orange outline-none transition-colors" placeholder="(11) 90000-0000" autoComplete="tel" />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">E-mail *</label>
                              <input type="email" name="email" value={formData.email} onChange={handleInputChange} required className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-rg-orange outline-none transition-colors" placeholder="seu@email.com" autoComplete="email" />
                           </div>
                        </div>`;

lines.splice(startIdx, endIdx - startIdx + 1, replacement);
fs.writeFileSync('src/pages/Location.tsx', lines.join('\n'));
