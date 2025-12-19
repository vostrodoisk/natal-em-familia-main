import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const buyerDocument = searchParams.get("cpf")

    if (!buyerDocument) {
      return NextResponse.json({ ok: false, error: "missing_cpf" }, { status: 400 })
    }

    const sales = await prisma.sale.findMany({
      where: { buyerDocument },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        buyerEmail: true,
        messageCustomization: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!sales.length) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 })
    }

    return NextResponse.json({ ok: true, sales })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: "internal_error", details: err?.message },
      { status: 500 }
    )
  }
}
