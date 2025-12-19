"use client"

import { useSearchParams } from "next/navigation"
import { CheckCircle2, Mail, Smartphone } from "lucide-react"
import { Suspense } from "react"

function ThankYouContent() {
    const searchParams = useSearchParams()
    const email = searchParams.get("email") || ""
    const celular = searchParams.get("celular") || ""
    const whatsapp = searchParams.get("whatsapp") === "1"
    // const fastVar = searchParams.get("fast") === "1"

    return (
        <div className="min-h-screen bg-gradient-to-b from-red-50 to-white flex items-center justify-center p-4">
            <div className="max-w-2xl w-full">
                {/* Success Icon */}
                <div className="flex justify-center mb-6">
                    <div className="bg-green-100 rounded-full p-4">
                        <CheckCircle2 className="w-16 h-16 text-green-600" />
                    </div>
                </div>

                {/* Main Message */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Obrigado pela compra! 🎅</h1>
                    <p className="text-lg text-gray-600">Seu pedido foi confirmado com sucesso!</p>
                </div>

                {/* Delivery Info Card */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 md:p-8 mb-6">
                    <div className="flex items-start gap-3 mb-4">
                        {whatsapp ? (
                            <Smartphone className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                        ) : (
                            <Mail className="w-6 h-6 text-[#8B2020] flex-shrink-0 mt-1" />
                        )}
                        <div>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">Seu vídeo chegará em breve</h2>
                            <p className="text-gray-600">
                                {whatsapp ? (
                                    <>
                                        Enviaremos o vídeo personalizado do Papai Noel diretamente no WhatsApp:{" "}
                                        <span className="font-semibold text-gray-900">{celular}</span>
                                    </>
                                ) : (
                                    <>
                                        Enviaremos o vídeo personalizado do Papai Noel para o e-mail:{" "}
                                        <span className="font-semibold text-gray-900">{email}</span> (não se esqueça de conferir as caixas de Spam)
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Upsell Card */}
                <div className="bg-gradient-to-r from-[#8B2020] to-[#A52A2A] rounded-2xl shadow-lg p-6 md:p-8 text-white">
                    <div className="text-center">
                        <p className="text-sm uppercase tracking-wide mb-2 opacity-90">Oferta Especial</p>
                        <h3 className="text-2xl md:text-3xl font-bold mb-3">Quer surpreender outra criança?</h3>
                        <p className="text-lg mb-2 opacity-95">Crie mais um vídeo personalizado por apenas</p>
                        <div className="text-4xl md:text-5xl font-bold mb-6">R$ 19,90</div>
                        <a
                            href="https://natalemfamilia.com"
                            className="inline-block bg-white text-[#8B2020] px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg"
                        >
                            Criar Outro Vídeo
                        </a>
                    </div>
                </div>

                {/* Footer Note */}
                <p className="text-center text-sm text-gray-500 mt-8">Caso tenha alguma dúvida, entre em contato conosco por ajuda@natalemfamilia.com</p>
            </div>
        </div>
    )
}

export default function ThankYouPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-gradient-to-b from-red-50 to-white flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8B2020] mx-auto"></div>
                    </div>
                </div>
            }
        >
            <ThankYouContent />
        </Suspense>
    )
}
