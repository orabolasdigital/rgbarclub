// Form validation utilities with official validations

// Blocklist of common conversational words/phrases/questions that indicate chat text or queries rather than a real person's name
const NON_NAME_PATTERNS = [
  /\b(como|qual|onde|quando|porque|porquê|por que|quanto|quais|quem|cuja|cujo)\b/i,
  /\b(gostaria|saber|duvida|dúvida|ajuda|socorro|informação|informacao|pergunta|quero)\b/i,
  /\b(ola|olá|bom dia|boa tarde|boa noite|tudo bem|tudo bom|alguém|alguem)\b/i,
  /\b(tem vaga|tem ingresso|qual valor|quanto custa|valor do|preco do|preço do)\b/i,
  /\b(agendar|comprar|cancelar|resgatar|pagar|pix|cartao|cartão|boleto)\b/i,
  /\b(teste|testando|asdf|qwerty|zxcv|lkjh|poiu)\b/i,
  /\b(por favor|obrigado|obrigada|valeu|brigado|brigada)\b/i,
  /\b(whatsapp|telefone|email|e-mail|senha|link|site|horario|horário|endereço|endereco)\b/i,
];

export function hasRepeatedSequences(str: string): boolean {
  // Verifies if there is a sequence of 3 or more identical characters
  if (/(.)\1{2,}/.test(str)) return true;
  const words = str.toLowerCase().split(/\s+/);
  if (words.length > 1) {
      if (words[0] === words[1]) return true;
  }
  return false;
}

export function isValidName(name: string): boolean {
   if (!name) return false;
   const trimmed = name.trim();
   
   // Must contain only letters (with PT accents) and spaces
   if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(trimmed)) return false;

   // Length between 4 and 20 characters
   if (trimmed.length < 4 || trimmed.length > 20) return false;

   const cleanLetters = trimmed.replace(/\s/g, '');
   if (cleanLetters.length < 4 || cleanLetters.length > 20) return false;

   // Repeated sequences check
   if (hasRepeatedSequences(trimmed)) return false;

   // Intelligent check: Reject questions or phrases
   const lower = trimmed.toLowerCase();
   for (const pattern of NON_NAME_PATTERNS) {
     if (pattern.test(lower)) return false;
   }

   // At least one vowel required
   if (!/[aeiouáéíóúâêîôûãõàèìòùäëïöü]/i.test(cleanLetters)) return false;

   return true;
}

