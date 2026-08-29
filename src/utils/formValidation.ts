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

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) return false;
  return true;
}

export function isValidWhatsApp(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  
  if (/(.)\1{5,}/.test(digits)) return false;
  
  if (digits.startsWith('55')) {
    const local = digits.substring(2);
    if (local.length !== 10 && local.length !== 11) return false;
    const ddd = parseInt(local.substring(0, 2), 10);
    if (ddd < 11 || ddd > 99) return false;
    if (local.length === 11 && local[2] !== '9') return false;
  } else {
    if (digits.length !== 10 && digits.length !== 11) return false;
    const ddd = parseInt(digits.substring(0, 2), 10);
    if (ddd < 11 || ddd > 99) return false;
    if (digits.length === 11 && digits[2] !== '9') return false;
  }
  
  if (digits.length < 10 || digits.length > 15) return false;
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
  const formatted = formatEmail(email);
  if (!isValidEmail(formatted)) {
    return { isValid: false, message: 'E-mail inválido', formatted };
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
    return { isValid: false, message: 'WhatsApp é obrigatório', formatted };
  }
  if (/(.)\1{5,}/.test(cleaned)) {
    return { isValid: false, message: 'Número inválido (dígitos repetidos)', formatted };
  }
  if (formatted.startsWith('55')) {
    const localNumber = formatted.substring(2);
    if (localNumber.length !== 10 && localNumber.length !== 11) {
      return { isValid: false, message: 'Número brasileiro inválido', formatted };
    }
    const ddd = parseInt(localNumber.substring(0, 2), 10);
    if (ddd < 11 || ddd > 99) {
      return { isValid: false, message: 'DDD inválido', formatted };
    }
    if (localNumber.length === 11 && localNumber[2] !== '9') {
      return { isValid: false, message: 'Celular deve iniciar com o dígito 9', formatted };
    }
  } else {
    if (cleaned.length < 10 || cleaned.length > 15) {
      return { isValid: false, message: 'Número de WhatsApp inválido', formatted };
    }
  }
  return { isValid: true, message: '', formatted };
}

export function formatTextStartingWithCapital(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
