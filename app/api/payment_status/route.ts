import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma";
import { getPixCharge } from "@/lib/efi-service";
// import { dispatchMetaAdsPurchaseEventReal } from "../webhook/metaPixelIntegration"; // Assumindo que esta função está em um arquivo acessível

// Variáveis de ambiente para Discord
const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_PAID_SUCCESS_URL;
const DISCORD_WEBHOOK_ERROR_URL = process.env.DISCORD_WEBHOOK_PAID_ERROR_URL;

// =================================================================
// FUNÇÕES DE SERVIÇO CONSOLIDADAS
// =================================================================

// Função auxiliar para enviar notificação ao Discord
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

// Função para notificar erro crítico
async function notifyCriticalError(message: string, error: any) {
    if (DISCORD_WEBHOOK_ERROR_URL) {
        const errorMessage = `
:rotating_light: **Erro Crítico no Processamento de Pagamento**
- **Mensagem**: ${message}
- **Erro**: ${error instanceof Error ? error.message : 'Erro desconhecido'}
- **Stack**: ${error instanceof Error ? error.stack : 'N/A'}
`;
        await sendToDiscordWebhook(DISCORD_WEBHOOK_ERROR_URL, errorMessage);
    }
}

async function fetchWithRetry(url: string, options: RequestInit, retries: number = 5): Promise<Response> {
    for (let i = 0; i < retries; i++) {
        try {
            const res = await fetch(url, options);
            if (res.ok) return res;
            // Se erro HTTP, tenta novamente
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i))); // backoff exponencial
        } catch (error) {
            if (i === retries - 1) throw error;
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
        }
    }
    throw new Error("Max retries reached");
}

// Função auxiliar para formatar data para UTMify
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

// Função auxiliar para enviar para UTMify
async function sendUtmifyOrder(sale: any, utm: any) {
    try {
        const payload = {
            orderId: String(sale.saleId),
            platform: sale.paymentGateway,
            paymentMethod: sale.paymentMethod,
            status: "paid",
            createdAt: formatUtmifyDate(new Date(sale.createdAt)),
            approvedDate: formatUtmifyDate(new Date(sale.updatedAt)),
            customer: {
                name: `Cliente_${sale.id}`,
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
                userCommissionInCents:
                    sale.value - (Math.round(sale.value * 0.0119)),
            },
            isTest: false,
        };

        console.log('PAYLOAD PURCHASE: ' + JSON.stringify(payload))

        // === Enviar o payload para a API da UTMify ===
        const decryptedApiKey = process.env.UTMIFY_APIKEY;
        if (!decryptedApiKey) {
            console.error("❌ API Key UTMify PURCHASE ausente");
            return;
        }

        const res = await fetchWithRetry("https://api.utmify.com.br/api-credentials/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-token": decryptedApiKey },
            body: JSON.stringify(payload),
        });

        const result = await res.json();
        console.log("✅ UTMify PURCHASE enviado com sucesso:", result);
    } catch (error) {
        console.error("❌ Erro ao enviar PURCHASE para UTMify:", error);
        await notifyCriticalError("Falha persistente ao enviar para UTMify", error);
    }

}

// Função auxiliar para enviar para o Railway
async function sendToRailway(sale: any) {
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
}

// Função principal que executa todas as integrações após o pagamento
async function processApprovedPayment(sale: any) {
    // 1. Integrações Externas (Meta Ads e UTMify)
    const utm = sale.utmTracking.length > 0 ? sale.utmTracking[0] : null;

    // Executa em paralelo (sem travar o fluxo principal)
    // Promise.all([
    //     dispatchMetaAdsPurchaseEventReal(sale, utm),
    // ]).catch((err) => {
    //     console.error('Erro em integrações externas (MetaPurchaseEvent):', err);
    // });

    // Executa em paralelo (sem travar o fluxo principal)
    try {
        await sendUtmifyOrder(sale, utm); // Agora espera completar com retries
    } catch (err) {
        console.error('Erro crítico UTMify:', err);
    }

    try {
        await sendToRailway(sale);
    } catch (err) {
        console.error('Erro crítico Railway:', err);
    }

    // 3. Notificação Discord de Sucesso
    if (DISCORD_WEBHOOK_SUCCESS_URL) {
        const webhookMessage = `
:white_check_mark: **Nova Compra Aprovada via Efi PIX**
- **E-mail do Comprador**:
\`\`\`json
${sale.buyerEmail}
\`\`\`
- **Valor da Compra**:
\`\`\`json
R$ ${sale.value / 100}
\`\`\`
`;
        sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage).catch((err) => {
            console.error('Erro ao enviar webhook Discord:', err);
        });
    }
}