export function formatName(name: string): string {
  if (!name) return '';
  const cleaned = name.replace(/[^a-zA-Z\u00C0-\u00FF\s]/g, '');
  const words = cleaned.trim().replace(/\s+/g, ' ').split(' ');
  const formatted = words
    .map(word => {
      if (word.length === 0) return '';
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
  
  return formatted.substring(0, 20);
}

export function validateName(name: string, fieldName: string = 'Nome'): { isValid: boolean; message: string; formatted: string } {
  const formatted = formatName(name);
  if (!name || name.trim().length === 0) {
    return { isValid: false, message: `${fieldName} é obrigatório`, formatted };
  }

  const trimmed = name.trim();

  if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(trimmed)) {
    return { isValid: false, message: `${fieldName} deve conter apenas letras (sem números ou símbolos)`, formatted };
  }

  const cleanLetters = trimmed.replace(/\s/g, '');
  if (cleanLetters.length < 4) {
    return { isValid: false, message: `${fieldName} deve ter no mínimo 4 letras`, formatted };
  }

  if (cleanLetters.length > 20 || trimmed.length > 20) {
    return { isValid: false, message: `${fieldName} deve ter no máximo 20 caracteres`, formatted };
  }

  if (hasRepeatedSequences(trimmed)) {
    return { isValid: false, message: `Insira um ${fieldName.toLowerCase()} válido (sem repetições)`, formatted };
  }

  const lower = trimmed.toLowerCase();
  for (const pattern of NON_NAME_PATTERNS) {
    if (pattern.test(lower)) {
      return { isValid: false, message: `Digite apenas o ${fieldName.toLowerCase()} (não digite frases ou perguntas)`, formatted };
    }
  }

  if (!/[aeiouáéíóúâêîôûãõàèìòùäëïöü]/i.test(cleanLetters)) {
    return { isValid: false, message: `Insira um ${fieldName.toLowerCase()} válido`, formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function validateSobrenome(sobrenome: string): { isValid: boolean; message: string; formatted: string } {
  return validateName(sobrenome, 'Sobrenome');
}

export const VALID_BRAZILIAN_DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, // SP
  21, 22, 24,                         // RJ
  27, 28,                             // ES
  31, 32, 33, 34, 35, 37, 38,         // MG
  41, 42, 43, 44, 45, 46,             // PR
  47, 48, 49,                         // SC
  51, 53, 54, 55,                     // RS
  61,                                 // DF
  62, 64,                             // GO
  63,                                 // TO
  65, 66,                             // MT
  67,                                 // MS
  68,                                 // AC
  69,                                 // RO
  71, 73, 74, 75, 77,                 // BA
  79,                                 // SE
  81, 87,                             // PE
  82,                                 // AL
  83,                                 // PB
  84,                                 // RN
  85, 88,                             // CE
  86, 89,                             // PI
  91, 93, 94,                         // PA
  92, 97,                             // AM
  95,                                 // RR
  96,                                 // AP
  98, 99                              // MA
]);

export const BLOCKED_EMAILS = [
  'andergomes.sp@gmail.com',
  'andergomes.sp@gmail',
  'andergomesx@gmail.com',
  'rgbarclubleather@gmail.com',
  // Contatos e e-mails bloqueados para cadastro e acesso:
  'aaa@yahoo.com',
  'adrianinhogurulhos@gmail.com',
  'aisian_brito@hotmail.com',
  'alexandrepusch14@gmail.com',
  'andersonfranceschini64@gmail.com',
  'andreo@gmail.com',
  'arthurgsanches98@gmail.con',
  'cadusp@usp.br',
  'carvalho1.tiago@gmail.com',
  'causa@usp.br',
  'coelhogustav@gmail.com',
  'comissariomarcosherwig@gmail.com',
  'danibotelho101223@gmail.com',
  'danielapolloh869@icloud.com',
  'delcigomes88@gmail.com',
  'diasevangivaldo373@gmail.com',
  'eduardo@usp.br',
  'englishmaster@ig.com.br',
  'errantedirtyroulette@gmail.com',
  'fabioisrael@hotamail.com',
  'fatoctbap@gotmail.com',
  'fe-henmrique@hotmail.com',
  'fernandofdimiao@gmail.com',
  'fishgiro@hotmail.co',
  'gabrielcabralpt@gmail.com',
  'gigho@glail.com',
  'glsbus@yahoo.com',
  'guestevam@seventhinkers.com',
  'guiilhermeyago@yahoo.com',
  'heeygus@icloud.com',
  'incognito.discr@outlook.com',
  'infinitykitchenmex@gmail.com',
  'isaqueoliver10@hmail.com',
  'jleme888@gmail.com',
  'joaogaspa.brr@gmail.com',
  'joaogaspar.br@gmail.co',
  'jon.holguon17@gmail.com',
  'jonesmiguelsouza@gmail.com',
  'josenirsous@uol.com.br',
  'juliomaia8@proton.com',
  'juliomassoterapeutacesar@gmail.com',
  'jun.ju@hotmail.com',
  'junior@gmail.com',
  'kleberparta@hotmail.com',
  'leandromuradj.free@gmail.com',
  'leomrlima@gmail.com',
  'leonardoleo6641@gmail.com',
  'levi.tavares.jr@gmail.com',
  'levitavares@globo.com',
  'limaferreirajoelson@gmail.com',
  'litosp2020@otmail.com',
  'loastoloasto&@gmail.com',
  'loirodotadosubisso@gmail.com',
  'lucasbrazz000@outlook.com',
  'lucasfrwncisco80@hotmail.com',
  'lucca_guy@gmail.com',
  'marciopereiraoliveira93@gmail.com',
  'markuslevu@gmail.com',
  'martinswalisson39@gmail.com',
  'matheustoledodecampos@gmail.com',
  'mhgobbi@hot.com',
  'mr.gratida@gmail.com',
  'naotem@gmail.com',
  'nd@gmail.com',
  'nyllsouza@gmail.com',
  'o_quim99@yahoo.com',
  'orabolds@gmail.com',
  'osmarferreiraosmar82@gmail.com',
  'oswaldo2020h@gmail.com',
  'pablohenrickleite@gmail.com',
  'paulinhacd@proton.me',
  'paulo.everton@live.com',
  'pauloramos1996@hotmai.com',
  'pedro_tancini@gmail.com',
  'pedroasi7@gmail.com',
  'penetra@gmail.com',
  'praianosol2012@outlook.com',
  'reinaldoarteixeira@gmail.co',
  'renata.2013.freitas@gmail.com',
  'rodrigovedeschi@gmail.com',
  'rogger.fernandes10@gmail.co',
  'samuel.pereir.2012@gmail.com',
  'silvaarcanjo_6@hotmai.com',
  'silverthechoixe@gmail.com',
  'snsj@gmail.com',
  'spicom83@gmail.com.br',
  'ssabatine@hotmai.com',
  'summerdado10@hotmail.com',
  'teusil2013@gmail.com',
  'tgoncalves2__@gmail.com',
  'thiago.tavares.silva98@gmail.com',
  'vitor.neri93@icloud.com.br',
  'yousaf@gamil.com'
];

export function isBlockedEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  if (BLOCKED_EMAILS.includes(clean)) return true;
  if (clean.startsWith('andergomes.sp@') || clean.startsWith('andergomesx@')) return true;
  return false;
}

export const BLOCKED_PHONES = [
  '11983353793',
  '5511983353793',
  '983353793'
];

export function isBlockedPhone(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  if (BLOCKED_PHONES.some(p => digits.includes(p) || digits === p)) return true;
  return false;
}

export const BLOCKED_CPFS = [
  '10213960877'
];

export function isBlockedCPF(cpf: string): boolean {
  if (!cpf) return false;
  const digits = cpf.replace(/\D/g, '');
  return BLOCKED_CPFS.includes(digits);
}

// Provedores e domínios permitidos em todos os cadastros e formulários do sistema:
// 1. Gmail / Google: @gmail.com
// 2. Microsoft Outlook: @outlook.com, @outlook.com.br
// 3. Hotmail / Microsoft: @hotmail.com, @hotmail.com.br
// 4. Yahoo Mail: @yahoo.com.br, @yahoo.com
// 5. iCloud Mail / Apple: @icloud.com, @me.com, @mac.com
// 6. UOL Mail: @uol.com.br
// 7. BOL Mail: @bol.com.br
// 8. Terra Mail: @terra.com.br
// 9. Globo / antigos e-mails Globo: @globo.com, @globomail.com
// 10. iG Mail: @ig.com.br
// 11. Live / Microsoft: @live.com, @live.com.br
// 12. MSN / Microsoft: @msn.com
// 13. AOL Mail: @aol.com
export const ALLOWED_EMAIL_DOMAINS = [
  'gmail.com',
  'outlook.com',
  'outlook.com.br',
  'hotmail.com',
  'hotmail.com.br',
  'yahoo.com.br',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'uol.com.br',
  'bol.com.br',
  'terra.com.br',
  'globo.com',
  'globomail.com',
  'ig.com.br',
  'live.com',
  'live.com.br',
  'msn.com',
  'aol.com'
] as const;

export const ALLOWED_EMAIL_DOMAINS_SET = new Set<string>(ALLOWED_EMAIL_DOMAINS);

export function isAllowedEmailDomain(emailOrDomain: string): boolean {
  if (!emailOrDomain) return false;
  let domain = emailOrDomain.trim().toLowerCase();
  if (domain.includes('@')) {
    const parts = domain.split('@');
    domain = parts[parts.length - 1];
  }
  return ALLOWED_EMAIL_DOMAINS_SET.has(domain);
}

export function isValidEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  
  if (isBlockedEmail(clean)) return false;

  // Basic structure
  if (clean.includes(' ') || clean.includes(',') || clean.includes(';') || clean.includes('/') || clean.includes('\\')) return false;
  if (clean.includes('..') || clean.includes('@.') || clean.includes('.@')) return false;

  const parts = clean.split('@');
  if (parts.length !== 2) return false;

  const [user, domain] = parts;
  if (!user || user.length < 2 || !domain || domain.length < 3) return false;
  if (user.startsWith('.') || user.endsWith('.')) return false;

  // User regex
  if (!/^[a-z0-9._%+-]+$/.test(user)) return false;

  // Domain structure: must have at least one dot
  if (!domain.includes('.')) return false;
  if (domain.startsWith('.') || domain.endsWith('.')) return false;

  const domainParts = domain.split('.');
  if (domainParts.some(p => p.length < 2)) return false;

  const tld = domainParts[domainParts.length - 1];
  if (!/^[a-z]{2,}$/.test(tld)) return false;

  // Detect common domain typos
  const invalidTlds = ['con', 'cm', 'cpm', 'comm', 'coom', 'gmai', 'hotmial', 'yaho'];
  if (invalidTlds.includes(tld)) return false;

  const commonTypos = ['gmai.com', 'gmaill.com', 'gamil.com', 'gmial.com', 'gmeil.com', 'gmail.com.br', 'hotmial.com', 'hotmaill.com', 'hotmai.com', 'outlok.com', 'yaho.com', 'yahooo.com'];
  if (commonTypos.includes(domain)) return false;

  // Block disposable email domains
  const disposable = ['mailinator.com', 'yopmail.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'sharklasers.com', 'dispostable.com', 'trashmail.com', 'throwawaymail.com', 'maildrop.cc', 'temp-mail.org', 'fakeinbox.com'];
  if (disposable.includes(domain)) return false;

  // Detect repeating dummy sequences
  if (/^([a-z0-9])\1{4,}@/.test(clean)) return false;

  // Verificar se o provedor do e-mail pertence aos servidores autorizados
  if (!ALLOWED_EMAIL_DOMAINS_SET.has(domain)) {
    return false;
  }

  return true;
}

export function isValidWhatsApp(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  if (isBlockedPhone(digits)) return false;
  
  if (/(.)\1{5,}/.test(digits)) return false;
  
  let localNumber = digits;
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    localNumber = digits.substring(2);
  }

  if (localNumber.length !== 10 && localNumber.length !== 11) return false;
  const ddd = parseInt(localNumber.substring(0, 2), 10);
  if (!VALID_BRAZILIAN_DDDS.has(ddd)) return false;
  if (localNumber.length === 11 && localNumber[2] !== '9') return false;
  
  return true;
}

