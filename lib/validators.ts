/**
 * Validadores e utilitários de segurança para a API PIX
 */

/**
 * Valida se um e-mail é válido
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida e limpa um CPF
 */
export function validateCPF(cpf: string): string | null {
  const cleanCPF = cpf.replace(/\D/g, '');
  
  if (cleanCPF.length !== 11) {
    return null;
  }

  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{10}$/.test(cleanCPF)) {
    return null;
  }

  // Validação dos dígitos verificadores
  let sum = 0;
  let remainder;

  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleanCPF.substring(9, 10))) return null;

  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleanCPF.substring(10, 11))) return null;

  return cleanCPF;
}

/**
 * Valida e limpa um CNPJ
 */
export function validateCNPJ(cnpj: string): string | null {
  const cleanCNPJ = cnpj.replace(/\D/g, '');
  
  if (cleanCNPJ.length !== 14) {
    return null;
  }

  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
    return null;
  }

  // Validação dos dígitos verificadores
  let length = cleanCNPJ.length - 2;
  let numbers = cleanCNPJ.substring(0, length);
  const digits = cleanCNPJ.substring(length);
  let sum = 0;
  let pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(0))) return null;

  length = length + 1;
  numbers = cleanCNPJ.substring(0, length);
  sum = 0;
  pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(1))) return null;

  return cleanCNPJ;
}

/**
 * Valida CPF ou CNPJ
 */
export function validateDocument(document: string): string | null {
  const cleanDoc = document.replace(/\D/g, '');
  
  if (cleanDoc.length === 11) {
    return validateCPF(cleanDoc);
  } else if (cleanDoc.length === 14) {
    return validateCNPJ(cleanDoc);
  }
  
  return null;
}

/**
 * Valida e formata um telefone brasileiro
 */
export function validatePhone(phone: string): string | null {
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Remove código do país se presente
  let phoneNumber = cleanPhone;
  if (phoneNumber.startsWith('55')) {
    phoneNumber = phoneNumber.substring(2);
  }
  
  // Remove zeros à esquerda
  phoneNumber = phoneNumber.replace(/^0+/, '');
  
  // Valida tamanho (10 ou 11 dígitos)
  if (phoneNumber.length < 10 || phoneNumber.length > 11) {
    return null;
  }
  
  // Retorna com código do país
  return '55' + phoneNumber;
}

/**
 * Valida valor em centavos
 */
export function validateAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= 999999999; // Máximo ~R$ 10 milhões
}

/**
 * Sanitiza string removendo caracteres especiais perigosos
 */
export function sanitizeString(input: string, maxLength: number = 255): string {
  return input
    .trim()
    .substring(0, maxLength)
    .replace(/[<>\"']/g, ''); // Remove caracteres que podem causar XSS
}

/**
 * Valida UUID v4
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Interface para validação de payload da requisição
 */
export interface ValidatePixRequestResult {
  isValid: boolean;
  errors: string[];
  sanitized?: {
    email: string;
    phone: string | null;
    document: string | null;
    name: string;
    selected_bumps?: string;
    client_ip?: string;
  };
}

/**
 * Valida o payload completo da requisição de geração de PIX
 */
export function validatePixRequest(body: any): ValidatePixRequestResult {
  const errors: string[] = [];

  // Validação de campos obrigatórios
  if (!body.email) {
    errors.push('Campo "email" é obrigatório');
  // } else if (!isValidEmail(body.email)) {
  //   errors.push('E-mail inválido');
  }

  if (!body.name) {
    body.name = 'Cliente'
    // errors.push('Campo "name" é obrigatório');
  }

  // Validação de documento (opcional, mas se fornecido deve ser válido)
  let validatedDocument: string | null = null;
  if (body.document) {
    validatedDocument = validateDocument(body.document);
    if (!validatedDocument) {
      errors.push('CPF/CNPJ inválido');
    }
  }

  // Validação de telefone (opcional, mas se fornecido deve ser válido)
  let validatedPhone: string | null = null;
  if (body.phone) {
    validatedPhone = validatePhone(body.phone);
    // if (!validatedPhone) {
    //   errors.push('Telefone inválido');
    // }
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: [],
    sanitized: {
      email: sanitizeString(body.email.toLowerCase(), 255),
      phone: validatedPhone,
      document: validatedDocument,
      name: sanitizeString(body.name, 100),
      selected_bumps: body.selected_bumps ? JSON.stringify(body.selected_bumps) : undefined,
      client_ip: body.clientIp,
    },
  };
}
