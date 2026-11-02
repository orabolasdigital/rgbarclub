import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';

export interface GalleryItem {
  image: string; // The thumbnail/image to display
  label: string; // The label/caption
  link?: string; // Optional external link to open when clicked
}

export interface GalleryCategory {
  title: string;
  items: GalleryItem[];
}

export interface LocationBannerConfig {
  title: string;
  text: string;
  buttonText: string;
  image?: string;
}

export function AdminGalleryConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [locationBanner, setLocationBanner] = useState<LocationBannerConfig>({
    title: 'Locação para produções e conteúdos.',
    text: 'O cenário perfeito para criadores de conteúdo. Atmosfera underground autêntica, liberdade total e privacidade para as suas gravações.',
    buttonText: 'FAÇA SUA RESERVA',
  });
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'settings', 'gallery_config');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.categories) {
           const excludeTerms = ["xvideos", "x vídeos", "x videos", "twitter", "instagram", "facebook", "do x", "rg no x", "x e "];
           const filtered = (data.categories as GalleryCategory[]).filter(cat => {
              const titleLow = cat.title.toLowerCase();
              return !excludeTerms.some(term => titleLow.includes(term));
           });
           setCategories(filtered);
        }
        if (data.locationBanner) {
           setLocationBanner(data.locationBanner);
        }
        setFormData({
           seoTitle: data.seoTitle || '',
           seoDescription: data.seoDescription || '',
           seoKeywords: data.seoKeywords || '',
           seoImage: data.seoImage || '',
           ogTitle: data.ogTitle || '',
           ogDescription: data.ogDescription || ''
        });
      } else {
        // Initialize with default categories if missing
        setCategories([
          { title: 'Entrada', items: [
              { image: '/images/@rgbarclub-sobre-fachada.webp', label: 'fachada do clube' },
              { image: '/images/@rgbarclub-geral-22d67b31907e4feea645409b7d37dfad.webp', label: 'escada de entrada' },
              { image: '/images/@rgbarclub-sobre-entrada-antigo.webp', label: 'entrada do clube' }
          ]},
          { title: 'Recepção', items: [
              { image: '/images/@rgbarclub-geral-1c69752008da4d7881259c144517fb82.webp', label: 'decoração da administração' },
              { image: '/images/@rgbarclub-geral-2fb0db76e43c4895a48a66a2f3b5aa6e.webp', label: 'recepção' }
          ]},
          { title: 'Bar', items: [
              { image: '/images/@rgbarclub-sobre-barsocial-antigo.webp', label: 'área do bar' },
              { image: '/images/@rgbarclub-geral-f70e5063e9574623809c17e7a49c4e92.webp', label: 'área social do bar' },
              { image: '/images/@rgbarclub-geral-315abb343fa74b1dae3922ea8364d6af.webp', label: 'vista principal da entrada' },
              { image: '/images/@rgbarclub-geral-e7eb3078b2d041faba89daa0d351651a.webp', label: 'escadaria piso superior' },
              { image: '/images/@rgbarclub-geral-92e66290349d407f8d4ba326b0c5e04e.webp', label: 'vista da entrada do bar' }
          ]},
          { title: 'Vestiário', items: [
              { image: '/images/@rgbarclub-sobre-vestiario.webp', label: 'vestiário e recepção' },
              { image: '/images/@rgbarclub-geral-c1dc31f8a5cd48d49a97aaac728d32ee.webp', label: 'vestiário' },
              { image: '/images/@rgbarclub-geral-3dd7a81441244449a9e1efb26e04fa24.webp', label: 'corredor do vestiário' },
              { image: '/images/@rgbarclub-geral-cc4448f0f0254220a067c24641fce24c.webp', label: 'corredor vestiário' }
          ]},
          { title: 'Banheiros e banho', items: [
              { image: '/images/@rgbarclub-geral-860daff2482b418891f302941530b922.webp', label: 'mictório térreo' },
              { image: '/images/@rgbarclub-geral-d637af708a2e4f11bf109c4918a49420.webp', label: 'mictório térreo' },
              { image: '/images/@rgbarclub-sobre-banho.webp', label: 'área de banho' }
          ]},
          { title: 'Fumódromo', items: [
              { image: '/drive/Gallery/d67fd8e16aa64dcf896bce8673dbafa3.webp', label: 'fumódromo' },
              { image: '/drive/Gallery/104389c1e58b41a2a07cade755dd9126.webp', label: 'mictório aberto térreo' }
          ]},
          { title: 'Arena Hard', items: [
              { image: '/drive/Gallery/0e82c4232b4d48bc998c61ba880452a1.webp', label: 'arena mural' },
              { image: '/drive/Gallery/3011c3c7d9b8473382dd70ca4d031d9e.webp', label: 'arquibancada' },
              { image: '/drive/Gallery/5be76fb4f64c4e5b93544775b7bcae2c.webp', label: 'glory hole' },
              { image: '/drive/Gallery/1f886ed12ad44899a8cae02545780faa.webp', label: 'maca de tortura' },
              { image: '/drive/Gallery/c6519a5f7615441dbcdf1bea3ef1de2f.webp', label: 'pufes hard' },
              { image: '/drive/Gallery/dc249d11226f42909527b4a06ef24328.webp', label: 'pufes hard' }
          ]},
          { title: 'Arena Sling', items: [
              { image: '/drive/Gallery/aab9a0ac7cee49f9871f231f7d1963c0.webp', label: 'banco fist' },
              { image: '/drive/Gallery/46ccb5b37e894dfcb2fe3780c4e89daf.webp', label: 'sling fist' },
              { image: '/drive/Gallery/13129f3ee51543ca8cdc823611a952e3.webp', label: 'arena fist' },
              { image: '/drive/Gallery/d0d66f490157441fbcca589f3af59500.webp', label: 'sling fist' },
              { image: '/drive/Gallery/0ca00bc2a3c74746a6e0067fe9fdcf86.webp', label: 'cruz de santo antonio' }
          ]},
          { title: 'Corredor PIS', items: [
              { image: '/drive/Gallery/e6ce056eb2e4436ebc1e75ce08a02cd3.webp', label: 'corredor piss' },
              { image: '/drive/Gallery/9e336cc9de3c4af59b0745fb3d9aedbf.webp', label: 'grade arena sling' },
              { image: '/drive/Gallery/1d58054e22a448209812c26c2ce32e4b.webp', label: 'mictório andar superior' }
          ]},
          { title: 'Corredor GRIDE', items: [
              { image: '/drive/Gallery/d9ef7ebad6824d78aa37470068e725db.webp', label: 'corredor superior gaiola' },
              { image: '/drive/Gallery/3e9646fd5e484b26af84b63b189a6dad.webp', label: 'corredor gaiola' },
              { image: '/drive/Gallery/267d974c9b5249eb928728c125c0f4e1.webp', label: 'corredor gaiola' },
              { image: '/drive/Gallery/c3fa0fe030f94e5fa04b754eecd3221e.webp', label: 'cavalete blind' },
              { image: '/drive/Gallery/a7410c7cc14b4aed8c3c7a3a9427b16f.webp', label: 'arena tortura' },
              { image: '/drive/Gallery/7015e4ae42cc4c1f8039f7e03f43080a.webp', label: 'escada andar superior' },
              { image: '/drive/Gallery/c30174535e184b948c2e19308f081809.webp', label: 'vista principal da escada superior' }
          ]},
          { title: 'Lounge Privê', items: [
              { image: '/drive/Gallery/baec63469d9944b18e3b186e895a8355.webp', label: 'lounge prive' },
              { image: '/drive/Gallery/5c544a4128a24e0d8da7194afd87f6d8.webp', label: 'lounge prive' },
              { image: '/drive/Gallery/89dc26bbe478438dbd4c5b3d99af5a1a.webp', label: 'lounge prive' },
              { image: '/drive/Gallery/d551d79cf2a54c72b618fa70b6e4196c.webp', label: 'arquibancada do lounge' },
              { image: '/drive/Gallery/3debce5cf89d44e4aa8fa9f9d962ac27.webp', label: 'camão lounge prive' }
          ]},
          { title: 'Produções do X Vídeos do RG', items: [
              { label: 'Vídeo 1', image: '', link: 'https://www.xvideos.com/video.hbtioao073d/perdido_na_zona_xxx' },
              { label: 'Vídeo 2', image: '', link: 'https://www.xvideos.com/video.hcdmdohe579/um_nerd_na_zona_xxx' },
              { label: 'Vídeo 3', image: '', link: 'https://www.xvideos.com/video.kucocmb21d1/danilo_prates_encontra_novinho_nerd_na_zona_e_faz_ele_chupar_seu_pau' },
              { label: 'Vídeo 4', image: '', link: 'https://www.xvideos.com/video.hfkhkhme4a5/o_peao_e_o_chefe_de_seguranca' },
              { label: 'Vídeo 5', image: '', link: 'https://www.xvideos.com/video.kouleuva837/dominic_e_junio_fodendo_no_meio_da_zona' },
              { label: 'Vídeo 6', image: '', link: 'https://www.xvideos.com/video.kucocbkb1db/felipe_escorpiao_sendo_chupado_por_j._colaco_no_rg_bar' },
              { label: 'Vídeo 7', image: '', link: 'https://www.xvideos.com/video.idokdib4b09/felipe_escorpiao_num_sexo_gay_solo_muito_quente' },
              { label: 'Vídeo 8', image: '', link: 'https://www.xvideos.com/video.hmbivko538b/na_zona_xxx' },
              { label: 'Vídeo 9', image: '', link: 'https://www.xvideos.com/video.hofavhk4fa1/sexo_gay_com_bdsm_e_sacanagens_entre_um_macho_dominador_e_outro_submisso' },
              { label: 'Vídeo 10', image: '', link: 'https://www.xvideos.com/video.uaoaiahe664/lucas_rocha_socando_com_forca_no_brutto' },
              { label: 'Vídeo 11', image: '', link: 'https://www.xvideos.com/video.ucovupoff29/lucao_metendo_na_passivinha_fetichista' },
              { label: 'Vídeo 12', image: '', link: 'https://www.xvideos.com/video.ubhciuv99d2/lucao_tocando_uma_e_falando_putaria' },
              { label: 'Vídeo 13', image: '', link: 'https://www.xvideos.com/video.uaaaueva6f9/lucao_metendo_e_fistando' },
              { label: 'Vídeo 14', image: '', link: 'https://www.xvideos.com/video.uamkfavba95/motoqueiro_lucas_rocha_numa_pegacao_gostosa' },
              { label: 'Vídeo 15', image: '', link: 'https://scatbook.com/site/post/ab20cc59-93a1-4399-829c-fce955909dff' }
          ]},
          { title: 'Conteúdos do X e Twitter', items: [
              { label: 'Cena TT 1', image: '', link: 'https://twitter.com/i/status/1318287683710496771' },
              { label: 'Cena TT 2', image: '', link: 'https://twitter.com/i/status/1715036401006252111' },
              { label: 'Cena TT 3', image: '', link: 'https://twitter.com/i/status/1704243045531582736' },
              { label: 'Cena TT 4', image: '', link: 'https://twitter.com/i/status/1704210023197393303' },
              { label: 'Cena TT 5', image: '', link: 'https://twitter.com/i/status/1692312567664808055' },
              { label: 'Cena TT 6', image: '', link: 'https://twitter.com/i/status/1692229929742606604' },
              { label: 'Cena TT 7', image: '', link: 'https://twitter.com/i/status/1692148551315345811' },
              { label: 'Cena TT 8', image: '', link: 'https://twitter.com/i/status/1691954070792155490' },
              { label: 'Cena TT 9', image: '', link: 'https://twitter.com/i/status/1691196170683469824' },
              { label: 'Cena TT 10', image: '', link: 'https://twitter.com/i/status/1689114675365974017' },
              { label: 'Cena TT 11', image: '', link: 'https://twitter.com/i/status/1676989557760204800' },
              { label: 'Cena TT 12', image: '', link: 'https://x.com/smokerOtter/status/1875268112490360871/video/1' },
              { label: 'Cena TT 13', image: '', link: 'https://x.com/smokerOtter/status/1858205654290186480/video/1' },
              { label: 'Cena TT 14', image: '', link: 'https://x.com/freewolfxxx/status/1875272587695296726/video/1' },
              { label: 'Cena TT 15', image: '', link: 'https://x.com/freewolfxxx/status/1874620252904100246/video/1' },
              { label: 'Cena TT 16', image: '', link: 'https://x.com/freewolfxxx/status/1891614457308029155' },
              { label: 'Cena TT 17', image: '', link: 'https://x.com/LuccaDeFisten/status/1882957465161285931/video/1' },
              { label: 'Foto TT 1', image: '', link: 'https://twitter.com/fernando_brutto/status/1716185885065060462/photo/1' },
              { label: 'Foto TT 2', image: '', link: 'https://twitter.com/fernando_brutto/status/1715866486235897911/photo/1' },
              { label: 'Foto TT 3', image: '', link: 'https://twitter.com/fernando_brutto/status/1715245087196598394/photo/1' },
              { label: 'Foto TT 4', image: '', link: 'https://twitter.com/fernando_brutto/status/1714972584318472519/photo/1' },
              { label: 'Foto TT 5', image: '', link: 'https://twitter.com/fernando_brutto/status/1714622008363725236/photo/1' },
              { label: 'Foto TT 6', image: '', link: 'https://twitter.com/fernando_brutto/status/1713210135504363701/photo/1' },
              { label: 'Foto TT 7', image: '', link: 'https://twitter.com/fernando_brutto/status/1712790561420181792/photo/1' },
              { label: 'Foto TT 8', image: '', link: 'https://twitter.com/fernando_brutto/status/1712162379478266243/photo/1' },
              { label: 'Foto TT 9', image: '', link: 'https://twitter.com/fernando_brutto/status/1690244227395952640/photo/1' },
              { label: 'Foto TT 10', image: '', link: 'https://twitter.com/fernando_brutto/status/1688958352045355016/photo/1' },
              { label: 'Foto TT 11', image: '', link: 'https://twitter.com/fernando_brutto/status/1666927729093009408/photo/1' },
              { label: 'Foto TT 12', image: '', link: 'https://x.com/smokerOtter/status/1855639183898927518/photo/1' },
              { label: 'Foto TT 13', image: '', link: 'https://x.com/freewolfxxx/status/1877811365068358115/photo/1' }
          ]},
          { title: 'Conteúdos no Instagram', items: [
              { label: 'Insta 1', image: '', link: 'https://www.instagram.com/p/Cye0WferaSS/?img_index=1' },
              { label: 'Insta 2', image: '', link: 'https://www.instagram.com/p/CyUHQDpPVIU/?img_index=4' },
              { label: 'Insta 3', image: '', link: 'https://www.instagram.com/p/CyPZyiNOFWH/' },
              { label: 'Insta 4', image: '', link: 'https://www.instagram.com/p/CytHGwprmuU/' },
              { label: 'Insta 5', image: '', link: 'https://www.instagram.com/p/CQbEscWH4zG/' },
              { label: 'Insta 6', image: '', link: 'https://www.instagram.com/p/CQYa501HPk4/' },
              { label: 'Insta 7', image: '', link: 'https://www.instagram.com/p/CylgLvZv9Eu/' },
              { label: 'Insta 8', image: '', link: 'https://www.instagram.com/p/CyijdQiO0wm/' },
              { label: 'Insta 9', image: '', link: 'https://www.instagram.com/p/CyRG6z9vbC_/' },
              { label: 'Insta 10', image: '', link: 'https://www.instagram.com/p/CwYqAhKPj5M/' },
              { label: 'Insta 11', image: '', link: 'https://www.instagram.com/p/CwDDcGfOM1T/' },
              { label: 'Insta 12', image: '', link: 'https://www.instagram.com/p/CvKfmarvAKj/' },
              { label: 'Insta 13', image: '', link: 'https://www.instagram.com/p/CtsWNEcL2xu/' },
              { label: 'Insta 14', image: '', link: 'https://www.instagram.com/p/CtCIDZnuWJt/' },
              { label: 'Insta 15', image: '', link: 'https://www.instagram.com/p/Cp-8b-SuOLw/' }
          ]},
          { title: 'Grupos sugeridos de Facebook', items: [
              { label: 'Grupo FB 1', image: '', link: 'https://www.facebook.com/groups/8131269283626765/about' },
              { label: 'Grupo FB 2', image: '', link: 'https://www.facebook.com/groups/302930847165568/' },
              { label: 'Grupo FB 3', image: '', link: 'https://www.facebook.com/groups/leathermenuk/' },
              { label: 'Grupo FB 4', image: '', link: 'https://www.facebook.com/groups/396901008486916/' },
              { label: 'Grupo FB 5', image: '', link: 'https://www.facebook.com/groups/2447778192127069/' },
              { label: 'Grupo FB 6', image: '', link: 'https://www.facebook.com/groups/715728099613094/' },
              { label: 'Grupo FB 7', image: '', link: 'https://www.facebook.com/groups/192205472676849/' },
              { label: 'Grupo FB 8', image: '', link: 'https://www.facebook.com/groups/1562482770728560/' },
              { label: 'Grupo FB 9', image: '', link: 'https://www.facebook.com/groups/1921491971324140/' },
              { label: 'Grupo FB 10', image: '', link: 'https://www.facebook.com/groups/3984654381577256/' },
              { label: 'Grupo FB 11', image: '', link: 'https://www.facebook.com/groups/620059424860805/' },
              { label: 'Grupo FB 12', image: '', link: 'https://www.facebook.com/groups/262138460921968/' },
              { label: 'Grupo FB 13', image: '', link: 'https://www.facebook.com/groups/330991030605486/' }
          ]}
        ]);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'gallery_config'), { 
          categories, 
          locationBanner,
          seoTitle: formData.seoTitle || '',
          seoDescription: formData.seoDescription || '',
          seoKeywords: formData.seoKeywords || '',
          seoImage: formData.seoImage || '',
          ogTitle: formData.ogTitle || '',
          ogDescription: formData.ogDescription || ''
      });
      alert('Galeria salva com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar galeria.');
    }
    setSaving(false);
  };

  const addCategory = () => {
    setCategories([...categories, { title: 'Nova Categoria', items: [] }]);
  };

  const updateCategoryTitle = (index: number, title: string) => {
    const newCategories = [...categories];
    newCategories[index].title = title;
    setCategories(newCategories);
  };

  const removeCategory = (index: number) => {
    if (window.confirm("Remover esta categoria e todas as suas imagens?")) {
        const newCategories = categories.filter((_, i) => i !== index);
        setCategories(newCategories);
    }
  };

  const addItem = (catIdx: number) => {
    const newCategories = [...categories];
    newCategories[catIdx].items.push({ image: '', label: '', link: '' });
    setCategories(newCategories);
  };

  const updateItem = (catIdx: number, itemIdx: number, field: keyof GalleryItem, value: string) => {
    const newCategories = [...categories];
    newCategories[catIdx].items[itemIdx] = { ...newCategories[catIdx].items[itemIdx], [field]: value };
    setCategories(newCategories);
  };

  const removeItem = (catIdx: number, itemIdx: number) => {
    const newCategories = [...categories];
    newCategories[catIdx].items = newCategories[catIdx].items.filter((_, i) => i !== itemIdx);
    setCategories(newCategories);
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

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, catIdx: number, itemIdx: number) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const identifier = `${catIdx}_${itemIdx}`;
    setUploadingImage(identifier);
    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/gallery_${Date.now()}_${identifier}.webp`;
      const sRef = storageRef(storage, storagePath);
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);
      updateItem(catIdx, itemIdx, 'image', downloadUrl);
    } catch (e) {
      console.error(e);
      alert("Erro ao fazer upload da imagem.");
    } finally {
      setUploadingImage(null);
      if (event.target) event.target.value = '';
    }
  };

  if (loading) return <div className="text-white font-oswald uppercase tracking-widest text-center py-10">Carregando Galeria...</div>;

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Galeria" onBack={onBack} onSave={() => handleSave()} saving={saving}>
        <button type="button" onClick={addCategory} className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 font-oswald uppercase tracking-widest text-sm font-bold flex items-center gap-2">
          <i className="ph ph-plus"></i> NOVA CATEGORIA
        </button>
      </AdminHeader>

      <div className="p-6 md:p-10">
        <form onSubmit={handleSave} className="space-y-12">
          
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">SEO e Compartilhamento Social (Galeria)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder="Galeria | RG Bar Club" />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={formData.seoKeywords || ''} onChange={e => setFormData({...formData, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={formData.seoNoindex || false} onChange={e => setFormData({...formData, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#ff4d00] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={formData.ogTitle || ''} onChange={e => setFormData({...formData, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={formData.ogDescription || ''} onChange={e => setFormData({...formData, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={formData.seoImage || ''} onChange={(url: string) => setFormData({...formData, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>

         {/* Banner Locação Config */}
         <div className="border border-[#ff4d00]/50 bg-[#111] p-6 lg:p-8 rounded-md shadow-[0_0_15px_rgba(255,77,0,0.1)]">
             <div className="flex items-center gap-3 mb-6 border-b border-[#ff4d00]/20 pb-4">
                 <i className="ph ph-video-camera text-3xl text-white"></i>
                 <h3 className="font-oswald text-xl uppercase tracking-widest text-white">Configuração: Banner de Locações</h3>
             </div>
             <div className="space-y-4">
                 <div>
                    <label className="block text-white font-oswald text-xs uppercase mb-1">Imagem de Fundo (Opcional)</label>
                    <div className="flex items-center gap-2">
                         <input type="file" accept="image/*" id="upload-banner-bg" className="hidden" onChange={async (e) => {
                             const file = e.target.files?.[0];
                             if(!file) return;
                             setUploadingImage('banner_bg');
                             try {
                               const webpBase64 = await convertToWebP(file);
                               const sRef = storageRef(storage, `media/banner_bg_${Date.now()}.webp`);
                               await uploadString(sRef, webpBase64, 'data_url');
                               const downloadUrl = await getDownloadURL(sRef);
                               setLocationBanner({...locationBanner, image: downloadUrl});
                             } catch(err) {
                               alert('Erro no upload');
                             } finally {
                               setUploadingImage(null);
                             }
                         }} disabled={uploadingImage !== null} />
                         <label htmlFor="upload-banner-bg" className="bg-[#222] hover:bg-[#ff4d00] hover:text-black text-white px-3 py-2 cursor-pointer transition-colors shrink-0 rounded-sm">
                            {uploadingImage === 'banner_bg' ? <i className="ph ph-spinner animate-spin text-lg"></i> : <i className="ph ph-upload-simple text-lg"></i>}
                         </label>
                         <input type="text" placeholder="URL da foto de fundo..." value={locationBanner.image || ''} onChange={e => setLocationBanner({...locationBanner, image: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-white focus:border-[#ff4d00] outline-none font-barlow" />
                    </div>
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Título do Banner</label>
                     <input 
                         type="text" 
                         value={locationBanner.title} 
                         onChange={e => setLocationBanner({...locationBanner, title: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-oswald text-lg tracking-widest uppercase" 
                     />
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Texto Descritivo</label>
                     <textarea 
                         value={locationBanner.text} 
                         onChange={e => setLocationBanner({...locationBanner, text: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow min-h-[80px]" 
                     />
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Texto do Botão</label>
                     <input 
                         type="text" 
                         value={locationBanner.buttonText} 
                         onChange={e => setLocationBanner({...locationBanner, buttonText: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow font-bold uppercase" 
                         placeholder="Ex: FAÇA SUA RESERVA"
                     />
                 </div>
             </div>
         </div>

         {categories.map((category, catIdx) => (
             <div key={catIdx} className="border border-white/10 bg-black">
                 <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-white/10 bg-[#111] gap-4">
                     <div className="flex items-center gap-4 w-full md:w-2/3">
                         <input 
                            type="text" 
                            title="Nome da Categoria"
                            value={category.title} 
                            onChange={e => updateCategoryTitle(catIdx, e.target.value)} 
                            className="bg-transparent text-xl font-oswald text-white uppercase tracking-widest outline-none border-b border-transparent focus:border-white w-full"
                            placeholder="NOME DA CATEGORIA"
                            required
                         />
                     </div>
                     <div className="flex items-center gap-2">
                         <button type="button" onClick={() => addItem(catIdx)} className="border border-[#ff4d00] text-white hover:bg-[#ff4d00] hover:text-black transition-colors px-3 py-1.5 text-xs font-oswald uppercase font-bold text-nowrap">
                             + ADICIONAR ITEM
                         </button>
                         <button type="button" onClick={() => removeCategory(catIdx)} className="border border-red-500/50 text-red-500 hover:bg-red-500 hover:text-black transition-colors px-2 py-1 flex items-center justify-center p-1.5" title="Remover Categoria">
                             <i className="ph ph-trash text-lg"></i>
                         </button>
                     </div>
                 </div>

                 <div className="p-4 bg-[#050505]">
                    {category.items.length === 0 ? (
                        <p className="text-gray-600 text-sm italic font-barlow text-center p-4">Nenhum item nesta categoria. Adicione imagens ou links!</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {category.items.map((item, itemIdx) => (
                                <div key={itemIdx} className="bg-black border border-white/10 p-4 relative group rounded-sm shadow-xl">
                                    <button type="button" onClick={() => removeItem(catIdx, itemIdx)} className="absolute -top-3 -right-3 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:scale-110 shadow-lg">
                                        <i className="ph ph-x"></i>
                                    </button>
                                    
                                    <div className="flex flex-col gap-4">
                                        <div className="relative aspect-video bg-[#111] border border-white/5 overflow-hidden flex flex-col items-center justify-center rounded-sm">
                                            {item.image ? (
                                                <img src={item.image} alt={item.label} className="w-full h-full object-cover" />
                                            ) : (
                                                <i className="ph ph-image text-4xl text-gray-700"></i>
                                            )}
                                        </div>

                                        <div className="space-y-3">
                                           <div>
                                              <ImageInput value={item.image} onChange={url => updateItem(catIdx, itemIdx, 'image', url)} folder="Galeria" label="Capa / Imagem" />
                                              <p className="text-gray-500 text-[10px] uppercase font-oswald mt-1">Selecione no Drive Banco de Imagem.</p>
                                           </div>
   
                                           <div>
                                               <label className="block text-white font-oswald text-xs uppercase mb-1">Título do Conteúdo</label>
                                               <input type="text" placeholder="Ex: Vista do Bar, etc..." value={item.label} onChange={e => updateItem(catIdx, itemIdx, 'label', e.target.value)} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-white focus:border-[#ff4d00] outline-none font-barlow" />
                                           </div>
   
                                           <div>
                                               <label className="block text-green-500 font-oswald text-xs uppercase mb-1 flex items-center gap-1"><i className="ph ph-link"></i> Link Exclusivo (Opcional)</label>
                                               <input type="text" placeholder="Links XVIDEOS, TT, Insta, FB..." value={item.link || ''} onChange={e => updateItem(catIdx, itemIdx, 'link', e.target.value)} className="w-full bg-[#111] border border-white/20 focus:border-green-500 p-2 text-sm text-white outline-none font-barlow" />
                                               <p className="text-gray-500 text-[10px] uppercase font-oswald mt-1">Se preenchido, clicar na foto redirecionará em vez de expandir.</p>
                                           </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                 </div>
             </div>
         ))}

         <button type="submit" disabled={saving} className="hidden">

         </button>
      </form>
      </div>
    </div>
  );
}
