import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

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
    gmail_client_id: '',
    gmail_client_secret: '',
    gmail_refresh_token: '',
    last_gmail_audit_status: '',
    last_gmail_audit_timestamp: 0,
    last_gmail_audit_messageId: '',
    last_gmail_audit_recipient: '',
    last_gmail_audit_error: '',
  });

  const [googleConnected, setGoogleConnected] = useState(false);
  const [authenticatedEmail, setAuthenticatedEmail] = useState('');
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);

  useEffect(() => {
    // Verificar se voltou do Google OAuth com sucesso
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'google_connected') {
      setSuccessMsg('Conta Google vinculada com Refresh Token permanente com sucesso!');
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { adminGet } = await import('../../../utils/adminApi');
        const data = await adminGet('crm_config', 'settings');
        if (data) {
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
            gmail_client_id: data.gmail_client_id ?? prev.gmail_client_id,
            gmail_client_secret: data.gmail_client_secret ?? prev.gmail_client_secret,
            gmail_refresh_token: data.gmail_refresh_token ?? prev.gmail_refresh_token,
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
    if (!formData.gmail_client_id || !formData.gmail_client_secret) {
      setError('Por favor, preencha o Client ID e o Client Secret do Google Cloud abaixo primeiro para obtermos uma autorização permanente e completa (com Refresh Token).');
      return;
    }
    handleInitiatePermanentOAuth();
  };

  const handleRunAudit = async () => {
    setAuditing(true);
    setError('');
    setSuccessMsg('');
    setAuditResult(null);
    try {
      const response = await fetch('/api/admin/gmail/audit');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro ao realizar auditoria completa da integração de e-mails.');
      }
      setAuditResult(data.audit);
      
      // Update form data with the results if send test was successful
      if (data.audit?.step5_test_send?.success) {
        setFormData(prev => ({
          ...prev,
          last_gmail_audit_status: 'SUCCESS',
          last_gmail_audit_timestamp: Date.now(),
          last_gmail_audit_messageId: data.audit.step5_test_send.messageId,
          last_gmail_audit_recipient: "ocristianogarcia@gmail.com",
          last_gmail_audit_error: ''
        }));
      }

      setSuccessMsg('Auditoria da API Gmail realizada com sucesso! Confira o relatório detalhado logo abaixo.');
    } catch (err: any) {
      console.error('[AUDIT FRONTEND ERROR]:', err);
      setError(`Falha na Auditoria: ${err.message}`);
    } finally {
      setAuditing(false);
    }
  };

  const handleInitiatePermanentOAuth = () => {
    if (!formData.gmail_client_id || !formData.gmail_client_secret) {
      setError('Por favor, preencha o Client ID e o Client Secret do Google Cloud antes de iniciar.');
      return;
    }
    
    setSaving(true);
    setError('');
    setSuccessMsg('');
    
    // Primeiro salvamos o Client ID e Secret informados para que o backend os use na rota de callback
    import('../../../utils/adminApi').then(async ({ adminSave }) => {
      try {
        const result = await adminSave('crm_config', 'settings', {
          gmail_client_id: formData.gmail_client_id,
          gmail_client_secret: formData.gmail_client_secret,
          gmail_refresh_token: formData.gmail_refresh_token || '',
        });
        if (!result.success) throw new Error(result.error);
        
        // Redirecionar o administrador para o fluxo oficial de autorização do Google com offline access
        const redirectUri = `${window.location.origin}/api/admin/auth/google/callback`;
        const scope = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/contacts';
        const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(formData.gmail_client_id)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;
        
        window.location.href = oauthUrl;
      } catch (err: any) {
        setError(`Erro ao iniciar autenticação permanente: ${err.message}`);
        setSaving(false);
      }
    });
  };

  const handleDisconnectGoogle = async () => {
    if (!window.confirm('Tem certeza que deseja desconectar a conta atual? O envio de e-mails via Gmail deixará de funcionar até que seja reconectado.')) return;
    
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const { adminSave } = await import('../../../utils/adminApi');
      const result = await adminSave('crm_config', 'settings', {
        gmail_access_token: '',
        gmail_refresh_token: '',
        gmail_authenticated_email: '',
        last_gmail_audit_status: '',
        last_gmail_audit_timestamp: 0,
        last_gmail_audit_messageId: '',
        last_gmail_audit_recipient: '',
        last_gmail_audit_error: ''
      });
      
      if (!result.success) throw new Error(result.error);
      
      setFormData(prev => ({
        ...prev,
        gmail_access_token: '',
        gmail_refresh_token: '',
        gmail_authenticated_email: '',
        last_gmail_audit_status: '',
        last_gmail_audit_timestamp: 0,
        last_gmail_audit_messageId: '',
        last_gmail_audit_recipient: '',
        last_gmail_audit_error: ''
      }));
      setGoogleConnected(false);
      setAuthenticatedEmail('');
      setAuditResult(null);
      setSuccessMsg('Conta desconectada com sucesso. Você pode reconectar agora.');
    } catch (err: any) {
      setError(`Erro ao desconectar: ${err.message}`);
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
          adminUsername: sessionStorage.getItem('adminUsername'),
          adminPassword: sessionStorage.getItem('adminPassword'),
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
              <p style="font-size: 14px; line-height: 1.5; color: #cccccc;">Data e Hora de Envio: <strong>\${new Date().toLocaleString('pt-BR')}</strong></p>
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
      const { adminSave } = await import('../../../utils/adminApi');
      const result = await adminSave('crm_config', 'settings', {
        emailSenderName: formData.emailSenderName,
        emailSenderAddress: formData.emailSenderAddress,
        emailCopyTo: formData.emailCopyTo,
        emailCopyToEnable: formData.emailCopyToEnable,
        accountType: formData.accountType,
        dailyLimit: Number(formData.dailyLimit),
        limitSafe: Number(formData.limitSafe),
        limitPause: formData.limitPause,
        limitAlert: formData.limitAlert,
        gmail_client_id: formData.gmail_client_id,
        gmail_client_secret: formData.gmail_client_secret,
        gmail_refresh_token: formData.gmail_refresh_token,
      });
      if (!result.success) throw new Error(result.error);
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
        
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-black/40 border border-white/5 p-4 rounded mb-6">
          {googleConnected ? (
            <div className="flex-1">
              <span className="text-xs text-green-400 font-oswald uppercase tracking-wider block">● CONTA CONECTADA</span>
              <span className="text-white text-base font-medium">{authenticatedEmail}</span>
              <div className="mt-2 text-xs font-barlow text-gray-400">
                Refresh Token: {formData.gmail_refresh_token ? <span className="text-green-400">✔ Ativo (Permanente)</span> : <span className="text-yellow-500">⚠ Ausente (Token Expirará)</span>}
              </div>
              {formData.last_gmail_audit_timestamp > 0 && (
                <div className="mt-2 border-t border-white/10 pt-2 text-xs font-barlow text-gray-400">
                  <div className="font-oswald uppercase tracking-wider mb-1">Último Teste Realizado:</div>
                  <div>Status: <strong className={formData.last_gmail_audit_status === 'SUCCESS' ? 'text-green-400' : 'text-red-400'}>{formData.last_gmail_audit_status}</strong></div>
                  <div>Destinatário: <span className="text-white">{formData.last_gmail_audit_recipient}</span></div>
                  <div>MessageId: <span className="text-white break-all">{formData.last_gmail_audit_messageId || 'N/A'}</span></div>
                  <div>Data: <span className="text-white">{new Date(formData.last_gmail_audit_timestamp).toLocaleString('pt-BR')}</span></div>
                  {formData.last_gmail_audit_error && <div className="text-red-400 mt-1">Erro: {formData.last_gmail_audit_error}</div>}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1">
              <span className="text-xs text-yellow-500 font-oswald uppercase tracking-wider block">● CONTA DESCONECTADA</span>
              <span className="text-gray-400 text-sm">Nenhuma conta Google vinculada aos fluxos de automação.</span>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button 
              type="button" 
              onClick={handleConnectGoogle}
              disabled={saving}
              className="w-full sm:w-auto bg-white hover:bg-gray-200 text-black px-5 py-2.5 font-oswald text-xs tracking-widest uppercase flex items-center justify-center gap-2 rounded transition-all shrink-0 cursor-pointer font-medium"
            >
              <i className="ph ph-google-logo text-base"></i> {googleConnected ? 'Reconectar Google' : 'Conectar Conta Google'}
            </button>
            {googleConnected && (
              <button 
                type="button" 
                onClick={handleDisconnectGoogle}
                disabled={saving}
                className="w-full sm:w-auto bg-transparent border border-red-500/50 hover:bg-red-500/10 text-red-400 px-5 py-2.5 font-oswald text-xs tracking-widest uppercase flex items-center justify-center gap-2 rounded transition-all shrink-0 cursor-pointer font-medium"
              >
                <i className="ph ph-x-circle text-base"></i> Desconectar
              </button>
            )}
            <button 
              type="button" 
              onClick={handleRunAudit}
              disabled={auditing || !googleConnected}
              className={`w-full sm:w-auto bg-transparent border px-5 py-2.5 font-oswald text-xs tracking-widest uppercase flex items-center justify-center gap-2 rounded transition-all shrink-0 font-medium ${
                googleConnected 
                  ? "border-[#ff4d00] hover:bg-[#ff4d00]/10 text-[#ff4d00] cursor-pointer" 
                  : "border-gray-600 text-gray-500 cursor-not-allowed"
              }`}
            >
              <i className="ph ph-shield-check text-base"></i> {auditing ? 'Auditando...' : 'Auditar Integração'}
            </button>
          </div>
        </div>

        {/* --- AUDIT RESULTS DISCOVERY PANEL --- */}
        {auditResult && (
          <div className="bg-black/60 border border-[#ff4d00]/20 p-5 rounded mb-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between border-b border-[#ff4d00]/20 pb-3 mb-4">
              <h4 className="font-oswald text-white text-sm uppercase tracking-widest flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff4d00] animate-pulse"></span>
                <span>Relatório de Auditoria e Diagnóstico de Workspace</span>
              </h4>
              <span className="text-[10px] text-gray-500 font-mono">{new Date(auditResult.timestamp).toLocaleString('pt-BR')}</span>
            </div>

            <div className="space-y-4">
              {/* PASSO 1 */}
              <div className="bg-[#0e0e0e] border border-white/5 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-oswald text-white uppercase tracking-wider">Passo 1: Validade do OAuth2 & Renovação</span>
                  <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${auditResult.step1_oauth2.status === 'SUCCESS' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {auditResult.step1_oauth2.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-barlow text-gray-400 mb-3">
                  <div>Access Token presente: <strong className="text-white">{auditResult.step1_oauth2.has_access_token ? 'Sim (✔)' : 'Não (✘)'}</strong></div>
                  <div>Refresh Token permanente: <strong className="text-white">{auditResult.step1_oauth2.has_refresh_token ? 'Sim (✔)' : 'Não (✘)'}</strong></div>
                  <div>Token Expirado: <strong className="text-white">{auditResult.step1_oauth2.is_expired ? 'Sim (Expirado)' : 'Não (Ativo)'}</strong></div>
                  <div>Data de Expiração: <strong className="text-white">{auditResult.step1_oauth2.expiry_date ? new Date(auditResult.step1_oauth2.expiry_date).toLocaleString('pt-BR') : 'N/A'}</strong></div>
                </div>
                {auditResult.step1_oauth2.renewal_test && (
                  <div className={`p-2.5 rounded text-xs font-mono border ${auditResult.step1_oauth2.renewal_test.success ? 'bg-green-950/20 text-green-400 border-green-900/30' : 'bg-red-950/20 text-red-400 border-red-900/30'}`}>
                    <div className="font-bold mb-1">Teste de Renovação Automática:</div>
                    <div>{auditResult.step1_oauth2.renewal_test.message || auditResult.step1_oauth2.renewal_test.error_message}</div>
                    {auditResult.step1_oauth2.renewal_test.location && (
                      <div className="text-[10px] text-gray-500 mt-1">Origem: {auditResult.step1_oauth2.renewal_test.location}</div>
                    )}
                  </div>
                )}
              </div>

              {/* PASSO 2 */}
              <div className="bg-[#0e0e0e] border border-white/5 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-oswald text-white uppercase tracking-wider">Passo 2: Gmail API Ativa no Google Cloud</span>
                  <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${auditResult.step2_gmail_api_status.status === 'SUCCESS' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {auditResult.step2_gmail_api_status.status}
                  </span>
                </div>
                <p className="text-xs font-barlow text-gray-400 mb-2">
                  A API do Gmail precisa estar habilitada no painel do desenvolvedor do Google Cloud correspondente ao seu Client ID.
                </p>
                <div className={`p-2.5 rounded text-xs font-mono border ${auditResult.step2_gmail_api_status.enabled ? 'bg-green-950/20 text-green-400 border-green-900/30' : 'bg-red-950/20 text-red-400 border-red-900/30'}`}>
                  {auditResult.step2_gmail_api_status.enabled ? (
                    <div>
                      <span className="font-bold text-green-400">Gmail API validada com sucesso!</span>
                      <div className="text-[11px] text-gray-400 mt-1">E-mail autenticado: {auditResult.step2_gmail_api_status.response?.emailAddress}</div>
                      <div className="text-[11px] text-gray-400">Total de Mensagens: {auditResult.step2_gmail_api_status.response?.messagesTotal || "0"}</div>
                    </div>
                  ) : (
                    <div>
                      <span className="font-bold text-red-400">Gmail API desabilitada ou com erros de escopo:</span>
                      <div className="mt-1 text-white">{auditResult.step2_gmail_api_status.error_message || auditResult.step2_gmail_api_status.message}</div>
                      <div className="text-[10px] text-gray-500 mt-1">Local do erro: {auditResult.step2_gmail_api_status.location || "Gmail endpoint"}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* PASSO 3 */}
              <div className="bg-[#0e0e0e] border border-white/5 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-oswald text-white uppercase tracking-wider">Passo 3: Compatibilidade de Client ID e Secret</span>
                  <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${auditResult.step3_credentials.status === 'SUCCESS' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {auditResult.step3_credentials.status}
                  </span>
                </div>
                <div className="text-xs font-barlow text-gray-400 space-y-1">
                  <div>Client ID cadastrado no Firestore: <strong className="text-white select-all">{auditResult.step3_credentials.details?.client_id}</strong></div>
                  <div>Client Secret cadastrado no Firestore: <strong className="text-white">{auditResult.step3_credentials.details?.client_secret_exists ? 'Sim (Configurado - Secreto)' : 'Não configurado'}</strong></div>
                  <div className="pt-1.5 text-gray-500 font-mono text-[11px]">{auditResult.step3_credentials.client_id_matching}</div>
                </div>
              </div>

              {/* PASSO 4 */}
              <div className="bg-[#0e0e0e] border border-white/5 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-oswald text-white uppercase tracking-wider">Passo 4: URI de Redirecionamento Autorizado</span>
                  <span className="text-[10px] font-oswald bg-green-500/10 text-green-400 border border-green-500/20 uppercase px-2 py-0.5 rounded">
                    {auditResult.step4_redirect_uri.status}
                  </span>
                </div>
                <p className="text-xs font-barlow text-gray-400 mb-2">
                  Você deve registrar exatamente esta URL de redirecionamento no Console do Google Cloud:
                </p>
                <div className="bg-black p-2 rounded border border-white/5 text-xs font-mono text-white select-all">
                  {auditResult.step4_redirect_uri.system_expected_uri}
                </div>
                <span className="text-[10px] text-gray-500 font-barlow mt-1.5 block leading-normal">{auditResult.step4_redirect_uri.details}</span>
              </div>

              {/* PASSO 5 */}
              <div className="bg-[#0e0e0e] border border-white/5 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-oswald text-white uppercase tracking-wider">Passo 5: Teste de Envio Real de E-mail</span>
                  <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${auditResult.step5_test_send.success ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {auditResult.step5_test_send.status}
                  </span>
                </div>
                <p className="text-xs font-barlow text-gray-400 mb-2">
                  Envia um e-mail com design HTML completo para o endereço de e-mail cadastrado do administrador (<strong className="text-white">ocristianogarcia@gmail.com</strong>).
                </p>
                <div className={`p-2.5 rounded text-xs font-mono border ${auditResult.step5_test_send.success ? 'bg-green-950/20 text-green-400 border-green-900/30' : 'bg-red-950/20 text-red-400 border-red-900/30'}`}>
                  {auditResult.step5_test_send.success ? (
                    <div>
                      <span className="font-bold text-green-400">E-mail de teste real enviado com sucesso!</span>
                      <div className="text-[11px] text-gray-400 mt-1">{auditResult.step5_test_send.message}</div>
                      <div className="text-[11px] text-gray-400 mt-1">MessageId: {auditResult.step5_test_send.messageId}</div>
                      {auditResult.step5_test_send.threadId && (
                        <div className="text-[11px] text-gray-400">ThreadId: {auditResult.step5_test_send.threadId}</div>
                      )}
                      <div className="text-[11px] text-gray-400 mt-2">Verifique a caixa de entrada ou spam de <strong>ocristianogarcia@gmail.com</strong>.</div>
                    </div>
                  ) : (
                    <div>
                      <span className="font-bold text-red-400">Erro de envio de e-mail:</span>
                      <div className="mt-1 text-white">{auditResult.step5_test_send.error_details?.message}</div>
                      {auditResult.step5_test_send.error_details?.location && (
                        <div className="text-[10px] text-gray-500 mt-1">Localização: {auditResult.step5_test_send.error_details.location} (linha do sendGmailEmail)</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-white/5 pt-6">
          <h4 className="font-oswald uppercase text-white tracking-wider text-xs mb-3 flex items-center gap-2">
            <span>🔐 Configuração de Renovação Permanente (OAuth2 Avançado)</span>
          </h4>
          <p className="text-xs text-gray-400 mb-4 font-barlow leading-relaxed">
            A conexão básica acima expira a cada 1 hora. Para garantir que o envio de e-mails automáticos de vendas/voucher continue funcionando em segundo plano sem expirar, configure um aplicativo OAuth 2.0 no seu Google Cloud Console, insira as credenciais abaixo e clique em vincular para obter um <strong>Refresh Token</strong> permanente.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Client ID do Google</label>
              <input 
                type="text" 
                value={formData.gmail_client_id}
                onChange={e => setFormData(prev => ({ ...prev, gmail_client_id: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-xs" 
                placeholder="Ex: 123456789-abc.apps.googleusercontent.com" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Client Secret do Google</label>
              <input 
                type="password" 
                value={formData.gmail_client_secret}
                onChange={e => setFormData(prev => ({ ...prev, gmail_client_secret: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-xs" 
                placeholder="GOCSPX-..." 
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Refresh Token permanente</label>
            <input 
              type="text" 
              value={formData.gmail_refresh_token}
              onChange={e => setFormData(prev => ({ ...prev, gmail_refresh_token: e.target.value }))}
              className="w-full bg-black border border-white/20 p-3 text-gray-400 focus:border-[#ff4d00] outline-none font-barlow text-xs" 
              placeholder="Virá automaticamente ao clicar abaixo, ou cole um token existente" 
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <button 
              type="button"
              onClick={handleInitiatePermanentOAuth}
              disabled={saving}
              className="w-full sm:w-auto bg-[#ff4d00] hover:bg-white text-black px-6 py-2.5 font-oswald text-xs tracking-widest uppercase rounded transition-all shrink-0 cursor-pointer font-medium"
            >
              Vincular com Refresh Token
            </button>
            <span className="text-[10px] text-gray-400 font-barlow leading-normal">
              URI de redirecionamento autorizada necessária no console do Google:<br />
              <code className="text-white bg-black p-1 rounded border border-white/5 select-all">{window.location.origin}/api/admin/auth/google/callback</code>
            </span>
          </div>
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

