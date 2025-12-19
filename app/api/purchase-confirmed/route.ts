import { NextRequest, NextResponse } from "next/server";

const RAILWAY_API_URL = process.env.RAILWAY_API_URL || "";
const API_SECRET_KEY = process.env.API_SECRET_KEY || "";

/**
 * POST /api/purchase-confirmed
 * Endpoint específico para confirmações de compra
 * Pode ser chamado após pagamento aprovado, checkout finalizado, etc.
 */
export async function POST(request: NextRequest) {
	try {
		const body = await request.json();

		// Log detalhado para debug
		console.log("💳 Compra confirmada:", {
			childName: body.childName,
			email: body["customer.email"],
			paymentStatus: body.paymentStatus,
			orderId: body.orderId,
			timestamp: new Date().toISOString(),
		});

		// Monta payload para Railway
		const railwayPayload = {
			childName: body.childName,
			"customer.email": body["customer.email"],
			santaMessages: body.santaMessages,
			gender: body.gender,
			behavior: body.behavior,
			videoQuality: body.videoQuality,
			deliveryTime: body.deliveryTime,
			// Metadados adicionais (opcional)
			metadata: {
				orderId: body.orderId,
				paymentStatus: body.paymentStatus,
				purchaseDate: new Date().toISOString(),
				utm: body.utm,
			},
		};

		// Validação
		if (!railwayPayload.childName || !railwayPayload["customer.email"] || !railwayPayload.santaMessages) {
			return NextResponse.json(
				{
					success: false,
					message: "Dados obrigatórios ausentes",
				},
				{ status: 400 }
			);
		}

		// Verifica configuração
		if (!RAILWAY_API_URL) {
			console.error("❌ RAILWAY_API_URL não configurada");
			
			// Em produção, você pode querer salvar em banco de dados para retry
			// await saveToDatabase(railwayPayload);
			
			return NextResponse.json(
				{
					success: false,
					message: "Serviço de processamento indisponível",
				},
				{ status: 503 }
			);
		}

		// Envia para Railway com retry
		let attempts = 0;
		const maxAttempts = 3;
		let lastError;

		while (attempts < maxAttempts) {
			try {
				attempts++;
				console.log(`🚀 Tentativa ${attempts}/${maxAttempts} - Enviando para Railway...`);

				const response = await fetch(`${RAILWAY_API_URL}/api/process-video`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						...(API_SECRET_KEY && { "X-API-Key": API_SECRET_KEY }),
					},
					body: JSON.stringify(railwayPayload),
					// Timeout de 10 segundos
					signal: AbortSignal.timeout(10000),
				});

				const data = await response.json();

				if (response.ok) {
					console.log("✅ Pedido enviado com sucesso!");
					return NextResponse.json({
						success: true,
						message: "Vídeo está sendo processado",
						data: {
							childName: railwayPayload.childName,
							email: railwayPayload["customer.email"],
							estimatedTime: data.data?.estimatedTime || "5-10 minutos",
							orderId: body.orderId,
						},
					});
				}

				lastError = data;
				console.warn(`⚠️ Tentativa ${attempts} falhou:`, data);

				// Se não for erro de servidor (5xx), não tenta novamente
				if (response.status < 500) {
					break;
				}

				// Aguarda antes de tentar novamente (exponential backoff)
				if (attempts < maxAttempts) {
					await new Promise((resolve) => setTimeout(resolve, 1000 * attempts));
				}
			} catch (error) {
				lastError = error;
				console.error(`❌ Erro na tentativa ${attempts}:`, error);

				if (attempts < maxAttempts) {
					await new Promise((resolve) => setTimeout(resolve, 1000 * attempts));
				}
			}
		}

		// Se chegou aqui, todas as tentativas falharam
		console.error("❌ Todas as tentativas falharam");

		// Em produção, salvar em fila para retry posterior
		// await saveToRetryQueue(railwayPayload);

		return NextResponse.json(
			{
				success: false,
				message: "Não foi possível processar o vídeo no momento. Tente novamente em alguns minutos.",
				error: lastError,
			},
			{ status: 503 }
		);
	} catch (error) {
		console.error("❌ Erro crítico:", error);
		return NextResponse.json(
			{
				success: false,
				message: "Erro interno do servidor",
				error: error instanceof Error ? error.message : "Erro desconhecido",
			},
			{ status: 500 }
		);
	}
}

/**
 * GET /api/purchase-confirmed
 * Health check
 */
export async function GET() {
	return NextResponse.json({
		status: "online",
		service: "Purchase Confirmation Handler",
		railwayConfigured: !!RAILWAY_API_URL,
		timestamp: new Date().toISOString(),
	});
}