// =================================================================
// ROTA PRINCIPAL
// =================================================================

export async function POST(req: Request) {
    const startTime = Date.now();

    try {
        const body = await req.json()
        const { saleId } = body

        if (!saleId) {
            console.error("❌ payment_status: Missing saleId param");
            return NextResponse.json({ ok: false, error: "Missing saleId param" }, { status: 400 })
        }

        // 1. Buscar a venda no banco
        const sale = await prisma.sale.findUnique({
            where: { saleId },
            select: {
                id: true,
                saleId: true,
                status: true,
                paymentSaleId: true, // Este é o TXID da Efí
                // Campos necessários para as integrações
                buyerEmail: true,
                value: true,
                orderBumps: true,
                messageCustomization: true,
                buyerPhone: true,
                buyerDocument: true,
                clientIp: true,
                paymentGateway: true,
                paymentMethod: true,
                createdAt: true,
                updatedAt: true,
                utmTracking: true,
            },
        })

        if (!sale) {
            console.error(`❌ payment_status: Sale not found for saleId: ${saleId}`);
            return NextResponse.json({ ok: false, error: "Missing sale" }, { status: 400 })
        }

        const txid = sale.paymentSaleId;

        // Se a venda já estiver aprovada, retorna o status atual
        if (sale.status === 'approved') {
            console.log(`✅ payment_status: Sale ${saleId} already approved.`);
            return NextResponse.json({ ok: true, saleStatus: sale.status }, { status: 200 })
        }

        // Se não for PIX (Efí usa paymentSaleId como TXID), retorna o status atual
        if (!txid) {
            console.warn(`⚠️ payment_status: Sale ${saleId} is pending but has no TXID (paymentSaleId).`);
            return NextResponse.json({ ok: true, saleStatus: sale.status }, { status: 200 })
        }

        // 2. Consultar status na API Efí
        console.log(`🔄 payment_status: Consulting Efí for TXID: ${txid}`);
        const chargeDetails = await getPixCharge(txid);
        console.log("chargeDetails: " + chargeDetails)
        const efiStatus = chargeDetails.status;

        console.log(`ℹ️ payment_status: Efí status for ${txid}: ${efiStatus}`);

        // 3. Verificar se o pagamento foi CONCLUIDA
        if (efiStatus === 'CONCLUIDA') {
            // 4. Processar pagamento (Atualizar banco e executar integrações)

            // Atualiza o status no banco
            const updatedSale = await prisma.sale.update({
                data: {
                    status: 'approved',
                    updatedAt: new Date(), // Atualiza o updatedAt para o momento da aprovação
                },
                where: {
                    saleId: saleId,
                    status: 'pending' // Garante que só atualiza se ainda estiver pendente
                },
                include: {
                    utmTracking: true,
                }
            });

            // Executa todas as integrações
            // Nota: O EndToEndId não está disponível na consulta GET /v2/cob/:txid, 
            // mas é opcional para as integrações. Usaremos o TXID como fallback.
            await processApprovedPayment(updatedSale);

            console.log(`✅ payment_status: Sale ${saleId} approved and processed.`);

            // Retorna o novo status
            return NextResponse.json({ ok: true, saleStatus: 'approved' }, { status: 200 })

        } else {
            // 5. Pagamento ainda pendente ou em outro status
            console.log(`⏳ payment_status: Sale ${saleId} still pending (Efí status: ${efiStatus}).`);
            return NextResponse.json({ ok: true, saleStatus: sale.status }, { status: 200 })
        }

    } catch (err: any) {
        const body = await req.json();
        const { saleId } = body;

        console.error("❌ payment_status error:", err);

        try {
            await notifyCriticalError(
                `Erro ao processar payment_status para saleId: ${saleId}`,
                err
            );
        } catch (err2) {
            console.error("⚠️ Falha ao enviar notificação de erro crítico:", err2);
        }

        return NextResponse.json(
            { ok: false, error: "internal_error", details: err?.message || String(err) },
            { status: 500 }
        );
    }
}