export function formatWhatsApp(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if ((cleaned.length === 10 || cleaned.length === 11) && !cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  return cleaned;
}

export function validateCPF(cpf: string): boolean {
  if (!cpf) return false;
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  
  if (isBlockedCPF(clean)) return false;

  // Rejeita todos os 11 dígitos iguais (00000000000, 11111111111, etc.)
  if (/^(\d)\1{10}$/.test(clean)) return false;

  // Rejeita sequências conhecidas de testes ou números falsos comuns
  const fakeSequences = [
    '00000000000', '11111111111', '22222222222', '33333333333', 
    '44444444444', '55555555555', '66666666666', '77777777777', 
    '88888888888', '99999999999', '12345678909', '01234567890',
    '98765432100', '12345678900', '00000000191', '12345678910',
    '11122233344', '01010101010', '12121212121'
  ];
  if (fakeSequences.includes(clean)) return false;
  
  // Validação oficial do 1º dígito verificador (Módulo 11)
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9), 10)) return false;
  
  // Validação oficial do 2º dígito verificador (Módulo 11)
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10), 10)) return false;
  
  return true;
}

export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0,3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6)}`;
  return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6,9)}-${digits.slice(9,11)}`;
}

export function formatEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): { isValid: boolean; message: string; formatted: string } {
  if (!email || !email.trim()) {
    return { isValid: false, message: 'E-mail é obrigatório', formatted: '' };
  }
  const formatted = formatEmail(email);

  if (isBlockedEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail não é permitido para cadastro de clientes', formatted };
  }

  if (formatted.includes(' ') || formatted.includes(',') || formatted.includes(';') || formatted.includes('/') || formatted.includes('\\')) {
    return { isValid: false, message: 'E-mail contém caracteres inválidos (espaços ou símbolos)', formatted };
  }

  if (formatted.includes('..') || formatted.includes('@.') || formatted.includes('.@')) {
    return { isValid: false, message: 'E-mail com sequência de pontos inválida', formatted };
  }

  const parts = formatted.split('@');
  if (parts.length === 1) {
    return { isValid: false, message: 'E-mail inválido: falta o "@" no endereço', formatted };
  }
  if (parts.length > 2) {
    return { isValid: false, message: 'E-mail inválido: contém múltiplos símbolos "@"', formatted };
  }

  const [user, domain] = parts;
  if (!user || user.length < 2) {
    return { isValid: false, message: 'Nome de usuário do e-mail muito curto antes do @', formatted };
  }
  if (!domain || !domain.includes('.')) {
    return { isValid: false, message: 'Domínio do e-mail incompleto (ex: .com ou .com.br)', formatted };
  }

  const domainParts = domain.split('.');
  const tld = domainParts[domainParts.length - 1];
  if (['con', 'cm', 'cpm', 'comm', 'coom'].includes(tld)) {
    return { isValid: false, message: `Final de e-mail inválido ".${tld}". Você quis dizer ".com"?`, formatted };
  }

  // Verificação de provedor/servidor de e-mail autorizado
  if (!isAllowedEmailDomain(domain)) {
    return { 
      isValid: false, 
      message: 'O servidor de e-mail não é válido. Provedores aceitos: Gmail, Outlook, Hotmail, Yahoo, iCloud, UOL, BOL, Terra, Globo, iG, Live, MSN ou AOL.', 
      formatted 
    };
  }

  if (isBlockedEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail é inválido. Por favor, utilize um e-mail válido.', formatted };
  }

  if (!isValidEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail é inválido. Verifique os dados digitados.', formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function formatCPFPlain(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

export function validateCPFDetailed(cpf: string): { isValid: boolean; message: string; formatted: string } {
  if (!cpf) {
    return { isValid: false, message: 'CPF é obrigatório', formatted: '' };
  }
  const clean = cpf.replace(/\D/g, '');
  const formatted = formatCPF(clean);
  
  if (clean.length === 0) {
    return { isValid: false, message: 'CPF é obrigatório', formatted: '' };
  }

  if (isBlockedCPF(clean)) {
    return { isValid: false, message: 'Este CPF não é permitido para cadastro de clientes', formatted };
  }

  if (clean.length !== 11) {
    return { isValid: false, message: 'CPF deve conter exatamente 11 dígitos', formatted };
  }
  if (/^(\d)\1{10}$/.test(clean)) {
    return { isValid: false, message: 'CPF inválido (todos os dígitos repetidos)', formatted };
  }
  
  if (!validateCPF(clean)) {
    return { isValid: false, message: 'CPF inválido ou falso. Verifique os dígitos digitados.', formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function formatPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if ((cleaned.length === 10 || cleaned.length === 11) && !cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  return cleaned;
}

export function validatePhone(phone: string): { isValid: boolean; message: string; formatted: string } {
  const cleaned = phone.replace(/\D/g, '');
  const formatted = formatPhone(phone);
  
  if (!phone || cleaned.length === 0) {
    return { isValid: false, message: 'WhatsApp é obrigatório', formatted: '' };
  }

  if (isBlockedPhone(cleaned)) {
    return { isValid: false, message: 'Este WhatsApp não é permitido para cadastro de clientes', formatted };
  }

  let localNumber = cleaned;
  if (cleaned.startsWith('55') && (cleaned.length === 12 || cleaned.length === 13)) {
    localNumber = cleaned.substring(2);
  }

  if (localNumber.length < 10) {
    return { isValid: false, message: 'WhatsApp incompleto: informe o DDD e o número (mínimo 10 dígitos)', formatted };
  }
  if (localNumber.length > 11) {
    return { isValid: false, message: 'WhatsApp deve ter no máximo 11 dígitos com DDD', formatted };
  }

  const ddd = parseInt(localNumber.substring(0, 2), 10);
  if (!VALID_BRAZILIAN_DDDS.has(ddd)) {
    return { isValid: false, message: `DDD (${localNumber.substring(0, 2)}) inválido. Informe um DDD brasileiro válido.`, formatted };
  }

  if (localNumber.length === 11) {
    if (localNumber[2] !== '9') {
      return { isValid: false, message: 'Celular com DDD deve iniciar com o dígito 9', formatted };
    }
    if (['0', '1'].includes(localNumber[3])) {
      return { isValid: false, message: 'Número de celular inválido após o dígito 9', formatted };
    }
  }

  if (/^(\d)\1{9,10}$/.test(localNumber)) {
    return { isValid: false, message: 'Número de WhatsApp inválido (todos os dígitos repetidos)', formatted };
  }

  if (/(.)\1{5,}/.test(localNumber)) {
    return { isValid: false, message: 'Número inválido (muitos dígitos repetidos em sequência)', formatted };
  }

  const fakePhones = [
    '11999999999', '11988888888', '11977777777', '11966666666', '11955555555',
    '11944444444', '11933333333', '11922222222', '11911111111', '11900000000',
    '12345678901', '1234567890', '9876543210'
  ];
  if (fakePhones.includes(localNumber)) {
    return { isValid: false, message: 'Número de WhatsApp de teste ou falso não permitido', formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function formatTextStartingWithCapital(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
