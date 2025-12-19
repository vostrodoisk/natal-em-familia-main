import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createPixCharge } from "@/lib/efi-service";
import { validatePixRequest } from "@/lib/validators";
import { checkRateLimit, createRateLimitIdentifier } from "@/lib/rate-limit";

const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_GENPIX_SUCCESS_URL;
const DISCORD_WEBHOOK_ERROR_URL = process.env.DISCORD_WEBHOOK_GENPIX_ERROR_URL;

// Configuração de rate limiting: 20 requisições por minuto por IP
const RATE_LIMIT_CONFIG = {
    maxRequests: 20,
    windowMs: 60000, // 1 minuto
};

async function sendToDiscordWebhook(DISCORD_WEBHOOK_URL: string, message: string) {
    if (!DISCORD_WEBHOOK_URL) {
        console.warn("DISCORD_WEBHOOK_URL missing - webhook not sent.");
        return;
    }
    try {
        await fetch(DISCORD_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: message }),
        });
    } catch (err) {
        console.error("Failed to send Discord webhook:", err);
    }
}

function formatUtmifyDate(date: Date): string {
    // Cria uma nova data ajustada -3 horas (UTC-3)
    const localDate = new Date(date.getTime() - 3 * 60 * 60 * 1000);

    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, "0");
    const day = String(localDate.getDate()).padStart(2, "0");
    const hours = String(localDate.getHours()).padStart(2, "0");
    const minutes = String(localDate.getMinutes()).padStart(2, "0");
    const seconds = String(localDate.getSeconds()).padStart(2, "0");

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

async function sendUtmifyOrder(sale: any, utm: any) {
    try {
        const payload = {
            orderId: `${sale.saleId}`,
            platform: sale.paymentGateway,
            paymentMethod: sale.paymentMethod,
            status: "waiting_payment",
            createdAt: formatUtmifyDate(new Date(sale.createdAt)),
            approvedDate: null,
            refundedAt: null,

            customer: {
                name: sale.buyerName || "Cliente",
                email: sale.buyerEmail || "cliente@email.com",
                phone: sale.buyerPhone || null,
                document: sale.buyerDocument || null,
                country: "BR",
                ip: sale.clientIp,
            },
            products: [
                {
                    id: "8a3f9e24-0e9a-45f4-b9c3-6e9f8e1342d9",
                    name: "Video personalizado do papai noel para crianças",
                    planId: "",
                    planName: "",
                    quantity: 1,
                    priceInCents: sale.value,
                },
            ],
            trackingParameters: {
                src: utm?.src || null,
                sck: null,
                utm_source: utm?.utmSource || null,
                utm_campaign: utm?.utmCampaign || null,
                utm_medium: utm?.utmMedium || null,
                utm_content: utm?.utmContent || null,
                utm_term: utm?.utmTerm || null,
            },
            commission: {
                totalPriceInCents: sale.value,
                gatewayFeeInCents: Math.round(sale.value * 0.0119),
                userCommissionInCents: sale.value - (Math.round(sale.value * 0.0119)),
            },
            isTest: false,
        };

        // === Adicionar order bumps e ajustar valor do principal ===
        if (sale.orderBumps) {
            try {
                const orderBumpsArray = JSON.parse(sale.orderBumps);
                if (Array.isArray(orderBumpsArray)) {
                    const bumpValues: Record<string, number> = {
                        whatsapp: 990,
                        "carta-comportamento": 490,
                        "carta-presentes": 490,
                    };

                    const bumpNames: Record<string, string> = {
                        whatsapp: "Receba direto no WhatsApp",
                        "carta-comportamento": "Carta do Papai Noel — Bom Comportamento",
                        "carta-presentes": "Carta do Papai Noel — Lista de Presentes",
                    };

                    const bumpIds: Record<string, string> = {
                        whatsapp: "b7d2ce19-9c4a-4a23-9de0-2e48e7c4a5a2",
                        "carta-presentes": "b33b4217-1d8d-4db4-9546-319b69e07c2f",
                        "carta-comportamento": "0e541cb1-36f3-48f2-85b1-1b4f5a86f8ce",
                    };

                    let totalBumpValue = 0;

                    const extraProducts = orderBumpsArray.map((bump) => {
                        const priceInCents = bumpValues[bump] ?? 0;
                        totalBumpValue += priceInCents;

                        return {
                            id: bumpIds[bump] ?? bump,
                            name: bumpNames[bump] ?? bump,
                            planId: "",
                            planName: "",
                            quantity: 1,
                            priceInCents,
                        };
                    });

                    // diminui o valor do produto principal
                    const mainProduct = payload.products.find(
                        (p) => p.id === "8a3f9e24-0e9a-45f4-b9c3-6e9f8e1342d9"
                    );
                    if (mainProduct) {
                        mainProduct.priceInCents -= totalBumpValue;
                    }

                    payload.products.push(...extraProducts);
                }
            } catch (error) {
                console.error("Erro ao processar orderBumps:", error);
            }
        }

        // === Enviar o payload para a API da UTMify ===
        const decryptedApiKey = process.env.UTMIFY_APIKEY;
        if (!decryptedApiKey) {
            console.error("❌ API Key UTMify ausente");
            return;
        }

        const res = await fetch("https://api.utmify.com.br/api-credentials/orders", {
            method: "POST",
            headers: { "x-api-token": decryptedApiKey },
            body: JSON.stringify(payload),
        });

        const result = await res.json();
        console.log("✅ UTMify payload enviado com sucesso:", result);
    } catch (error) {
        console.error("❌ Erro ao enviar pedido para UTMify:", error);
    }
}

