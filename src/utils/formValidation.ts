// Form validation utilities with official validations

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
   const cleanLetters = trimmed.replace(/\s/g, '');
   if (cleanLetters.length < 4 || cleanLetters.length > 15) return false;
   if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(trimmed)) return false;
   return true;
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
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false; // CPFs com dígitos repetidos são inválidos
  
  // Algoritmo oficial de verificação de CPF
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i)) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9))) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i)) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10))) return false;
  
  return true;
}

export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0,3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6)}`;
  return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6,9)}-${digits.slice(9,11)}`;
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
  
  return formatted.substring(0, 15);
}

export function formatTextStartingWithCapital(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
