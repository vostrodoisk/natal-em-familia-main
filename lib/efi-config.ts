/**
 * Configuração do SDK Efí Banking para API PIX
 * 
 * Variáveis de ambiente necessárias:
 * - EFI_CLIENT_ID: Client ID da aplicação Efí
 * - EFI_CLIENT_SECRET: Client Secret da aplicação Efí
 * - EFI_PIX_CERT: Caminho para o certificado .p12 ou certificado em base64
 * - EFI_SANDBOX: "true" para homologação, "false" para produção
 * - EFI_PIX_KEY: Chave PIX cadastrada na conta Efí
 */

export interface EfiCredentials {
  sandbox: boolean;
  client_id: string;
  client_secret: string;
  certificate: string;
  cert_base64: boolean;
}

export function getEfiCredentials(): EfiCredentials {
  const clientId = process.env.EFI_CLIENT_ID;
  const clientSecret = process.env.EFI_CLIENT_SECRET;
  const pixCert = process.env.EFI_PIX_CERT;

  if (!clientId || !clientSecret || !pixCert) {
    throw new Error(
      'Credenciais da Efí não configuradas. Verifique as variáveis de ambiente: EFI_CLIENT_ID, EFI_CLIENT_SECRET, EFI_PIX_CERT'
    );
  }

  const sandbox = process.env.EFI_SANDBOX === 'true';

  // *** CORREÇÃO PARA AMBIENTES SERVERLESS (VERCEL) ***
  // Força a detecção como Base64, eliminando a lógica de detecção que falha com o caractere '/'
  const isBase64 = true; 

  return {
    sandbox,
    client_id: clientId,
    client_secret: clientSecret,
    certificate: pixCert,
    cert_base64: isBase64,
  };
}

export function getEfiPixKey(): string {
  const pixKey = process.env.EFI_PIX_KEY;
  
  if (!pixKey) {
    throw new Error(
      'Chave PIX não configurada. Verifique a variável de ambiente: EFI_PIX_KEY'
    );
  }

  return pixKey;
}
