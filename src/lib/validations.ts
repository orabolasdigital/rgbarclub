export const formatName = (name: string): string => {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(word => {
      if (word.length <= 2) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export const validateName = (name: string): { isValid: boolean; message: string; formatted: string } => {
  const formatted = formatName(name);
  if (formatted.length < 3) {
    return { isValid: false, message: 'Nome deve ter pelo menos 3 caracteres', formatted };
  }
  if (/[0-9]/.test(formatted)) {
    return { isValid: false, message: 'Nome não pode conter números', formatted };
  }
  const emojiRegex = /[\uD800-\uDBFF][\uDC00-\uDFFF]|\u2600-\u27FF|\u2B50|\u2B06/;
  if (emojiRegex.test(formatted)) {
    return { isValid: false, message: 'Nome não pode conter emojis', formatted };
  }
  const specialCharsRegex = /[!@#$%^&*()_+=\[\]{};':"\\|,.<>\/?]+/;
  if (specialCharsRegex.test(formatted)) {
    return { isValid: false, message: 'Nome não pode conter caracteres especiais', formatted };
  }
  return { isValid: true, message: '', formatted };
};

export const formatEmail = (email: string): string => {
  return email.trim().toLowerCase();
};

export const validateEmail = (email: string): { isValid: boolean; message: string; formatted: string } => {
  const formatted = formatEmail(email);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(formatted)) {
    return { isValid: false, message: 'E-mail inválido', formatted };
  }
  return { isValid: true, message: '', formatted };
};

export const formatPhone = (phone: string): string => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10 || cleaned.length === 11) {
    cleaned = '55' + cleaned;
  }
  if (cleaned.length > 0 && !cleaned.startsWith('+')) {
    cleaned = '+' + cleaned;
  }
  return cleaned;
};

export const validatePhone = (phone: string): { isValid: boolean; message: string; formatted: string } => {
  const cleaned = phone.replace(/\D/g, '');
  const formatted = formatPhone(phone);
  
  const fakeSequences = [
    '11111111111', '22222222222', '33333333333', '44444444444', 
    '55555555555', '66666666666', '77777777777', '88888888888', 
    '99999999999', '00000000000', '123456789'
  ];

  if (cleaned.length < 10) {
    return { isValid: false, message: 'Telefone deve ter código de área e número', formatted };
  }
  
  let numberToCheck = cleaned;
  if (cleaned.startsWith('55') && cleaned.length > 11) {
    numberToCheck = cleaned.substring(2);
  }

  for (const seq of fakeSequences) {
    if (numberToCheck.includes(seq)) {
      return { isValid: false, message: 'Telefone inválido (sequência repetida)', formatted };
    }
  }

  return { isValid: true, message: '', formatted };
};

export const formatCPF = (cpf: string): string => {
  return cpf.replace(/\D/g, '');
};

export const validateCPF = (cpf: string): { isValid: boolean; message: string; formatted: string } => {
  const formatted = formatCPF(cpf);
  
  if (formatted.length !== 11) {
    return { isValid: false, message: 'CPF deve conter 11 dígitos', formatted };
  }

  const fakeSequences = [
    '00000000000', '11111111111', '22222222222', '33333333333', 
    '44444444444', '55555555555', '66666666666', '77777777777', 
    '88888888888', '99999999999'
  ];

  if (fakeSequences.includes(formatted)) {
    return { isValid: false, message: 'CPF inválido', formatted };
  }

  let sum = 0;
  let remainder;

  for (let i = 1; i <= 9; i++) {
    sum = sum + parseInt(formatted.substring(i - 1, i)) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if ((remainder === 10) || (remainder === 11)) remainder = 0;
  if (remainder !== parseInt(formatted.substring(9, 10))) {
    return { isValid: false, message: 'CPF inválido', formatted };
  }

  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum = sum + parseInt(formatted.substring(i - 1, i)) * (12 - i);
  }
  remainder = (sum * 10) % 11;
  if ((remainder === 10) || (remainder === 11)) remainder = 0;
  if (remainder !== parseInt(formatted.substring(10, 11))) {
    return { isValid: false, message: 'CPF inválido', formatted };
  }

  return { isValid: true, message: '', formatted };
};
