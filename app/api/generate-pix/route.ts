import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createPixCharge } from "@/lib/efi-service";
import { validatePixRequest } from "@/lib/validators";
// import { checkRateLimit, createRateLimitIdentifier } from "@/lib/rate-limit";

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
                name: "Cliente_" + sale.id,
                email: sale.buyerEmail || "cliente@email.com",
                phone: sale.buyerPhone || "00000000000",
                document: sale.buyerDocument || "00000000000",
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

        console.log('PAYLOAD GEN-PIX: ' + JSON.stringify(payload))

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
        console.log("✅ UTMify GEN-PIX enviado com sucesso:", result);
    } catch (error) {
        console.error("❌ Erro ao enviar pedido para UTMify:", error);
    }
}

export async function POST(request: NextRequest) {
    const startTime = Date.now();

    try {
        // === 1. RATE LIMITING ===
        // const rateLimitId = createRateLimitIdentifier(request);
        // const rateLimit = checkRateLimit(rateLimitId, RATE_LIMIT_CONFIG);

        // if (!rateLimit.allowed) {
        //     console.warn(`⚠️ Rate limit excedido para ${rateLimitId}`);
        //     return NextResponse.json(
        //         {
        //             error: "Muitas requisições. Tente novamente em alguns instantes.",
        //             retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000),
        //         },
        //         {
        //             status: 429,
        //             headers: {
        //                 "X-RateLimit-Limit": String(RATE_LIMIT_CONFIG.maxRequests),
        //                 "X-RateLimit-Remaining": String(rateLimit.remaining),
        //                 "X-RateLimit-Reset": String(rateLimit.resetTime),
        //             },
        //         }
        //     );
        // }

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

        const { saleId: saleId,
            sendToEmail: customerEmail,
            phone,
            document,
            amount,
            selected_bumps: selectedBumps } = body
        const pixData = body

        console.log(pixData)

        // === 3. VALIDAÇÃO COMPLETA DOS DADOS ===
        const validation = validatePixRequest(pixData);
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

        const bumps = [
            {
                id: "fast-delivery",
                title: "Entrega Expressa (2h)",
                price: 9.9,
                description: "Receba o vídeo em até duas horas",
            },
            {
                id: "carta-presentes",
                title: "Carta de Presentes PDF",
                price: 4.9,
                description: "Carta personalizada para imprimir",
            },
            {
                id: "carta-comportamento",
                title: "Certificado de Comportamento PDF",
                price: 4.9,
                description: "Carta personalizada para imprimir",
            },
        ]

        const basePrice = 19.90

        const selected_Bumps = JSON.parse(selectedBumps)

        const bumpsTotal = selected_Bumps.reduce((sum, id) => {
            const bump = bumps.find(b => b.id === id)
            return sum + (bump?.price || 0)
        }, 0)

        const total = basePrice + bumpsTotal

        // === 4. CRIAR COBRANÇA PIX VIA EFÍ ===
        let pixCharge;
        try {
            pixCharge = await createPixCharge({
                amount: total * 100,
                expirationSeconds: 3600, // 1 hora
                payerDocument: sanitizedData.document || "0000000000",
                payerName: sanitizedData.name,
            });
        } catch (error) {
            console.error("❌ Erro ao criar cobrança PIX na Efí:", error);

            // Notificar erro via Discord
            if (DISCORD_WEBHOOK_ERROR_URL) {
                const errorMessage = `
:x: **Erro ao gerar PIX via Efí**
- **E-mail**: ${sanitizedData.email}
- **Valor**: R$ ${total}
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

        console.log(
            `🔄 Gerando PIX via Efí para ${sanitizedData.email} - Valor: R$ ${total}`
        );

        console.log(`✅ PIX criado com sucesso - txid: ${pixCharge.txid}`);

        // === 5. ATUALIZAR VENDA NO BANCO DE DADOS ===
        // Criando a venda no banco de dados
        const sale = await prisma.sale.update({
            data: {
                value: total * 100,
                status: "pending",
                buyerEmail: sanitizedData.email,
                buyerPhone: sanitizedData.phone,
                buyerDocument: sanitizedData.document,
                paymentMethod: "pix",
                paymentGateway: "Efí",
                paymentSaleId: pixCharge.txid,
                orderBumps: JSON.stringify(selectedBumps),
            },
            where: { saleId },
            include: {
                utmTracking: true,
            },
        })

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

            const webhookMessage_2 = `
- **UTMs**:
\`\`\`json
${JSON.stringify(sale.utmTracking)}
\`\`\`
`;
            sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage_2).catch((err) => {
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
                        saleId: sale.saleId,
                        expiration_date: pixCharge.expirationDate,
                        value: pixCharge.value,
                        // payload específico pro front (step PixDisplay)
                        pix: {
                            code: pixCharge.pixCopiaECola,
                            qrcode_base64: "", // hoje não utilizado no front
                        },
                    },
                },
            },
            // {
            //     headers: {
            //         "X-Response-Time": `${responseTime}ms`,
            //         "X-RateLimit-Remaining": String(rateLimit.remaining),
            //     },
            // }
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
