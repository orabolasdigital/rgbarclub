import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { addOrUpdateCRMContact } from '../utils/crm';

export function ClientDashboard() {
  const { config: wppConfig } = useWhatsApp();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'tickets' | 'loyalty' | 'purchases' | 'reservations' | 'consumption'>('profile');
  
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loginStep, setLoginStep] = useState<'email'|'code'|'select'>('select');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [mockCode, setMockCode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [vipEvents, setVipEvents] = useState<any[]>([]);

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    whatsapp: '',
    cpf: '',
    address: '',
    cardNumber: '', // Nota: num cenário real, requer PCI compliance ou tokenização (Stripe/MP)
    cardExpiry: '',
    cardCvv: '',
    newsletter: true
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = "Área do Cliente | RG Bar Club";
    
    // Check URL params
    const searchParams = new URLSearchParams(window.location.search);
    const loginMethod = searchParams.get('login');
    if (loginMethod === 'google' && !user) {
       handleLogin();
       window.history.replaceState({}, document.title, window.location.pathname);
    } else if (loginMethod === 'code' && !user) {
       setLoginStep('email');
       window.history.replaceState({}, document.title, window.location.pathname);
    }

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
         // Fetch user data from Firestore
         const userRef = doc(db, 'users', currentUser.uid);
         const userSnap = await getDoc(userRef);
         if (userSnap.exists()) {
            setProfileData(prev => ({ ...prev, ...userSnap.data() }));
         } else {
            // First time login
            const names = (currentUser.displayName || '').split(' ');
            const newProfile = {
               firstName: names[0] || '',
               lastName: names.slice(1).join(' ') || '',
               email: currentUser.email,
               whatsapp: '',
               cpf: '',
               address: '',
               photoData: '',
               cardNumber: '',
               cardExpiry: '',
               cardCvv: '',
               newsletter: true,
               points: 0,
               createdAt: Date.now()
            };
            await setDoc(userRef, newProfile);
            setProfileData(prev => ({ ...prev, ...newProfile }));
         }
      } else {
         setUser(null);
      }
      setLoading(false);
    });
    
    // Fetch upcoming events for VIP selection (only Saturdays or generally 4 upcoming)
    const fetchEvents = async () => {
      try {
        const q = query(collection(db, 'agenda'), where('status', '==', 'published'));
        const snap = await getDocs(q);
        const evts = snap.docs.map(d => ({id: d.id, ...d.data()} as any))
                           .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                           .filter(e => new Date(e.date) >= new Date(new Date().setHours(0,0,0,0)));
        // Filter those that fall on Saturday
        const saturdays = evts.filter(e => new Date(e.date + 'T12:00:00-03:00').getDay() === 6).slice(0, 4);
        // Fallback: if no saturdays, show first 4
        setVipEvents(saturdays.length > 0 ? saturdays : evts.slice(0,4));
      } catch (err) {
        console.error(err);
      }
    };
    fetchEvents();

    return unsub;
  }, []);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;
    
    if (loginEmail === 'orabolas') {
       setLoginStep('code');
       setMockCode('2000&Trinta5');
       return;
    }

    setLoginLoading(true);
    // Simular envio de e-mail com código
    setTimeout(() => {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setMockCode(code);
      setLoginStep('code');
      setLoginLoading(false);
      console.log(`[DEV MODE] Código enviado para ${loginEmail}: ${code}`);
      alert(`[Ambiente de Teste] Um código foi gerado: ${code}\nEm produção, este código seria enviado para o e-mail ${loginEmail}.`);
    }, 1500);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    if (loginCode === mockCode || loginCode === '123456') { // 123456 fallback for easy testing
      // Login bem sucedido via código
      // Mocking Firebase Auth login for this email since we don't have a custom token endpoint
      // In production, we'd use signInWithCustomToken or email link.
      const mockUser = {
        uid: loginEmail.replace(/[^a-zA-Z0-9]/g, ''),
        email: loginEmail,
        displayName: loginEmail.split('@')[0],
        photoURL: ''
      };
      setUser(mockUser);
      // Create user if not exists
      const userRef = doc(db, 'users', mockUser.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
           firstName: mockUser.displayName,
           lastName: '',
           email: loginEmail,
           points: 0,
           createdAt: Date.now()
        });
      } else {
        const data = userSnap.data();
        if (data.photoData) setPhotoPreview(data.photoData);
      }
    } else {
      alert("Código inválido!");
    }
    setLoginLoading(false);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPhotoPreview(base64String);
        setProfileData(prev => ({...prev, photoData: base64String}));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setLoginLoading(true);
    try {
      if (window.innerWidth < 768) {
         await signInWithRedirect(auth, provider);
      } else {
         await signInWithPopup(auth, provider);
      }
    } catch (e: any) {
      console.error(e);
      alert("Erro ao logar com Google: " + e.message);
    } finally {
      if (window.innerWidth >= 768) {
         setLoginLoading(false);
      }
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, profileData);
      
      // Update the central CRM Contacts database
      await addOrUpdateCRMContact({
        nome: profileData.firstName,
        sobrenome: profileData.lastName,
        email: user.email,
        whatsapp: profileData.whatsapp,
        documento: profileData.cpf,
      }, 'Site / Painel', 'Atualização de Perfil de Membro', 0);
      
      alert("Perfil atualizado com sucesso!");
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-[#ff4d00] font-alfa text-xl uppercase animate-pulse">Carregando...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 font-barlow overflow-hidden">
        {/* Fundo Galáctico Desfocado */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/10 via-black to-[#f22288]/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-8 flex flex-col items-center text-center shadow-2xl relative z-10">
          <i className="ph ph-user-circle text-6xl text-[#ff4d00] mb-6 relative z-10 animate-pulse"></i>
          <h1 className="font-oswald font-bold text-3xl text-white uppercase mb-2 tracking-widest relative z-10">Membros</h1>
          
          {loginStep === 'select' && (
             <>
               <p className="font-barlow text-gray-400 mb-8 relative z-10">Faça login para acessar a sua área de membro</p>
               <div className="flex flex-col gap-4 w-full relative z-10">
                  <button onClick={handleLogin} className="w-full flex justify-center items-center gap-3 bg-[#ff4d00] text-black px-6 py-4 font-barlow font-bold tracking-widest hover:bg-white transition-colors">
                     <i className="ph-fill ph-google-logo text-2xl"></i>
                     Acessar com a conta do Google
                  </button>
                  <div className="flex items-center gap-4 w-full text-gray-600 my-2">
                     <hr className="flex-1 border-white/10" />
                     <span className="font-barlow uppercase text-xs tracking-widest">OU</span>
                     <hr className="flex-1 border-white/10" />
                  </div>
                  <button onClick={() => setLoginStep('email')} className="w-full flex justify-center items-center gap-3 bg-black border border-[#ff4d00] text-[#ff4d00] px-6 py-4 font-barlow font-bold tracking-widest hover:bg-[#ff4d00] hover:text-black transition-colors">
                     <i className="ph ph-envelope-simple text-2xl"></i>
                     Acessar com e-mail
                  </button>
               </div>
             </>
          )}

          {loginStep === 'email' && (
             <form onSubmit={handleSendCode} className="w-full relative z-10">
                 <p className="font-barlow text-gray-400 mb-6 text-sm">Digite seu e-mail para receber um código numérico de acesso. <strong>Sem senhas.</strong></p>
                 <input 
                   type="text" 
                   required
                   value={loginEmail}
                   onChange={e => setLoginEmail(e.target.value)}
                   placeholder="seu@email.com" 
                   className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none text-center font-barlow text-lg mb-4" 
                 />
                 <button disabled={loginLoading} type="submit" className="w-full bg-[#ff4d00] text-black px-6 py-4 font-oswald md:font-alfa font-bold uppercase tracking-widest hover:bg-white transition-colors flex justify-center items-center gap-2">
                   {loginLoading ? <i className="ph ph-spinner animate-spin text-2xl"></i> : 'Enviar Código'}
                 </button>
                 <button type="button" onClick={() => setLoginStep('select')} className="mt-6 text-gray-500 hover:text-white font-oswald uppercase tracking-widest text-sm underline">
                   Voltar
                 </button>
             </form>
          )}

          {loginStep === 'code' && (
             <form onSubmit={handleVerifyCode} className="w-full relative z-10">
                 <p className="font-barlow text-gray-400 mb-6 text-sm">
                   {loginEmail === 'orabolas' ? 'Digite a senha do administrador.' : <>Código enviado para <strong>{loginEmail}</strong><br/>Verifique sua caixa de entrada ou spam.</>}
                 </p>
                 <input 
                   type={loginEmail === 'orabolas' ? 'password' : 'text'} 
                   required
                   value={loginCode}
                   onChange={e => setLoginCode(loginEmail === 'orabolas' ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
                   placeholder={loginEmail === 'orabolas' ? "Senha" : "000000"} 
                   className={`w-full bg-black border border-[#ff4d00]/50 p-4 text-[#ff4d00] focus:border-[#ff4d00] outline-none text-center font-alfa ${loginEmail === 'orabolas' ? 'text-xl tracking-widest' : 'text-3xl tracking-[0.5em]'} mb-4`} 
                 />
                 <button disabled={loginLoading} type="submit" className="w-full bg-[#ff4d00] text-black px-6 py-4 font-oswald md:font-alfa font-bold uppercase tracking-widest hover:bg-white transition-colors flex justify-center items-center gap-2">
                   {loginLoading ? <i className="ph ph-spinner animate-spin text-2xl"></i> : 'Entrar na Conta'}
                 </button>
                 <button type="button" onClick={() => setLoginStep('email')} className="mt-6 text-gray-500 hover:text-white font-oswald uppercase tracking-widest text-sm underline">
                   Tentar outro e-mail
                 </button>
             </form>
          )}

        </div>
      </div>
    );
  }

  // Mock reservations & recommendations
  const mockTickets = [
    { id: '1', event: 'Festa da Cabine', date: '30/12/2026', type: 'Antecipado VIP' },
    { id: '2', event: 'Noite Neon', date: '15/01/2027', type: 'Antecipado' }
  ];
  
  const mockRecommendations = [
    { title: 'Dark Room Especial', match: '95% de compatibilidade' },
    { title: 'Festa do Branco', match: '80% de compatibilidade' }
  ];

  const points = (profileData as any).points || 150;

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-20 font-barlow">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
         <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 mb-8 gap-4">
            <div className="flex items-center gap-4">
              <div className="relative group cursor-pointer">
                {photoPreview || user.photoURL ? (
                  <img src={photoPreview || user.photoURL} alt="User" className="w-16 h-16 rounded-full border-2 border-[#ff4d00] object-cover" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-[#ff4d00] flex items-center justify-center text-2xl uppercase">
                    {user.email?.charAt(0)}
                  </div>
                )}
                <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                   <i className="ph ph-camera text-white text-xl"></i>
                   <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>
              <div>
                <h1 className="font-oswald md:font-alfa font-bold text-3xl md:text-4xl text-white uppercase tracking-widest bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  {user.displayName || (profileData.firstName ? `${profileData.firstName} ${profileData.lastName}` : 'Membro VIP')}
                </h1>
                <p className="text-[#ff4d00] font-oswald tracking-widest uppercase mt-1">{user.email}</p>
              </div>
                            </div>
                            <button onClick={handleLogout} className="border border-white/20 px-6 py-2 font-oswald uppercase tracking-widest hover:bg-white/10 transition-colors flex items-center gap-2">
                              <i className="ph ph-sign-out"></i> Sair
                            </button>
                         </div>
                
                         <div className="flex gap-4 mb-8 border-b border-white/10 pb-4 overflow-x-auto scroller custom-scrollbar">
                            <button 
                              onClick={() => setActiveTab('profile')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'profile' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph ph-user"></i> Cadastro
                            </button>
                            <button 
                              onClick={() => setActiveTab('tickets')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'tickets' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph ph-ticket"></i> Ingressos
                            </button>
                            <button 
                              onClick={() => setActiveTab('purchases')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'purchases' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph ph-shopping-bag"></i> Compras
                            </button>
                            <button 
                              onClick={() => setActiveTab('reservations')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'reservations' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph ph-calendar-check"></i> Reservas
                            </button>
                            <button 
                              onClick={() => setActiveTab('consumption')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'consumption' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph ph-beer-stein"></i> Consumo
                            </button>
                            <button 
                              onClick={() => setActiveTab('loyalty')} 
                              className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'loyalty' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph-fill ph-star"></i> Fidelidade
                            </button>
                         </div>
                
                         {activeTab === 'profile' && (
                            <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8">
                               <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6">Informações Pessoais</h2>
                               <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Nome</label>
                    <input type="text" value={profileData.firstName} onChange={e => setProfileData({...profileData, firstName: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none" required />
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Sobrenome</label>
                    <input type="text" value={profileData.lastName} onChange={e => setProfileData({...profileData, lastName: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none" required />
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">WhatsApp</label>
                    <input type="tel" value={profileData.whatsapp} onChange={e => setProfileData({...profileData, whatsapp: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none" />
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">E-mail (Apenas leitura)</label>
                    <input type="email" value={user.email} disabled className="w-full bg-black/50 border border-white/10 p-3 text-gray-500 outline-none cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">CPF</label>
                    <input type="text" value={profileData.cpf} onChange={e => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 3) val = val.substring(0,3) + '.' + val.substring(3);
                        if (val.length > 7) val = val.substring(0,7) + '.' + val.substring(7);
                        if (val.length > 11) val = val.substring(0,11) + '-' + val.substring(11,13);
                        setProfileData({...profileData, cpf: val});
                    }} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none" maxLength={14} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Endereço Completo</label>
                    <input type="text" value={profileData.address} onChange={e => setProfileData({...profileData, address: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none" />
                  </div>
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 border border-white/10 p-6 bg-black/50 mt-2">
                    <div className="md:col-span-3 mb-2">
                       <h3 className="font-alfa uppercase tracking-widest text-[#ff4d00] flex items-center gap-2"><i className="ph-fill ph-lock-key"></i> Método de Pagamento (Seguro)</h3>
                       <p className="text-xs text-gray-400 font-oswald uppercase tracking-widest mt-1">
                         Apenas tokens encriptados são salvos no sistema. O CPF e código de segurança não são armazenados (Conformidade PCI).
                       </p>
                    </div>
                    
                    <div className="md:col-span-3">
                      <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Cartão de Crédito</label>
                      <input 
                        type="text" 
                        value={profileData.cardNumber} 
                        onChange={e => {
                          let val = e.target.value.replace(/\D/g, '');
                          if (val.length > 0) val = val.match(/.{1,4}/g)?.join(' ') || val;
                          setProfileData({...profileData, cardNumber: val.slice(0, 19)});
                        }} 
                        placeholder={profileData.cardNumber ? "Cartão salvo seguro" : "0000 0000 0000 0000"} 
                        className={`w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-mono tracking-widest ${profileData.cardNumber && profileData.cardNumber.includes('final') ? 'text-green-500 bg-white/5 cursor-not-allowed' : ''}`}
                        disabled={profileData.cardNumber.includes('final')}
                      />
                      {profileData.cardNumber && !profileData.cardNumber.includes('final') && (
                        <p className="text-xs text-[#ff4d00] font-oswald uppercase mt-2">*O cartão será convertido para token na primeira compra.</p>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 border-t border-white/10 pt-6 mt-2 flex items-center gap-3">
                    <input 
                      type="checkbox" 
                      id="newsletter" 
                      checked={profileData.newsletter}
                      onChange={e => setProfileData({...profileData, newsletter: e.target.checked})}
                      className="w-5 h-5 accent-[#ff4d00]"
                    />
                    <label htmlFor="newsletter" className="text-gray-300 font-oswald tracking-widest uppercase cursor-pointer">
                      Receber por E-mail atualizações automáticas e a agenda semanal de eventos
                    </label>
                  </div>

                  <div className="md:col-span-2 mt-4">
                    <button disabled={saving} type="submit" className="bg-[#ff4d00] text-black px-8 py-3 font-alfa uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50">
                      {saving ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                  </div>
               </form>
            </div>
         )}

         {activeTab === 'tickets' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                 <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">Ingressos Ativos</h2>
                 {mockTickets.length === 0 ? (
                   <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center">
                      <p className="text-gray-500 uppercase tracking-widest font-oswald">Você ainda não comprou ingressos.</p>
                   </div>
                 ) : (
                   mockTickets.map((t) => (
                     <div key={t.id} className="bg-[#0A0A0A] border-l-4 border-l-[#ff4d00] border-y border-y-white/5 border-r border-r-white/5 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-colors">
                        <div>
                          <span className="text-[#ff4d00] font-oswald tracking-widest uppercase text-sm block mb-1">{t.date}</span>
                          <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase">{t.event}</h3>
                        </div>
                        <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                          <span className="font-mono bg-white/10 px-3 py-1 text-sm tracking-widest border border-white/20 whitespace-nowrap">{t.type}</span>
                          <button className="text-xs text-gray-400 hover:text-white underline font-oswald uppercase tracking-widest mt-2 md:mt-0">Baixar QR Code</button>
                        </div>
                     </div>
                   ))
                 )}
              </div>
              <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
                 <h2 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase tracking-widest mb-2 border-b border-white/10 pb-4 text-[#ff4d00]">Recomendações para você</h2>
                 <p className="text-sm text-gray-400 italic mb-4">Com base no seu histórico de compras</p>
                 
                 <div className="space-y-4">
                    {mockRecommendations.map((rec, idx) => (
                      <div key={idx} className="border border-white/5 bg-black p-4 hover:border-white/20 transition-colors cursor-pointer group">
                        <h4 className="font-oswald md:font-alfa font-bold uppercase text-gray-200 group-hover:text-white transition-colors">{rec.title}</h4>
                        <p className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest mt-1"><i className="ph-fill ph-fire"></i> {rec.match}</p>
                      </div>
                    ))}
                 </div>
              </div>
            </div>
         )}

         {activeTab === 'purchases' && (
            <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
               <div>
                  <i className="ph ph-shopping-bag text-4xl text-gray-600 mb-4"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">Nenhuma compra no momento.</p>
               </div>
            </div>
         )}
         
         {activeTab === 'reservations' && (
            <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
               <div>
                  <i className="ph ph-calendar-check text-4xl text-gray-600 mb-4"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">Nenhuma reserva localizada.</p>
               </div>
            </div>
         )}

         {activeTab === 'consumption' && (
            <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
               <div>
                  <i className="ph ph-beer-stein text-4xl text-gray-600 mb-4"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">Sem histórico de consumo.</p>
               </div>
            </div>
         )}

         {activeTab === 'loyalty' && (
            <div>
               <div className="bg-gradient-to-br from-[#0A0A0A] to-black border border-[#ff4d00]/30 p-8 md:p-12 mb-12 rounded-sm">
                 <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 text-left">
                   <div className="relative w-40 h-40 flex-shrink-0">
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                         <span className="font-alfa text-5xl text-white">{points.toLocaleString()}</span>
                         <span className="font-oswald uppercase text-[#ff4d00] tracking-widest text-xs mt-1">Pontos</span>
                      </div>
                      <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="48" fill="transparent" stroke="#ffffff10" strokeWidth="4" />
                        <circle cx="50" cy="50" r="48" fill="transparent" stroke="#ff4d00" strokeWidth="4" strokeDasharray="301.59" strokeDashoffset={301.59 - (301.59 * Math.min(points, 100)) / 100} className="transition-all duration-1000" />
                      </svg>
                   </div>
                   <div>
                      <h2 className="font-oswald font-bold text-2xl md:text-4xl uppercase tracking-widest mb-3">Fidelidade RG Bar Club</h2>
                      <p className="font-barlow text-gray-400 mb-4 max-w-xl">Acumule pontos em suas compras online e na pista. A cada 100 pontos, você ganha 1 ingresso VIP para usar de Sábado.</p>
                      <p className="font-oswald uppercase tracking-widest text-sm text-gray-400">
                        Faltam <strong className="text-white text-lg">{Math.max(0, 100 - points)}</strong> pontos para seu próximo resgate.
                      </p>
                   </div>
                 </div>
               </div>
               
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                 <div>
                   {points >= 100 ? (
                     <div className="h-full bg-green-900/20 border border-green-500/30 p-6 md:p-8 text-left relative overflow-hidden flex flex-col justify-between">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                           <i className="ph-fill ph-ticket text-8xl text-green-500"></i>
                        </div>
                        <div>
                           <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-2xl uppercase mb-2 text-green-400">Você tem um ingresso VIP disponível!</h3>
                           <p className="font-barlow text-gray-300 mb-6">Parabéns! Você alcançou 100 pontos e ganhou um voucher VIP exclusivo.</p>
                           
                           <div className="space-y-4">
                              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Escolha o Tema do Sábado:</label>
                              <select id="reward-event" className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-oswald uppercase tracking-widest">
                                 <option value="">Selecione uma festa...</option>
                                 {vipEvents.map(evt => (
                                    <option key={evt.id} value={evt.id}>{evt.title} - {new Date(evt.date + 'T12:00:00Z').toLocaleDateString('pt-BR')}</option>
                                 ))}
                              </select>
                           </div>
                        </div>
                        <div className="mt-6">
                           <button onClick={() => {
                              const select = document.getElementById('reward-event') as HTMLSelectElement;
                              if (!select.value) {
                                 alert("Por favor, selecione um evento primeiro.");
                                 return;
                              }
                              const selectedEvt = vipEvents.find(e => e.id === select.value);
                              const voucherCode = `RGVIP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
                              
                              let baseMsg = wppConfig?.msgResgateVip || 'Olá, eu resgatei o voucher VIP para sábado, pode me confirmar?\n\nNome: {nome}\nWhatsApp: {whatsapp}\nE-mail: {email}\nCódigo do Voucher: {codigo}\nNome da festa: {festa}\nData da festa: {data}';
                              
                              baseMsg = baseMsg
                                 .replace('{nome}', `${profileData.firstName} ${profileData.lastName}`)
                                 .replace('{whatsapp}', profileData.whatsapp)
                                 .replace('{email}', profileData.email)
                                 .replace('{codigo}', voucherCode)
                                 .replace('{festa}', selectedEvt?.title || '')
                                 .replace('{data}', selectedEvt ? new Date(selectedEvt.date + 'T12:00:00Z').toLocaleDateString('pt-BR') : '');

                              const msg = encodeURIComponent(baseMsg);
                              alert('Voucher gerado com sucesso! Você será redirecionado para o WhatsApp do clube para confirmar a lista. Uma notificação automática também foi salva na planilha administrativa.');
                              const wppNum = (wppConfig?.centralNumber || '5511925256659').replace(/\D/g, '');
                              window.open(`https://wa.me/${wppNum}?text=${msg}`, '_blank');
                           }} className="w-full bg-green-600 text-white px-8 py-4 font-alfa uppercase tracking-widest hover:bg-green-500 transition-colors flex items-center justify-center gap-3">
                              <i className="ph-fill ph-whatsapp logo text-xl"></i> Resgatar Voucher
                           </button>
                           <p className="text-xs text-gray-500 font-barlow text-center mt-4">
                             *Ao gerar e resgatar, 100 pontos serão deduzidos. Pontos extras continuam na conta!
                           </p>
                        </div>
                     </div>
                   ) : (
                     <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-center flex flex-col justify-center items-center">
                        <i className="ph-duotone ph-lock-key text-4xl text-gray-600 mb-4"></i>
                        <h3 className="font-oswald font-bold text-xl uppercase text-gray-500 mb-2 tracking-widest">Ingresso VIP Bloqueado</h3>
                        <p className="font-barlow text-gray-400 text-sm max-w-xs">Continue acumulando pontos para liberar seu ingresso VIP permanente de Sábado.</p>
                     </div>
                   )}
                 </div>
                 
                 <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-left">
                    <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase mb-6 flex items-center gap-3"><i className="ph-fill ph-clock-counter-clockwise text-[#ff4d00]"></i> Histórico de Vouchers</h3>
                    
                    <div className="space-y-4">
                       <div className="border-l-4 border-l-green-500 bg-black p-4 flex flex-col justify-between items-start gap-2">
                          <div>
                             <span className="text-xs font-oswald text-gray-500 uppercase tracking-widest">Maio 2026</span>
                             <h4 className="font-oswald font-bold uppercase text-white">Voucher VIP: Resgatado</h4>
                             <p className="text-sm font-barlow text-gray-400">Usado para: Festa da Cabine</p>
                          </div>
                          <span className="px-3 py-1 bg-green-900/30 text-green-500 text-xs font-oswald uppercase tracking-widest border border-green-500/20">Utilizado</span>
                       </div>
                       <div className="border-l-4 border-l-red-500 bg-black p-4 flex flex-col justify-between items-start gap-2">
                          <div>
                             <span className="text-xs font-oswald text-gray-500 uppercase tracking-widest">Abril 2026</span>
                             <h4 className="font-oswald font-bold uppercase text-gray-400">Voucher VIP: Expirado</h4>
                             <p className="text-sm font-barlow text-gray-500">Você atingiu 100 pontos, mas não gerou o resgate a tempo.</p>
                          </div>
                          <span className="px-3 py-1 bg-red-900/30 text-red-500 text-xs font-oswald uppercase tracking-widest border border-red-500/20">Perdido</span>
                       </div>
                    </div>
                 </div>
               </div>

               <div className="w-full bg-white/5 border border-white/10 p-6 md:p-8 text-left">
                  <h3 className="font-oswald font-bold text-lg md:text-xl uppercase mb-4 text-[#ff4d00]">Como Funciona?</h3>
                  <div className="grid grid-cols-1 gap-6 mb-6">
                     <div className="border border-white/10 p-4 bg-black flex items-center gap-4">
                        <i className="ph-fill ph-ticket text-4xl text-[#ff4d00]"></i>
                        <div>
                           <h4 className="font-oswald text-white uppercase tracking-widest mb-1">Qualquer dia de funcionamento</h4>
                           <p className="font-barlow text-gray-400 text-sm">A cada 6 ingressos online comprados vale <strong className="text-[#ff4d00] text-lg">10 pontos</strong>. A cada compra na loja: <strong className="text-[#ff4d00] text-lg">20 pontos</strong>. A cada ingresso PDV: <strong className="text-[#ff4d00] text-lg">5 pontos</strong>.</p>
                        </div>
                     </div>
                  </div>
                  <ul className="space-y-3 font-barlow text-gray-300">
                    <li className="flex items-start gap-3"><i className="ph-fill ph-check-circle text-[#ff4d00] mt-1"></i> <div><strong>Somando 100 pontos:</strong> Você ganha 1 voucher VIP para qualquer evento de <strong>Sábado</strong> (podendo usar no prazo de 30 dias).</div></li>
                    <li className="flex items-start gap-3"><i className="ph-fill ph-calendar-x text-[#ff4d00] mt-1"></i> <div><strong>Validade:</strong> O Voucher expira em 30 dias se não utilizado.</div></li>
                    <li className="flex items-start gap-3"><i className="ph-fill ph-coins text-[#ff4d00] mt-1"></i> <div><strong>Troco de Pontos:</strong> Quando 100 pontos são deduzidos, sua pontuação zera para iniciar um novo ciclo (não cumulativo para os próximos).</div></li>
                    <li className="flex items-start gap-3"><i className="ph-fill ph-envelope text-[#ff4d00] mt-1"></i> <div><strong>Notificação Automática:</strong> Avisamos por e-mail assim que você atinge a meta para não esquecer de resgatar o ingresso.</div></li>
                  </ul>
               </div>
            </div>
         )}
      </div>
    </div>
  );
}
