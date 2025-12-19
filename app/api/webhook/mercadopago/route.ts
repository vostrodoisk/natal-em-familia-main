import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import { dispatchMetaAdsPurchaseEventReal } from "../metaPixelIntegration";

const MP_BASE = process.env.MERCADOPAGO_BASE_URL || "https://api.mercadopago.com";
const ACCESS_TOKEN = process.env.MERCADOPAGO_ACCESS_TOKEN;
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_PAID_URL;
const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_PAID_SUCCESS_URL;
const DISCORD_WEBHOOK_ERROR_URL = process.env.DISCORD_WEBHOOK_PAID_ERROR_URL;


// Função para formatar data no formato esperado pela UTMify (ISO 8601)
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

function cleanNumber(input: string): string {
    return input.replace(/[-()\s]/g, '');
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

// Função para enviar mensagem ao Discord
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

export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => ({}));
        const topic = body.topic || body.type;
        const id = body.data?.id || body.data?.object?.id;

        console.log("Webhook received", { topic, id, body });

        if (!topic || !id) {
            return NextResponse.json({ ok: false, message: "missing_topic_or_id" }, { status: 400 });
        }

        if (!ACCESS_TOKEN) {
            return NextResponse.json({ ok: false, message: "server_misconfigured" }, { status: 500 });
        }

        let salePaymentId: string;
        let payment: any;

        if (topic === "payment") {
            // Likely PIX
            const res = await fetch(`${MP_BASE}/v1/payments/${encodeURIComponent(id)}`, {
                headers: {
                    Authorization: `Bearer ${ACCESS_TOKEN}`,
                },
            });
            payment = await res.json();
            salePaymentId = payment.id.toString();
        } else if (topic === "merchant_order") {
            // Likely card via Checkout Pro
            const orderRes = await fetch(`${MP_BASE}/merchant_orders/${encodeURIComponent(id)}`, {
                headers: {
                    Authorization: `Bearer ${ACCESS_TOKEN}`,
                },
            });

            const order = await orderRes.json();

            if (order.status !== "closed") {
                console.log("Order not closed:", order.status);
                return NextResponse.json({ ok: true }, { status: 200 });
            }

            const paymentId = order.payments?.[0]?.id;
            if (!paymentId) {
                return NextResponse.json({ ok: false, message: "no_payment_found" }, { status: 400 });
            }

            const paymentRes = await fetch(`${MP_BASE}/v1/payments/${encodeURIComponent(paymentId)}`, {
                headers: {
                    Authorization: `Bearer ${ACCESS_TOKEN}`,
                },
            });

            payment = await paymentRes.json();
            salePaymentId = order.preference_id.toString();
        } else {
            return NextResponse.json({ ok: false, message: "unsupported_topic" }, { status: 400 });
        }

        console.log("Webhook payment data:", payment);

        if (payment.status === "approved") {
            // === 3.4. ATUALIZAR VENDA NO BANCO ===
            const sale = await prisma.sale.update({
                data: {
                    status: 'approved',
                },
                where: {
                    paymentSaleId: salePaymentId,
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
            :white_check_mark: **Nova Compra Aprovada via MercadoPago PIX**
            - **E-mail do Comprador**:
            \`\`\`json
            ${sale.buyerEmail}
            \`\`\`
            - **Valor da Compra**:
            \`\`\`json
            R$ ${sale.value / 100}
            \`\`\`
            - **salePaymentId**:
            \`\`\`json
            ${salePaymentId}
            \`\`\`
            - **Orderbumps**:
            \`\`\`json
            ${sale.orderBumps || 'Nenhum'}
            \`\`\`
            `;
                sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage).catch((err) => {
                    console.error('Erro ao enviar webhook Discord:', err);
                });
            }
        }

        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (err: any) {
        console.error("webhook handler error:", err);
        return NextResponse.json({ ok: false, error: err?.message || String(err) }, { status: 500 });
    }
}