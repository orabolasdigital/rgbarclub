// Form validation utilities

export function hasRepeatedSequences(str: string): boolean {
  // Verifies if there is a sequence of 3 or more identical characters
  if (/(.)\1{2,}/.test(str)) return true;
  // Verify simple repetitive words or sequences
  const words = str.toLowerCase().split(/\s+/);
  if (words.length > 1) {
      if (words[0] === words[1]) return true;
  }
  return false;
}

export function isValidName(name: string): boolean {
   if (!name || name.trim().length < 2) return false;
   // No numbers, no special chars, just letters, spaces and accents
   if (!/^[a-zA-ZÀ-ÿ\s]+$/.test(name)) return false;
   if (hasRepeatedSequences(name)) return false;
   return true;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return false;
  if (hasRepeatedSequences(email.split('@')[0])) return false;
  return true;
}

export function isValidWhatsApp(phone: string): boolean {
  if (!phone) return false;
  const raw = phone.replace(/[^\d+]/g, '');
  const digits = raw.replace(/\D/g, '');
  
  if (digits.length < 10) return false; // At least 10 chars for any phone
  
  if (hasRepeatedSequences(digits)) return false;
  return true; 
}

export function formatWhatsApp(phone: string): string {
  // Allow + at the beginning, otherwise clear non-digits
  let clean = phone.replace(/[^\d+]/g, '');
  
  // Ensure + is only at the beginning
  if (clean.indexOf('+') > 0) {
    clean = clean.replace(/\+/g, (match, offset) => offset === 0 ? '+' : '');
  }
  
  return clean;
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
  return name.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function formatTextStartingWithCapital(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
