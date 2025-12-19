import { NextRequest, NextResponse } from 'next/server';
import { prisma } from "@/lib/prisma";
import { getPixCharge } from "@/lib/efi-service";
import { dispatchMetaAdsPurchaseEventReal } from "../metaPixelIntegration";

const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_PAID_SUCCESS_URL;
const DISCORD_WEBHOOK_ERROR_URL = process.env.DISCORD_WEBHOOK_PAID_ERROR_URL;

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

// Interface para tipar os dados do webhook Efí
interface EfiWebhookData {
    pix: Array<{
        endToEndId: string;
        txid: string;
        valor: string;
        horario: string;
        infoPagador?: string;
        devolucoes?: Array<any>;
    }>;
}

function formatUtmifyDate(date: Date): string {
    // Cria uma nova data ajustada -3 horas (UTC-3)
    const localDate = new Date(date.getTime() - 3 * 60 * 60 * 1000);

    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    const hours = String(localDate.getHours()).padStart(2, '0');
    const minutes = String(localDate.getMinutes()).padStart(2, '0');
    const seconds = String(localDate.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// === Função separada para construir e enviar o payload UTMify ===
async function sendUtmifyOrder(sale: any, utm: any) {
    try {
        const payload = {
            orderId: `${sale.saleId}`,
            platform: sale.paymentGateway,
            paymentMethod: sale.paymentMethod,
            status: "paid",
            createdAt: formatUtmifyDate(new Date(sale.createdAt)),
            approvedDate: formatUtmifyDate(new Date(sale.updatedAt)),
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
                userCommissionInCents:
                    sale.value - (Math.round(sale.value * 0.0119)),
            },
            isTest: false,
        };

        // === Adicionar order bumps e ajustar valor do principal ===
        if (sale.orderBumps) {
            try {
                const orderBumpsArray = JSON.parse(sale.orderBumps);
                if (Array.isArray(orderBumpsArray)) {
                    const bumpValues: Record<string, number> = {
                        "fast-delivery": 990,
                        "carta-comportamento": 490,
                        "carta-presentes": 490,
                    };

                    const bumpNames: Record<string, string> = {
                        "fast-delivery": "Receba em até 2h - Entrega Expressa",
                        "carta-comportamento":
                            "Carta do Papai Noel — Bom Comportamento",
                        "carta-presentes":
                            "Carta do Papai Noel — Lista de Presentes",
                    };

                    const bumpIds: Record<string, string> = {
                        "fast-delivery": "7f2a9c64-8e31-4c1e-bb0e-4a6f1d3b9a52",
                        "carta-presentes":
                            "b33b4217-1d8d-4db4-9546-319b69e07c2f",
                        "carta-comportamento":
                            "0e541cb1-36f3-48f2-85b1-1b4f5a86f8ce",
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
                        (p) =>
                            p.id ===
                            "8a3f9e24-0e9a-45f4-b9c3-6e9f8e1342d9"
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

/**
 * Valida se o webhook é válido
 */
function validateWebhookData(data: any): data is EfiWebhookData {
    if (!data || typeof data !== 'object') {
        return false;
    }

    if (!Array.isArray(data.pix)) {
        return false;
    }

    // Valida cada transação PIX
    for (const pix of data.pix) {
        if (!pix.txid || typeof pix.txid !== 'string') {
            return false;
        }
        if (!pix.endToEndId || typeof pix.endToEndId !== 'string') {
            return false;
        }
        if (!pix.valor || typeof pix.valor !== 'string') {
            return false;
        }
    }

    return true;
}

/**
 * Verifica se a venda já foi processada (idempotência)
 */
async function isAlreadyProcessed(txid: string): Promise<boolean> {
    const sale = await prisma.sale.findFirst({
        where: {
            paymentSaleId: txid,
            status: 'approved'
        }
    });

    return sale !== null;
}

export async function POST(request: NextRequest) {
    const startTime = Date.now();

    try {
        // === 1. PARSE DO BODY ===
        let webhookData: any;
        try {
            webhookData = await request.json();
        } catch (error) {
            console.error('❌ Erro ao fazer parse do JSON do webhook');
            return NextResponse.json({ received: false, error: 'Invalid JSON' }, { status: 400 });
        }

        // Imprime os dados completos no console
        console.log('=== WEBHOOK EFÍ RECEBIDO ===');
        console.log('Timestamp:', new Date().toISOString());
        console.log('Dados completos:', JSON.stringify(webhookData, null, 2));
        console.log('============================');

        // === 2. VALIDAÇÃO DO PAYLOAD ===
        if (!validateWebhookData(webhookData)) {
            console.warn('⚠️ Webhook com formato inválido');
            return NextResponse.json({ received: false, error: 'Invalid webhook format' }, { status: 400 });
        }

        // Verifica se há transações PIX no webhook
        if (webhookData.pix.length === 0) {
            console.warn('⚠️ Webhook recebido sem transações PIX');
            return NextResponse.json({ received: true }, { status: 200 });
        }

        // === 3. PROCESSAR CADA TRANSAÇÃO PIX ===
        const results = [];

        for (const pixTransaction of webhookData.pix) {
            console.log('\n--- Processando Transação PIX ---');
            console.log('TXID:', pixTransaction.txid);
            console.log('End-to-End ID:', pixTransaction.endToEndId);
            console.log('Valor:', pixTransaction.valor);
            console.log('Horário:', pixTransaction.horario);

            try {
                // === 3.1. VERIFICAR IDEMPOTÊNCIA ===
                const alreadyProcessed = await isAlreadyProcessed(pixTransaction.txid);
                if (alreadyProcessed) {
                    console.log(`ℹ️ Transação ${pixTransaction.txid} já foi processada anteriormente (idempotência)`);
                    results.push({ txid: pixTransaction.txid, status: 'already_processed' });
                    continue;
                }

                // === 3.2. CONSULTAR DETALHES DA COBRANÇA ===
                const chargeDetails = await getPixCharge(pixTransaction.txid);
                console.log('Status da cobrança:', chargeDetails.status);

                // === 3.3. VERIFICAR SE PAGAMENTO FOI CONCLUÍDO ===
                if (chargeDetails.status === 'CONCLUIDA') {
                    // === 3.4. ATUALIZAR VENDA NO BANCO ===
                    const sale = await prisma.sale.update({
                        data: {
                            status: 'approved',
                        },
                        where: {
                            paymentSaleId: pixTransaction.txid,
                            status: 'pending'
                        },
                        include: {
                            utmTracking: true
                        }
                    });

                    console.log(`✅ Venda ${sale.saleId} aprovada com sucesso`);

                    // === 3.5. INTEGRAÇÕES EXTERNAS ===
                    const utm = sale.utmTracking.length > 0 ? sale.utmTracking[0] : null;

                    // Envia para Meta Ads e UTMify (sem travar o fluxo)
                    Promise.all([
                        dispatchMetaAdsPurchaseEventReal(sale, utm),
                        sendUtmifyOrder(sale, utm),
                    ]).catch((err) => {
                        console.error('Erro em integrações externas:', err);
                    });

                    // === 3.6. ENVIAR PARA RAILWAY (PROCESSAMENTO DO VÍDEO) ===
                    try {
                        const messageData = JSON.parse(sale.messageCustomization);
                        messageData["sendToEmail"] = sale.buyerEmail;

                        const railwayResponse = await fetch(`${process.env.RAILWAY_API_URL}/api/process-video`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(messageData),
                        });

                        if (!railwayResponse.ok) {
                            console.error(`❌ Erro ao enviar para Railway: ${railwayResponse.status}`);
                        } else {
                            console.log('✅ Vídeo enviado para processamento no Railway');
                        }
                    } catch (error) {
                        console.error('❌ Erro ao enviar para Railway:', error);
                    }

                    // === 3.7. NOTIFICAÇÃO DISCORD DE SUCESSO ===
                    if (DISCORD_WEBHOOK_SUCCESS_URL) {
                        const webhookMessage = `
:white_check_mark: **Nova Compra Aprovada via Efí PIX**
- **E-mail do Comprador**:
\`\`\`json
${sale.buyerEmail}
\`\`\`
- **Valor da Compra**:
\`\`\`json
R$ ${sale.value / 100}
\`\`\`
- **TXID Efí**:
\`\`\`json
${pixTransaction.txid}
\`\`\`
- **End-to-End ID**:
\`\`\`json
${pixTransaction.endToEndId}
\`\`\`
- **Orderbumps**:
\`\`\`json
${sale.orderBumps || 'Nenhum'}
\`\`\`
- **Tempo de processamento**:
\`\`\`json
${Date.now() - startTime}ms
\`\`\`
`;
                        sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage).catch((err) => {
                            console.error('Erro ao enviar webhook Discord:', err);
                        });
                    }

                    results.push({ txid: pixTransaction.txid, status: 'processed' });
                } else {
                    console.log(`ℹ️ Cobrança ${pixTransaction.txid} com status: ${chargeDetails.status} (não processada)`);
                    results.push({ txid: pixTransaction.txid, status: chargeDetails.status });
                }
            } catch (error: any) {
                console.error(`❌ Erro ao processar transação ${pixTransaction.txid}:`, error);

                // Notificar erro via Discord
                if (DISCORD_WEBHOOK_ERROR_URL) {
                    const errorMessage = `
:x: **Erro ao processar webhook Efí PIX**
- **TXID**: ${pixTransaction.txid}
- **End-to-End ID**: ${pixTransaction.endToEndId}
- **Valor**: R$ ${pixTransaction.valor}
- **Erro**: ${error.message || 'Erro desconhecido'}
- **Stack**: ${error.stack || 'N/A'}
`;
                    sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage).catch((err) => {
                        console.error('Erro ao enviar webhook Discord de erro:', err);
                    });
                }

                results.push({ txid: pixTransaction.txid, status: 'error', error: error.message });
            }
        }

        // === 4. RETORNAR RESPOSTA ===
        const responseTime = Date.now() - startTime;
        console.log(`✅ Webhook processado em ${responseTime}ms`);
        console.log('Resultados:', JSON.stringify(results, null, 2));

        // Sempre retorna 200 para confirmar recebimento
        return NextResponse.json(
            {
                received: true,
                processed: results.length,
                results: results,
            },
            {
                status: 200,
                headers: {
                    'X-Response-Time': `${responseTime}ms`,
                },
            }
        );

    } catch (error) {
        const responseTime = Date.now() - startTime;
        console.error('❌ Erro crítico ao processar webhook Efí:', error);

        // Notificar erro crítico via Discord
        if (DISCORD_WEBHOOK_ERROR_URL) {
            const errorMessage = `
:rotating_light: **Erro Crítico no Webhook Efí**
- **Erro**: ${error instanceof Error ? error.message : 'Erro desconhecido'}
- **Stack**: ${error instanceof Error ? error.stack : 'N/A'}
- **Tempo**: ${responseTime}ms
`;
            sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage).catch((err) => {
                console.error('Erro ao enviar webhook Discord de erro crítico:', err);
            });
        }

        // Sempre retorna 200 para não receber reenvios desnecessários
        return NextResponse.json(
            {
                received: true,
                error: 'Internal server error',
            },
            { status: 200 }
        );
    }
}
