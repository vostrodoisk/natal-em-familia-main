/**
 * Serviço de integração com a API PIX da Efí Banking
 * 
 * Este serviço encapsula toda a lógica de comunicação com a API PIX da Efí,
 * incluindo criação de cobranças, consulta de status e tratamento de erros.
 */

import EfiPay from 'sdk-typescript-apis-efi';
import { getEfiCredentials, getEfiPixKey } from './efi-config';

export interface CreatePixChargeInput {
  amount: number; // Valor em centavos
  expirationSeconds?: number; // Tempo de expiração em segundos (padrão: 3600)
  payerDocument?: string; // CPF ou CNPJ do pagador
  payerName?: string; // Nome do pagador
  additionalInfo?: Array<{
    name: string;
    value: string;
  }>;
}

export interface PixChargeResponse {
  txid: string;
  status: string;
  pixCopiaECola: string; // QR Code string (Pix Copia e Cola)
  location?: string;
  qrCodeImage?: string; // Base64 da imagem do QR Code (se disponível)
  expirationDate?: string;
  value: string;
}

export interface EfiErrorResponse {
  nome: string;
  mensagem: string;
  statusCode: number;
}

/**
 * Cria uma cobrança PIX imediata na Efí
 */
export async function createPixCharge(
  input: CreatePixChargeInput
): Promise<PixChargeResponse> {
  try {
    const credentials = getEfiCredentials();
    const pixKey = getEfiPixKey();
    const efipay = new EfiPay(credentials);

    // Converte centavos para reais com 2 casas decimais
    const valueInReais = (input.amount / 100).toFixed(2);

    // Monta o body da requisição
    const body: any = {
      calendario: {
        expiracao: input.expirationSeconds || 3600, // 1 hora padrão
      },
      valor: {
        original: valueInReais,
      },
      chave: pixKey,
    };

    // Adiciona informações do devedor se fornecidas
    if (input.payerDocument || input.payerName) {
      body.devedor = {};
      
      if (input.payerDocument) {
        const cleanDoc = input.payerDocument.replace(/\D/g, '');
        if (cleanDoc.length === 11) {
          body.devedor.cpf = cleanDoc;
        } else if (cleanDoc.length === 14) {
          body.devedor.cnpj = cleanDoc;
        }
      }
      
      if (input.payerName) {
        body.devedor.nome = input.payerName;
      }
    }

    // Adiciona informações adicionais se fornecidas
    if (input.additionalInfo && input.additionalInfo.length > 0) {
      body.infoAdicionais = input.additionalInfo.map((info) => ({
        nome: info.name,
        valor: info.value,
      }));
    }

    // Cria a cobrança PIX imediata (sem txid - Efí gera automaticamente)
    const response = await efipay.pixCreateImmediateCharge([], body);

    // Extrai os dados da resposta
    return {
      txid: response.txid,
      status: response.status,
      pixCopiaECola: response.pixCopiaECola,
      location: response.location,
      expirationDate: response.calendario?.criacao,
      value: response.valor?.original || valueInReais,
    };
  } catch (error: any) {
    console.error('Erro ao criar cobrança PIX na Efí:', error);
    
    // Trata erros específicos da API Efí
    if (error.error_description) {
      throw new Error(`Erro Efí: ${error.error_description}`);
    }
    
    if (error.mensagem) {
      throw new Error(`Erro Efí: ${error.mensagem}`);
    }

    throw new Error(
      `Erro ao criar cobrança PIX: ${error.message || 'Erro desconhecido'}`
    );
  }
}

/**
 * Consulta uma cobrança PIX pelo txid
 */
export async function getPixCharge(txid: string): Promise<PixChargeResponse> {
  try {
    const credentials = getEfiCredentials();
    const efipay = new EfiPay(credentials);

    const params = { txid };
    const response = await efipay.pixDetailCharge(params);

    return {
      txid: response.txid,
      status: response.status,
      pixCopiaECola: response.pixCopiaECola,
      location: response.location,
      expirationDate: response.calendario?.criacao,
      value: response.valor?.original,
    };
  } catch (error: any) {
    console.error('Erro ao consultar cobrança PIX na Efí:', error);
    throw new Error(
      `Erro ao consultar cobrança PIX: ${error.message || 'Erro desconhecido'}`
    );
  }
}

/**
 * Valida se as credenciais da Efí estão configuradas
 */
export function validateEfiCredentials(): boolean {
  try {
    getEfiCredentials();
    getEfiPixKey();
    return true;
  } catch (error) {
    console.error('Credenciais da Efí inválidas:', error);
    return false;
  }
}
