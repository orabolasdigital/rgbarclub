import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import appletConfig from '../../../../firebase-applet-config.json';

export function AutomationsSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [formData, setFormData] = useState({
    emailSenderName: 'RG Bar Club',
    emailSenderAddress: 'rgbarclub33@gmail.com',
    emailCopyTo: 'admin@rgbarclub.com',
    emailCopyToEnable: true,
    accountType: 'workspace',
    dailyLimit: 500,
    limitSafe: 450,
    limitPause: true,
    limitAlert: true,
    gmail_access_token: '',
    gmail_authenticated_email: '',
  });

  const [googleConnected, setGoogleConnected] = useState(false);
  const [authenticatedEmail, setAuthenticatedEmail] = useState('');

  const getAppletAuth = () => {
    const apps = getApps();
    const existingApp = apps.find(app => app.name === 'appletOAuth');
    const appletApp = existingApp || initializeApp(appletConfig, 'appletOAuth');
    return getAuth(appletApp);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'crm_config', 'settings');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          setFormData(prev => ({
            ...prev,
            emailSenderName: data.emailSenderName ?? prev.emailSenderName,
            emailSenderAddress: data.emailSenderAddress ?? prev.emailSenderAddress,
            emailCopyTo: data.emailCopyTo ?? prev.emailCopyTo,
            emailCopyToEnable: data.emailCopyToEnable ?? prev.emailCopyToEnable,
            accountType: data.accountType ?? prev.accountType,
            dailyLimit: data.dailyLimit ?? prev.dailyLimit,
            limitSafe: data.limitSafe ?? prev.limitSafe,
            limitPause: data.limitPause ?? prev.limitPause,
            limitAlert: data.limitAlert ?? prev.limitAlert,
            gmail_access_token: data.gmail_access_token ?? prev.gmail_access_token,
            gmail_authenticated_email: data.gmail_authenticated_email ?? prev.gmail_authenticated_email,
          }));
          if (data.gmail_access_token) {
            setGoogleConnected(true);
            setAuthenticatedEmail(data.gmail_authenticated_email || '');
          }
        }
      } catch (err: any) {
        console.error('Fetch settings err:', err);
        setError('Falha ao baixar configurações do banco de dados.');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleConnectGoogle = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const authInstance = getAppletAuth();
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/gmail.send');
      provider.addScope('https://www.googleapis.com/auth/contacts');
      
      const result = await signInWithPopup(authInstance, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      
      if (!token) {
        throw new Error('Não foi possível obter o token de acesso do Google.');
      }
      
      const authenticatedEmail = result.user.email || '';
      
      setFormData(prev => ({
        ...prev,
        gmail_access_token: token,
        gmail_authenticated_email: authenticatedEmail,
        emailSenderAddress: authenticatedEmail
      }));
      
      setGoogleConnected(true);
      setAuthenticatedEmail(authenticatedEmail);
      
      const settingsRef = doc(db, 'crm_config', 'settings');
      await setDoc(settingsRef, {
        emailSenderAddress: authenticatedEmail,
        gmail_access_token: token,
        gmail_authenticated_email: authenticatedEmail
      }, { merge: true });
      
      setSuccessMsg(`Conta Google (${authenticatedEmail}) conectada com sucesso! Clique em salvar para gravar tudo.`);
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      setError(`Erro na autenticação Google: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      if (!formData.gmail_access_token) {
        throw new Error('Conta Google não está conectada. Favor conectar primeiro.');
      }
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${formData.gmail_access_token}`
        }
      });
      if (!response.ok) {
        throw new Error('Token expirado ou inválido. Por favor, reconecte a conta com o Google.');
      }
      const data = await response.json();
      setSuccessMsg(`Conexão ATENTADA com sucesso! Remetente autenticado: ${data.email}`);
    } catch (err: any) {
      setError(`Falha ao atestar conexão: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    setError('');
    setSuccessMsg('');
    try {
      if (!formData.gmail_access_token) {
        throw new Error('Conta Google não vinculada. Favor autenticar antes de testar.');
      }
      const targetEmail = prompt('Digite o e-mail de destino do teste:', formData.emailSenderAddress);
      if (!targetEmail) return;

      setSaving(true);
      const testResponse = await fetch('/api/admin/automations/send-test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          accessToken: formData.gmail_access_token,
          fromName: formData.emailSenderName,
          fromEmail: formData.emailSenderAddress,
          toEmail: targetEmail,
          subject: 'E-mail de Teste - Conectado com Sucesso',
          htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ff4d00; border-radius: 8px; background-color: #0c0c0c; color: #ffffff;">
              <h2 style="color: #ff4d00; text-transform: uppercase; font-size: 20px; border-bottom: 2px solid #ff4d00; padding-bottom: 10px;">RG BAR CLUB</h2>
              <p style="font-size: 16px; line-height: 1.5; color: #fdfdfd;">Olá!</p>
              <p style="font-size: 14px; line-height: 1.5; color: #cccccc;">Este é um e-mail de teste real enviado através de sua conta conectada do Gmail API no <strong>RG Bar Club</strong>.</p>
              <p style="font-size: 14px; line-height: 1.5; color: #cccccc;">Data e Hora de Envio: <strong>${new Date().toLocaleString('pt-BR')}</strong></p>
              <div style="margin-top: 30px; text-align: center; border-top: 1px solid #222; padding-top: 15px;">
                <span style="font-size: 12px; color: #555555;">RG Bar Club - Workspace Automations Module</span>
              </div>
            </div>
          `
        })
      });

      const resData = await testResponse.json();
      if (!testResponse.ok) {
        throw new Error(resData.error || 'Erro desconhecido ao tentar enviar e-mail de teste.');
      }

      setSuccessMsg('E-mail de teste real enviado com sucesso! Verifique a sua caixa de entrada.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfigs = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const docRef = doc(db, 'crm_config', 'settings');
      await setDoc(docRef, {
        emailSenderName: formData.emailSenderName,
        emailSenderAddress: formData.emailSenderAddress,
        emailCopyTo: formData.emailCopyTo,
        emailCopyToEnable: formData.emailCopyToEnable,
        accountType: formData.accountType,
        dailyLimit: Number(formData.dailyLimit),
        limitSafe: Number(formData.limitSafe),
        limitPause: formData.limitPause,
        limitAlert: formData.limitAlert,
      }, { merge: true });
      setSuccessMsg('Configurações salvas no Firestore (`crm_config/settings`) com sucesso!');
    } catch (err: any) {
      setError(`Erro ao salvar configurações: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center text-gray-500 py-6 font-barlow">Carregando configurações...</div>;
  }

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 max-w-4xl">
      {error && (
        <div className="bg-red-500/10 text-red-500 border border-red-500/20 p-4 font-barlow text-sm rounded">
          {error}
        </div>
      )}
      
      {successMsg && (
        <div className="bg-green-500/10 text-green-500 border border-green-500/20 p-4 font-barlow text-sm rounded">
          {successMsg}
        </div>
      )}

      {/* SESSÃO CONEXÃO GOOGLE */}
      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          Conexão Google Workspace
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Vincule sua conta corporativa ou Gmail com segurança para permitir o envio de e-mails via Gmail API e automação de contatos (Google Contacts).
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-black/40 border border-white/5 p-4 rounded">
          {googleConnected ? (
            <div className="flex-1">
              <span className="text-xs text-green-400 font-oswald uppercase tracking-wider block">● CONTA CONECTADA</span>
              <span className="text-white text-base font-medium">{authenticatedEmail}</span>
            </div>
          ) : (
            <div className="flex-1">
              <span className="text-xs text-yellow-500 font-oswald uppercase tracking-wider block">● CONTA DESCONECTADA</span>
              <span className="text-gray-400 text-sm">Nenhuma conta Google vinculada aos fluxos de automação.</span>
            </div>
          )}
          
          <button 
            type="button" 
            onClick={handleConnectGoogle}
            disabled={saving}
            className="w-full sm:w-auto bg-white hover:bg-gray-200 text-black px-6 py-2.5 font-oswald text-xs tracking-widest uppercase flex items-center justify-center gap-2 rounded transition-all shrink-0 cursor-pointer"
          >
            <i className="ph ph-google-logo text-base"></i> {googleConnected ? 'Reconectar Google' : 'Conectar Conta Google'}
          </button>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          Remetente Principal
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Configure a conta de e-mail que fará os disparos automatizados.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Nome do Remetente</label>
              <input 
                type="text" 
                value={formData.emailSenderName}
                onChange={e => setFormData(prev => ({ ...prev, emailSenderName: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" 
                placeholder="RG Bar Club" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail Remetente</label>
              <input 
                type="email" 
                value={formData.emailSenderAddress}
                onChange={e => setFormData(prev => ({ ...prev, emailSenderAddress: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" 
                placeholder="rgbarclub33@gmail.com" 
              />
            </div>
          </div>
          <div>
            <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Tipo de Conta</label>
            <select 
              value={formData.accountType}
              onChange={e => setFormData(prev => ({ ...prev, accountType: e.target.value }))}
              className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow"
            >
              <option value="workspace">Google Workspace / Gmail Api</option>
              <option value="smtp">SMTP Personalizado (Simulado)</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-4 pt-4 border-t border-white/5">
            <button 
              type="button"
              disabled={saving}
              onClick={handleTestConnection}
              className="bg-[#ff4d00] text-black px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-white transition-colors cursor-pointer"
            >
               Atestar Conexão
             </button>
            <button 
              type="button"
              disabled={saving}
              onClick={handleSendTestEmail}
              className="border border-white/20 px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-white/10 transition-colors cursor-pointer"
            >
               Enviar Teste
             </button>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          E-mail Secundário / Cópias Internas
        </h3>
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail de Cópia</label>
              <input 
                type="email" 
                value={formData.emailCopyTo}
                onChange={e => setFormData(prev => ({ ...prev, emailCopyTo: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" 
                placeholder="admin@rgbarclub.com" 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <input 
              type="checkbox" 
              id="cc_enable" 
              checked={formData.emailCopyToEnable}
              onChange={e => setFormData(prev => ({ ...prev, emailCopyToEnable: e.target.checked }))}
              className="w-4 h-4 accent-[#ff4d00] cursor-pointer" 
             />
             <label htmlFor="cc_enable" className="text-sm text-gray-300 cursor-pointer">Ativar cópia automática padrão para todos os fluxos configurados (como CCO)</label>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          Controle de Prazos e Limites (Anti-Spam)
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Mantenha a segurança da sua conta e evite bloqueios configurando limites diários.
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Diário (Máx)</label>
              <input 
                type="number" 
                value={formData.dailyLimit}
                onChange={e => setFormData(prev => ({ ...prev, dailyLimit: Number(e.target.value) }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Alerta Seguro</label>
              <input 
                type="number" 
                value={formData.limitSafe}
                onChange={e => setFormData(prev => ({ ...prev, limitSafe: Number(e.target.value) }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" 
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
             <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  id="limit_pause" 
                  checked={formData.limitPause}
                  onChange={e => setFormData(prev => ({ ...prev, limitPause: e.target.checked }))}
                  className="w-4 h-4 accent-[#ff4d00] cursor-pointer" 
                />
                <label htmlFor="limit_pause" className="text-sm text-gray-300 cursor-pointer">Pausar envios e manter na fila ao atingir limite seguro (Evita bloqueio do Gmail)</label>
             </div>
             <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  id="limit_alert" 
                  checked={formData.limitAlert}
                  onChange={e => setFormData(prev => ({ ...prev, limitAlert: e.target.checked }))}
                  className="w-4 h-4 accent-[#ff4d00] cursor-pointer" 
                />
                <label htmlFor="limit_alert" className="text-sm text-gray-300 cursor-pointer">Enviar aviso para cópia interna ao atingir 80% do limite de disparo</label>
             </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
         <button 
          type="button"
          disabled={saving}
          onClick={handleSaveConfigs}
          className="bg-[#ff4d00] text-black px-8 py-3 font-oswald tracking-widest uppercase hover:bg-white transition-colors cursor-pointer"
         >
            {saving ? 'Gravando...' : 'Salvar Configurações Gerais'}
         </button>
      </div>
    </div>
  );
}

