import { NextRequest } from 'next/server';

import { prisma } from "@/lib/prisma";

import { dispatchMetaAdsPurchaseEventReal } from "../metaPixelIntegration";

const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_PAID_SUCCESS_URL

async function sendToDiscordWebhook(DISCORD_WEBHOOK_URL: string,message: string) {
    if (!DISCORD_WEBHOOK_URL) {
        console.warn("DISCORD_WEBHOOK_URL missing - webhook not sent.")
        return
    }
    try {
        await fetch(DISCORD_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: message }),
        })
    } catch (err) {
        console.error("Failed to send Discord webhook:", err)
    }
}

// Interface para tipar os dados do webhook
interface WebhookData {
    event: string;
    data: {
        id: string;
        status: string;
        payment_method: string;
        total_amount: number;
        net_amount: number;
        offer: {
            name: string;
            discount_price: number;
            quantity: number;
        };
        buyer: {
            name: string;
            email: string;
            phone: string;
            document: string;
        };
        tracking: {
            ref: string | null;
            src: string | null;
            sck: string | null;
            utm: {
                source: string | null;
                medium: string | null;
                campaign: string | null;
                id: string | null;
                term: string | null;
                content: string | null;
            };
        };
        created_at: string;
    };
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
                name: "Cliente",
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
                gatewayFeeInCents: Math.round(sale.value * 0.0499) + 159,
                userCommissionInCents:
                    sale.value - (Math.round(sale.value * 0.0499) + 159),
            },
            isTest: false,
        };

        // === Adicionar order bumps e ajustar valor do principal ===
        if (sale.orderBumps) {
            try {
                const orderBumpsArray = JSON.parse(sale.orderBumps);
                if (Array.isArray(orderBumpsArray)) {
                    const bumpValues: Record<string, number> = {
                        "whatsapp": 990,
                        "carta-comportamento": 490,
                        "carta-presentes": 490,
                    };

                    const bumpNames: Record<string, string> = {
                        "whatsapp": "Receba direto no WhatsApp",
                        "carta-comportamento":
                            "Carta do Papai Noel — Bom Comportamento",
                        "carta-presentes":
                            "Carta do Papai Noel — Lista de Presentes",
                    };

                    const bumpIds: Record<string, string> = {
                        "whatsapp": "b7d2ce19-9c4a-4a23-9de0-2e48e7c4a5a2",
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

export async function POST(request: NextRequest) {
    try {
        // Recebe os dados do webhook
        const webhookData: WebhookData = await request.json();

        // Imprime os dados completos no console
        console.log('=== WEBHOOK RECEBIDO ===');
        console.log('Evento:', webhookData.event);
        console.log('Dados completos:', JSON.stringify(webhookData, null, 2));
        console.log('========================');

        // Imprime informações específicas
        console.log('\n--- Detalhes da Transação ---');
        console.log('ID:', webhookData.data.id);
        console.log('Status:', webhookData.data.status);

        console.log('\n--- Dados do Comprador ---');
        console.log('Nome:', webhookData.data.buyer.name);
        console.log('Email:', webhookData.data.buyer.email);
        console.log('Telefone:', webhookData.data.buyer.phone);
        console.log('Documento:', webhookData.data.buyer.document);

        if (webhookData.data.status === 'paid') {
            const sale = await prisma.sale.update({
                data: {
                    status: 'approved',
                },
                where: {
                    paymentSaleId: webhookData.data.id,
                    status: 'pending'
                },
                include: {
                    utmTracking: true
                }
            })

            // Pega o primeiro UTM (se existir)
            const utm = sale.utmTracking.length > 0 ? sale.utmTracking[0] : null;

            // Envia para Meta Ads e UTMify (sem travar o fluxo)
            await Promise.all([
                dispatchMetaAdsPurchaseEventReal(sale, utm),
                sendUtmifyOrder(sale, utm),
            ]);

            // Enviar pra Railway
            const messageData = JSON.parse(sale.messageCustomization);

            // Adiciona o campo "sendToEmail"
            messageData["sendToEmail"] = sale.buyerEmail;

            // Cria o novo payload (string JSON formatada)
            const payload = JSON.stringify(messageData);

            const res = await fetch(`${process.env.RAILWAY_API_URL}/api/process-video`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payload,
            });

            if(DISCORD_WEBHOOK_SUCCESS_URL){
                // Enviar dados para o webhook do Discord
                const webhookMessage = `
:white_check_mark: **Nova Compra Aprovada**
- **E-mail do Comprador**:
\`\`\`json
${sale.buyerEmail}
\`\`\`
- **Valor da Compra**:
\`\`\`json
R$ ${sale.value*100}
\`\`\`
- **Orderbumps**:
\`\`\`json
${sale.orderBumps}
\`\`\`
- **messageCustomization**:
\`\`\`json
${sale.messageCustomization}
\`\`\`
`           
                await sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL,webhookMessage)
            }
        }

    } catch (error) {
        console.error('Erro ao processar webhook:', error);
    }
}
