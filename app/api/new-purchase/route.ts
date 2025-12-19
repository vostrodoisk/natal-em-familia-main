import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma";

const DISCORD_WEBHOOK_SUCCESS_URL = process.env.DISCORD_WEBHOOK_SUCCESS_URL
const DISCORD_WEBHOOK_FAIL_URL = process.env.DISCORD_WEBHOOK_FAIL_URL

async function sendToDiscordWebhook(DISCORD_WEBHOOK_URL: string, message: string) {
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

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        // Extraindo dados do body
        const {
            event,
            utms,
            fbclid,
            sendToEmail: customerEmail,
            clientIp,
            clientUserAgent,
            clientCity,
            clientState,
            clientCountry,
            childName,
            gender,
            behavior,
            santaMessages,
            template
        } = body

        // Validação básica
        if (!customerEmail || !childName) {
            return NextResponse.json(
                { error: "Email e nome da criança são obrigatórios" },
                { status: 400 }
            )
        }

        // Construindo a mensagem de customização
        const messageCustomization = JSON.stringify({
            childName,
            gender,
            behavior,
            santaMessages,
            template
        })

        // Criando a venda no banco de dados
        const sale = await prisma.sale.create({
            data: {
                value: 1990,
                status: "pending",
                buyerEmail: customerEmail,
                buyerDocument: "",
                buyerPhone: "",
                messageCustomization,
                template,

                clientIp,
                clientUserAgent,
                clientCity,
                clientState,
                clientCountry,
                utmTracking: {
                    create: {
                        utmSource: utms?.utm_source || null,
                        utmMedium: utms?.utm_medium || null,
                        utmCampaign: utms?.utm_campaign || null,
                        utmContent: utms?.utm_content || null,
                        utmTerm: utms?.utm_term || null,
                        fbclid: fbclid || null,
                        src: utms?.src || null,
                    },
                },
                orderBumps: ""
            },
            include: {
                utmTracking: true,
            },
        })

        if (DISCORD_WEBHOOK_SUCCESS_URL) {
            // Enviar dados para o webhook do Discord
            const webhookMessage = `
:white_check_mark: **Sucesso ao criar compra na database**
- **E-mail do Comprador**:
\`\`\`json
${customerEmail}
\`\`\`
- **messageCustomization**:
\`\`\`json
${messageCustomization}
\`\`\`
- **UTMs**:
\`\`\`json
${JSON.stringify(sale.utmTracking)}
\`\`\`
`
            await sendToDiscordWebhook(DISCORD_WEBHOOK_SUCCESS_URL, webhookMessage)
        }

        return NextResponse.json(
            {
                success: true,
                saleId: sale.saleId,
                message: "Compra registrada com sucesso",
            },
            { status: 201 }
        )
    } catch (error) {
        console.error("Erro ao processar compra:", error)

        // Reconstruir os dados do body para pegar messageCustomization e customerEmail
        const body = await request.json()
        const customerEmail = body["sendToEmail"]
        const messageCustomization = JSON.stringify({
            childName: body.childName,
            gender: body.gender,
            behavior: body.behavior,
            santaMessages: body.santaMessages,
        })

        if (DISCORD_WEBHOOK_FAIL_URL) {
            // Enviar dados para o webhook do Discord
            const webhookMessage = `
**Falha ao criar compra na database**
- **messageCustomization**:
\`\`\`json
${messageCustomization}
\`\`\`
- **E-mail do Comprador**:
\`\`\`json
${customerEmail}
\`\`\`
`

            await sendToDiscordWebhook(DISCORD_WEBHOOK_FAIL_URL, webhookMessage)
        }

        return NextResponse.json(
            {
                error: "Erro ao processar compra",
                details: error instanceof Error ? error.message : "Erro desconhecido",
            },
            { status: 500 }
        )
    } finally {
        await prisma.$disconnect()
    }
}
