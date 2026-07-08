export const formatName = (name: string): string => {
  if (!name) return '';
  const cleaned = name.replace(/[^a-zA-Z\u00C0-\u00FF\s]/g, '');
  const words = cleaned.trim().replace(/\s+/g, ' ').split(' ');
  const formatted = words
    .map(word => {
      if (word.length === 0) return '';
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
  
  return formatted.substring(0, 15);
};

export const validateName = (name: string): { isValid: boolean; message: string; formatted: string } => {
  const formatted = formatName(name);
  if (!name || name.trim().length === 0) {
    return { isValid: false, message: 'Campo obrigatório', formatted };
  }
  const cleanLetters = formatted.replace(/\s/g, '');
  if (cleanLetters.length < 4) {
    return { isValid: false, message: 'Nome/Sobrenome deve conter no mínimo 4 letras', formatted };
  }
  if (cleanLetters.length > 15) {
    return { isValid: false, message: 'Nome/Sobrenome deve conter no máximo 15 letras', formatted };
  }
  if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(formatted)) {
    return { isValid: false, message: 'Deve conter apenas letras e acentuação', formatted };
  }
  return { isValid: true, message: '', formatted };
};

export const formatEmail = (email: string): string => {
  return email.trim().toLowerCase();
};

export const validateEmail = (email: string): { isValid: boolean; message: string; formatted: string } => {
  const formatted = formatEmail(email);
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(formatted)) {
    return { isValid: false, message: 'E-mail inválido', formatted };
  }
  return { isValid: true, message: '', formatted };
};

export const formatPhone = (phone: string): string => {
  let cleaned = phone.replace(/\D/g, '');
  if ((cleaned.length === 10 || cleaned.length === 11) && !cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  return cleaned;
};

export const validatePhone = (phone: string): { isValid: boolean; message: string; formatted: string } => {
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