export async function POST(request: NextRequest) {
    const startTime = Date.now();

    try {
        // === 1. RATE LIMITING ===
        const rateLimitId = createRateLimitIdentifier(request);
        const rateLimit = checkRateLimit(rateLimitId, RATE_LIMIT_CONFIG);

        if (!rateLimit.allowed) {
            console.warn(`⚠️ Rate limit excedido para ${rateLimitId}`);
            return NextResponse.json(
                {
                    error: "Muitas requisições. Tente novamente em alguns instantes.",
                    retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000),
                },
                {
                    status: 429,
                    headers: {
                        "X-RateLimit-Limit": String(RATE_LIMIT_CONFIG.maxRequests),
                        "X-RateLimit-Remaining": String(rateLimit.remaining),
                        "X-RateLimit-Reset": String(rateLimit.resetTime),
                    },
                }
            );
        }

        // === 2. PARSE E VALIDAÇÃO DO BODY ===
        let body;
        try {
            body = await request.json();
        } catch (error) {
            return NextResponse.json(
                { error: "JSON inválido no corpo da requisição" },
                { status: 400 }
            );
        }

        // === 3. VALIDAÇÃO COMPLETA DOS DADOS ===
        const validation = validatePixRequest(body);
        if (!validation.isValid) {
            console.warn(`⚠️ Validação falhou:`, validation.errors);
            return NextResponse.json(
                {
                    error: "Dados inválidos",
                    details: validation.errors,
                },
                { status: 400 }
            );
        }

        const sanitizedData = validation.sanitized!;

        console.log(
            `🔄 Gerando PIX via Efí para ${sanitizedData.email} - Valor: R$ ${sanitizedData.amount / 100}`
        );

        // === 4. CRIAR COBRANÇA PIX VIA EFÍ ===
        let pixCharge;
        try {
            pixCharge = await createPixCharge({
                amount: sanitizedData.amount,
                expirationSeconds: 3600, // 1 hora
                payerDocument: sanitizedData.document || "0000000000",
                payerName: sanitizedData.name,
                additionalInfo: [
                    {
                        name: "Pedido",
                        value: sanitizedData.external_id,
                    },
                    {
                        name: "E-mail",
                        value: sanitizedData.email,
                    },
                ],
            });
        } catch (error) {
            console.error("❌ Erro ao criar cobrança PIX na Efí:", error);

            // Notificar erro via Discord
            if (DISCORD_WEBHOOK_ERROR_URL) {
                const errorMessage = `
:x: **Erro ao gerar PIX via Efí**
- **E-mail**: ${sanitizedData.email}
- **Valor**: R$ ${sanitizedData.amount / 100}
- **Erro**: ${error instanceof Error ? error.message : "Erro desconhecido"}
`;
                await sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage);
            }

            return NextResponse.json(
                {
                    error: "Erro ao gerar cobrança PIX",
                    details: error instanceof Error ? error.message : "Erro desconhecido",
                },
                { status: 500 }
            );
        }

        console.log(`✅ PIX criado com sucesso - txid: ${pixCharge.txid}`);

        // === 5. ATUALIZAR VENDA NO BANCO DE DADOS ===
        let sale;
        try {
            sale = await prisma.sale.update({
                data: {
                    value: sanitizedData.amount,
                    buyerPhone: sanitizedData.phone,
                    buyerDocument: sanitizedData.document,
                    buyerEmail: sanitizedData.email,
                    paymentMethod: "pix",
                    paymentGateway: "Efí",
                    paymentSaleId: pixCharge.txid,
                    orderBumps: sanitizedData.selected_bumps,
                },
                where: {
                    saleId: sanitizedData.external_id,
                },
                include: { utmTracking: true },
            });
        } catch (error) {
            console.error("❌ Erro ao atualizar venda no banco:", error);

            // PIX foi criado mas falhou ao salvar no banco - situação crítica
            if (DISCORD_WEBHOOK_ERROR_URL) {
                const errorMessage = `
:warning: **PIX criado mas falhou ao salvar no banco**
- **TXID**: ${pixCharge.txid}
- **E-mail**: ${sanitizedData.email}
- **External ID**: ${sanitizedData.external_id}
- **Erro**: ${error instanceof Error ? error.message : "Erro desconhecido"}
`;
                await sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage);
            }

            return NextResponse.json(
                {
                    error: "Erro ao salvar dados da venda",
                    details: error instanceof Error ? error.message : "Erro desconhecido",
                },
                { status: 500 }
            );
        }

        // === 6. INTEGRAÇÕES ASSÍNCRONAS (NÃO BLOQUEANTES) ===
        const utm = sale.utmTracking.length > 0 ? sale.utmTracking[0] : null;

        // Enviar para UTMify (não aguarda)
        sendUtmifyOrder(sale, utm).catch((err) => {
            console.error("Erro ao enviar para UTMify:", err);
        });

        // Enviar notificação Discord de sucesso
        if (DISCORD_WEBHOOK_SUCCESS_URL) {
            const webhookMessage = `
:white_check_mark: **Novo PIX Gerado via Efí**
- **E-mail**: ${sale.buyerEmail}
- **Valor**: R$ ${sale.value / 100}
- **saleId**: ${sale.saleId}
- **TXID**: ${sale.paymentSaleId}
- **Status**: ${sale.status}
- **Orderbumps**: ${sale.orderBumps || "Nenhum"}

- **messageCustomization**:
\`\`\`json
${sale.messageCustomization}
\`\`\`
`;
            sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage).catch((err) => {
                console.error("Erro ao enviar webhook Discord:", err);
            });
        }

        // === 7. RETORNAR RESPOSTA DE SUCESSO ===
        const responseTime = Date.now() - startTime;
        console.log(`✅ PIX gerado com sucesso em ${responseTime}ms`);

        return NextResponse.json(
            {
                success: true,
                transaction: {
                    data: {
                        id: pixCharge.txid,
                        payment_method: "pix",
                        status: pixCharge.status,
                        qr_code: pixCharge.pixCopiaECola,
                        qr_code_url: pixCharge.location,
                        pix_copia_cola: pixCharge.pixCopiaECola,
                        expiration_date: pixCharge.expirationDate,
                        amount: sanitizedData.amount,
                        value: pixCharge.value,
                        total_amount: sanitizedData.amount,
                        // payload específico pro front (step PixDisplay)
                        pix: {
                            code: pixCharge.pixCopiaECola,
                            qrcode_base64: "", // hoje não utilizado no front
                        },
                    },
                },
            },
            {
                headers: {
                    "X-Response-Time": `${responseTime}ms`,
                    "X-RateLimit-Remaining": String(rateLimit.remaining),
                },
            }
        );
    } catch (error) {
        const responseTime = Date.now() - startTime;
        console.error("❌ Erro inesperado ao processar geração de PIX:", error);

        // Notificar erro crítico via Discord
        if (DISCORD_WEBHOOK_ERROR_URL) {
            const errorMessage = `
:rotating_light: **Erro Crítico na API PIX**
- **Erro**: ${error instanceof Error ? error.message : "Erro desconhecido"}
- **Stack**: ${error instanceof Error ? error.stack : "N/A"}
- **Tempo**: ${responseTime}ms
`;
            sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage).catch((err) => {
                console.error("Erro ao enviar webhook de erro:", err);
            });
        }

        return NextResponse.json(
            {
                error: "Erro interno ao processar geração de PIX",
                details: error instanceof Error ? error.message : "Erro desconhecido",
            },
            { status: 500 }
        );
    }
}
