/**
 * Rate Limiting para proteção contra abuso da API
 * 
 * Implementa um sistema simples de rate limiting baseado em memória.
 * Para produção com múltiplas instâncias, considere usar Redis.
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Limpa entradas expiradas a cada 5 minutos
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  maxRequests: number; // Número máximo de requisições
  windowMs: number; // Janela de tempo em milissegundos
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
}

/**
 * Verifica se uma requisição está dentro do limite de taxa
 * 
 * @param identifier - Identificador único (IP, user ID, etc)
 * @param config - Configuração do rate limit
 * @returns Resultado indicando se a requisição é permitida
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = { maxRequests: 10, windowMs: 60000 } // 10 req/min padrão
): RateLimitResult {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  if (!entry || entry.resetTime < now) {
    // Nova janela de tempo
    const resetTime = now + config.windowMs;
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime,
    });

    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime,
    };
  }

  // Dentro da janela de tempo existente
  if (entry.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: entry.resetTime,
    };
  }

  entry.count++;
  rateLimitStore.set(identifier, entry);

  return {
    allowed: true,
    remaining: config.maxRequests - entry.count,
    resetTime: entry.resetTime,
  };
}

/**
 * Extrai o IP real da requisição, considerando proxies
 */
export function getRealIP(request: Request): string {
  const headers = request.headers;
  
  // Tenta obter IP de headers comuns de proxy
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  const realIP = headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }

  const cfConnectingIP = headers.get('cf-connecting-ip');
  if (cfConnectingIP) {
    return cfConnectingIP;
  }

  // Fallback para IP genérico se não conseguir determinar
  return 'unknown';
}

/**
 * Cria um identificador único para rate limiting baseado em múltiplos fatores
 */
export function createRateLimitIdentifier(request: Request, userId?: string): string {
  const ip = getRealIP(request);
  
  if (userId) {
    return `user:${userId}`;
  }
  
  return `ip:${ip}`;
}
