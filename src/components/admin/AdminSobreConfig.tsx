import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';

export function AdminSobreConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    seoTitle: 'Sobre | RG Bar Club',
    seoDescription: 'Conheça o RG Bar Club, reconhecido por unir liberdade, discrição e uma cena fetichista consolidada em São Paulo.',
    seoKeywords: 'clube masculino, rg bar club, fetiche',
    introText1: 'O RG Bar Club é um clube masculino voltado a homens cis e homens trans que se relacionam com homens, reconhecido por unir LIBERDADE, DESCRIÇÃO E UMA CENA FETICHISTA consolidada em São Paulo.',
    introText2: 'Mais do que um endereço, construímos ao longo do tempo uma trajetória marcada por fraternidade, respeito aos limites de cada um e um compromisso permanente com o CONSENTIMENTO.',
    historyTitle: 'NOSSA HISTÓRIA',
    historyText: 'Sua história começou nos anos 90, quando encontros privados reuniam homens em busca de um ambiente reservado, sem julgamentos e com liberdade para viver a noite do próprio jeito. O que nasceu de forma discreta cresceu com força entre frequentadores que buscavam um espaço masculino, naturista e seguro.\n\nEm ABRIL DE 1999, o RG deu um passo definitivo e passou a ocupar seu primeiro espaço físico oficial, na Rua Rio Grande (por isso RG), na Vila Mariana. Funcionava no número 31 e, entre 2002 e 2003, transferiu-se para o prédio ao lado, no número 33, endereço que se tornou sua sede definitiva.\n\nCuriosamente, embora a origem seja em abril, nosso aniversário costuma ser celebrado em meados de junho, em sintonia com o aniversário de ANDERSON GOMES, proprietário e figura central na trajetória da casa.',
    historyImage: '',
    discreteTitle: 'DISCRETO POR FORA, MARCANTE POR DENTRO',
    discreteText: 'A sede funciona em um prédio amarelo discreto, com porta preta e identificação sutil pelo número. O nome do clube não aparece de forma ostensiva na fachada, preservando a proposta de sigilo. Quem conhece o RG sabe exatamente onde fica. Quem chega pela primeira vez entende logo na entrada que ali a DISCRIÇÃO NÃO É DETALHE, É PARTE DA CULTURA.\nA casa comporta até 200 pessoas em fluxo rotativo. Como um CLUBE NUDISTA E FETICHISTA, cada homem pode escolher como deseja estar (de cueca, nu ou com roupas e acessórios). A proposta é oferecer liberdade com responsabilidade para o público HSH, sempre com o consentimento em primeiro plano.',
    discreteImage: '',
    legacyTitle: 'COMUNIDADE E LEGADO',
    legacyText: 'Ao longo dos anos, o RG formou uma comunidade que combina veteranos, curiosos e novos frequentadores. O ambiente é conhecido por sua fraternidade e pelo senso de pertencimento construído entre quem frequenta a casa com regularidade.\nO RG Bar Club segue sua trajetória como um ESPAÇO SINGULAR EM SÃO PAULO, unindo história, discrição, estrutura e identidade. É um clube construído por homens e para homens. Entre as marcas da programação, o FISTING NIGHT aos sábados e outras noites temáticas ajudaram a consolidar o RG como pioneiro para diferentes expressões do fetiche.\nEssa reputação ultrapassou São Paulo e o Brasil. Hoje, o RG é reconhecido internacionalmente e recebe visitantes de diferentes países, reforçando sua posição como referência para quem busca estrutura, constância e identidade própria.',
    impactPhrase: '"AQUI, O QUE ACONTECE ENTRE HOMENS FICA ENTRE HOMENS."',
    openingDate: '1999-04-25',
    spacesTitle: 'OS ESPAÇOS',
    spaces: [
      { name: 'BAR E ÁREA SOCIAL', description: 'No 1º andar, funciona como ponto de encontro e acolhimento. É o espaço ideal para tomar uma cerveja e entrar no clima antes de circular.', image: '' },
      { name: 'LOUNGE PRIVÊ', description: 'Ainda no primeiro piso, oferece uma atmosfera mais escura e intimista, com TV, pufes de couro e uma propostas versátil.', image: '' },
      { name: 'ARENA SLING', description: 'No 2º andar, concentra o sling principal e a cruz de Santo André, compondo o ambiente associado às noites temáticas mais conhecidas.', image: '' },
      { name: 'ARENA HARD', description: 'Também no segundo piso, reúne pequena arquibancada e mobiliários criando um espaço dinâmico com circulação fluida e interação.', image: '' },
    ],
    teamTitle: 'QUEM FAZ O RG',
    teamSubtitle: 'Parte da força do RG está nas pessoas que sustentam sua história no dia a dia, consolidando o clube como referência na cena underground e especializada.',
    team: [
      { name: 'ANDERSON GOMES', role: 'PROPRIETÁRIO', description: 'Um dos frequentadores que ajudaram a transformar o antigo ponto de encontro em uma casa reconhecida nacional e internacionalmente.', image: '' },
      { name: 'MARCELO (DOGÃO)', role: 'BAR E ROTINA', description: 'Nome essencial nessa trajetória. À frente do bar, tornou-se figura querida, representando o lado acolhedor e humano do clube.', image: '' },
      { name: 'RICK GUERRA', role: 'ATENDIMENTO DIGITAL', description: 'Papel fundamental na gestão das comunidades, aproximando o clube de quem acompanha a programação antes mesmo de cruzar a porta.', image: '' }
    ]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'settings', 'sobre_config');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setFormData(prev => ({ ...prev, ...docSnap.data() }));
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'sobre_config'), formData);
      alert('Informações da Página Sobre salvas com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar configurações.');
    }
    setSaving(false);
  };

  const updateSpace = (index: number, field: string, value: string) => {
    const newSpaces = [...formData.spaces];
    newSpaces[index] = { ...newSpaces[index], [field]: value };
    setFormData({ ...formData, spaces: newSpaces });
  };

  const addSpace = () => {
    setFormData({ ...formData, spaces: [...formData.spaces, { name: '', description: '', image: '' }] });
  };

  const removeSpace = (index: number) => {
    const newSpaces = formData.spaces.filter((_, i) => i !== index);
    setFormData({ ...formData, spaces: newSpaces });
  };

  const updateTeam = (index: number, field: string, value: string) => {
    const newTeam = [...formData.team];
    newTeam[index] = { ...newTeam[index], [field]: value };
    setFormData({ ...formData, team: newTeam });
  };

  const addTeam = () => {
    setFormData({ ...formData, team: [...formData.team, { name: '', role: '', description: '', image: '' }] });
  };

  const removeTeam = (index: number) => {
    const newTeam = formData.team.filter((_, i) => i !== index);
    setFormData({ ...formData, team: newTeam });
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                  height = Math.round((height * MAX_SIZE) / width);
                  width = MAX_SIZE;
              } else {
                  width = Math.round((width * MAX_SIZE) / height);
                  height = MAX_SIZE;
              }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Erro no Canvas'));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, fieldName: string, index?: number, arrayName?: 'spaces' | 'team') => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(fieldName);
    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/${Date.now()}_${fieldName}.webp`;
      const sRef = storageRef(storage, storagePath);
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);
      
      if (arrayName && index !== undefined) {
          if (arrayName === 'spaces') {
              updateSpace(index, 'image', downloadUrl);
          } else if (arrayName === 'team') {
              updateTeam(index, 'image', downloadUrl);
          }
      } else {
          setFormData(prev => ({ ...prev, [fieldName]: downloadUrl }));
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao fazer upload da imagem.");
    } finally {
      setUploadingImage(null);
      if (event.target) event.target.value = '';
    }
  };

  if (loading) return <div className="text-[#ff4d00] font-oswald uppercase tracking-widest text-center py-10">Carregando...</div>;

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-white">
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">
             Página Sobre
           </h2>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-10">
         
         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">Configurações Gerais</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Data de Abertura (Para cálculo do Título RG BAR CLUB X ANOS)</label>
                  <input type="date" value={formData.openingDate} onChange={e => setFormData({...formData, openingDate: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Frase de Impacto (use Enter para quebrar de linha, o que estiver na 2ª linha terá a animação)</label>
                  <textarea value={formData.impactPhrase} onChange={e => setFormData({...formData, impactPhrase: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">Introdução</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto de Introdução 1</label>
                  <textarea value={formData.introText1} onChange={e => setFormData({...formData, introText1: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto de Introdução 2</label>
                  <textarea value={formData.introText2} onChange={e => setFormData({...formData, introText2: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">Nossa História</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título História</label>
                  <input type="text" value={formData.historyTitle} onChange={e => setFormData({...formData, historyTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto História</label>
                  <textarea value={formData.historyText} onChange={e => setFormData({...formData, historyText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                 <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Imagem: Nossa História (WebP)</label>
                 {formData.historyImage && (
                    <div className="mb-3 w-48 h-32 bg-black border border-white/20 p-1 flex items-center justify-center overflow-hidden">
                       <img src={formData.historyImage} alt="História" className="max-w-full max-h-full object-cover" />
                    </div>
                 )}
                 <div className="flex items-center gap-4">
                    <input type="file" accept="image/*" id="upload-history" className="hidden" onChange={(e) => handleImageUpload(e, 'historyImage')} disabled={uploadingImage !== null} />
                    <label htmlFor="upload-history" className="bg-[#292929] hover:bg-white hover:text-black border border-white/20 px-4 py-2 text-white font-oswald uppercase tracking-widest text-xs transition-colors cursor-pointer flex items-center gap-2">
                      {uploadingImage === 'historyImage' ? <><i className="ph ph-spinner animate-spin"></i> Convertendo...</> : <><i className="ph ph-upload-simple"></i> Upload Imagem</>}
                    </label>
                    <input type="text" placeholder="Ou insira a URL" value={formData.historyImage} onChange={e => setFormData({...formData, historyImage: e.target.value})} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs font-barlow focus:border-[#ff4d00] outline-none" />
                 </div>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">Discreto por Fora</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título</label>
                  <input type="text" value={formData.discreteTitle} onChange={e => setFormData({...formData, discreteTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto</label>
                  <textarea value={formData.discreteText} onChange={e => setFormData({...formData, discreteText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                 <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Imagem: Discreto por Fora (WebP)</label>
                 {formData.discreteImage && (
                    <div className="mb-3 w-48 h-32 bg-black border border-white/20 p-1 flex items-center justify-center overflow-hidden">
                       <img src={formData.discreteImage} alt="Discreto" className="max-w-full max-h-full object-cover" />
                    </div>
                 )}
                 <div className="flex items-center gap-4">
                    <input type="file" accept="image/*" id="upload-discrete" className="hidden" onChange={(e) => handleImageUpload(e, 'discreteImage')} disabled={uploadingImage !== null} />
                    <label htmlFor="upload-discrete" className="bg-[#292929] hover:bg-white hover:text-black border border-white/20 px-4 py-2 text-white font-oswald uppercase tracking-widest text-xs transition-colors cursor-pointer flex items-center gap-2">
                      {uploadingImage === 'discreteImage' ? <><i className="ph ph-spinner animate-spin"></i> Convertendo...</> : <><i className="ph ph-upload-simple"></i> Upload Imagem</>}
                    </label>
                    <input type="text" placeholder="Ou insira a URL" value={formData.discreteImage} onChange={e => setFormData({...formData, discreteImage: e.target.value})} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs font-barlow focus:border-[#ff4d00] outline-none" />
                 </div>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-widest text-[#ff4d00] mb-4">Comunidade e Legado</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título</label>
                  <input type="text" value={formData.legacyTitle} onChange={e => setFormData({...formData, legacyTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto</label>
                  <textarea value={formData.legacyText} onChange={e => setFormData({...formData, legacyText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-widest text-[#ff4d00]">Os Espaços</h3>
                <button type="button" onClick={addSpace} className="bg-[#ff4d00] text-black font-oswald uppercase text-xs px-4 py-2 hover:bg-white transition-colors">
                    + Add Espaço
                </button>
            </div>
            <div className="mb-4">
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Seção de Espaços</label>
                <input type="text" value={formData.spacesTitle} onChange={e => setFormData({...formData, spacesTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none mb-4" />
            </div>
            <div className="space-y-6">
               {formData.spaces.map((space, idx) => (
                 <div key={idx} className="bg-[#0A0A0A] border border-white/5 p-4 relative">
                   <button type="button" onClick={() => removeSpace(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-400"><i className="ph ph-trash"></i></button>
                   <div className="space-y-4 pt-2">
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Nome do Espaço</label>
                         <input type="text" value={space.name} onChange={e => updateSpace(idx, 'name', e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm" />
                      </div>
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Descrição</label>
                         <textarea value={space.description} onChange={e => updateSpace(idx, 'description', e.target.value)} className="w-full h-24 bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
                      </div>
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Imagem do Espaço (URL ou Upload)</label>
                         <div className="flex items-center gap-4">
                            <input type="file" accept="image/*" id={`upload-space-${idx}`} className="hidden" onChange={(e) => handleImageUpload(e, `space_${idx}`, idx, 'spaces')} disabled={uploadingImage !== null} />
                            <label htmlFor={`upload-space-${idx}`} className="bg-[#292929] hover:bg-white hover:text-black border border-white/20 px-3 py-2 text-white font-oswald uppercase tracking-widest text-xs transition-colors cursor-pointer flex items-center gap-2">
                              {uploadingImage === `space_${idx}` ? <><i className="ph ph-spinner animate-spin"></i> Convertendo...</> : <><i className="ph ph-upload-simple"></i> Upload</>}
                            </label>
                            <input type="text" placeholder="URL da imagem" value={space.image} onChange={e => updateSpace(idx, 'image', e.target.value)} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs font-barlow focus:border-[#ff4d00] outline-none" />
                         </div>
                         {space.image && (
                            <img src={space.image} alt={space.name} className="mt-2 h-20 w-32 object-cover border border-white/20" />
                         )}
                      </div>
                   </div>
                 </div>
               ))}
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-widest text-[#ff4d00]">Equipe</h3>
                <button type="button" onClick={addTeam} className="bg-[#ff4d00] text-black font-oswald uppercase text-xs px-4 py-2 hover:bg-white transition-colors">
                    + Add Membro
                </button>
            </div>
            <div className="mb-4 space-y-4">
                <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Seção</label>
                    <input type="text" value={formData.teamTitle} onChange={e => setFormData({...formData, teamTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
                </div>
                <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Subtítulo da Seção</label>
                    <textarea value={formData.teamSubtitle} onChange={e => setFormData({...formData, teamSubtitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
                </div>
            </div>
            <div className="space-y-6">
               {formData.team.map((member, idx) => (
                 <div key={idx} className="bg-[#0A0A0A] border border-white/5 p-4 relative">
                   <button type="button" onClick={() => removeTeam(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-400"><i className="ph ph-trash"></i></button>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Nome</label>
                         <input type="text" value={member.name} onChange={e => updateTeam(idx, 'name', e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm" />
                      </div>
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Função / Cargo</label>
                         <input type="text" value={member.role} onChange={e => updateTeam(idx, 'role', e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm" />
                      </div>
                      <div className="md:col-span-2">
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Descrição Curta</label>
                         <textarea value={member.description} onChange={e => updateTeam(idx, 'description', e.target.value)} className="w-full h-20 bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
                      </div>
                      <div className="md:col-span-2">
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Imagem do Membro (URL ou Upload)</label>
                         <div className="flex items-center gap-4">
                            <input type="file" accept="image/*" id={`upload-team-${idx}`} className="hidden" onChange={(e) => handleImageUpload(e, `team_${idx}`, idx, 'team')} disabled={uploadingImage !== null} />
                            <label htmlFor={`upload-team-${idx}`} className="bg-[#292929] hover:bg-white hover:text-black border border-white/20 px-3 py-2 text-white font-oswald uppercase tracking-widest text-xs transition-colors cursor-pointer flex items-center gap-2">
                              {uploadingImage === `team_${idx}` ? <><i className="ph ph-spinner animate-spin"></i> Convertendo...</> : <><i className="ph ph-upload-simple"></i> Upload</>}
                            </label>
                            <input type="text" placeholder="URL da imagem" value={member.image} onChange={e => updateTeam(idx, 'image', e.target.value)} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs font-barlow focus:border-[#ff4d00] outline-none" />
                         </div>
                         {member.image && (
                            <img src={member.image} alt={member.name} className="mt-2 h-24 w-24 object-cover rounded-sm border border-white/20" />
                         )}
                      </div>
                   </div>
                 </div>
               ))}
            </div>
         </section>

         <button type="submit" disabled={saving} className="w-full bg-[#ff4d00] text-black font-oswald md:font-alfa font-bold uppercase tracking-widest py-4 hover:bg-white transition-colors disabled:opacity-50 mt-8 flex justify-center items-center gap-2">
           {saving ? <><i className="ph ph-spinner animate-spin"></i> SALVANDO...</> : <><i className="ph ph-floppy-disk"></i> SALVAR PÁGINA SOBRE</>}
         </button>
      </form>
    </div>
  );
}
