import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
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
    } catch (err: any) {
        const body = await req.json();
        const { saleId } = body;

        console.error("❌ payment_status error:", err);

        // try {
        //     await notifyCriticalError(
        //         `Erro ao processar payment_status para saleId: ${saleId}`,
        //         err
        //     );
        // } catch (err2) {
        //     console.error("⚠️ Falha ao enviar notificação de erro crítico:", err2);
        // }

        return NextResponse.json(
            { ok: false, error: "internal_error", details: err?.message || String(err) },
            { status: 500 }
        );
    }
}