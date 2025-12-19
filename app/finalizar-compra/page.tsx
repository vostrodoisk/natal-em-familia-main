"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import Script from "next/script"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Star, Lock, Check, Edit, Loader2 } from "lucide-react"

interface IdentificationStepProps {
    email: string
    cpf?: string
    phone?: string
    onEmailChange: (email: string) => void
    onCpfChange?: (cpf: string) => void
    onPhoneChange?: (phone: string) => void
    onNext: () => void
    fields: { email: boolean; cpf: boolean; phone: boolean }
    cpfError?: string | null
}

function IdentificationStep({
    email,
    cpf,
    phone,
    onEmailChange,
    onCpfChange,
    onPhoneChange,
    onNext,
    fields,
}: IdentificationStepProps) {
    const [isValid, setIsValid] = useState(false)
    const [localCpfError, setLocalCpfError] = useState<string | null>(null)

    const validateCPF = (cpf: string): boolean => {
        const numbers = cpf.replace(/\D/g, "")
        if (numbers.length !== 11) return false
        if (/^(\d)\1+$/.test(numbers)) return false

        let sum = 0
        for (let i = 0; i < 9; i++) {
            sum += Number.parseInt(numbers.charAt(i)) * (10 - i)
        }
        let digit = 11 - (sum % 11)
        digit = digit >= 10 ? 0 : digit
        if (Number.parseInt(numbers.charAt(9)) !== digit) return false

        sum = 0
        for (let i = 0; i < 10; i++) {
            sum += Number.parseInt(numbers.charAt(i)) * (11 - i)
        }
        digit = 11 - (sum % 11)
        digit = digit >= 10 ? 0 : digit
        return Number.parseInt(numbers.charAt(10)) === digit
    }

    const formatCPF = (value: string) => {
        const numbers = value.replace(/\D/g, "")
        const cpf = numbers.slice(0, 11)
        if (cpf.length <= 3) return cpf
        else if (cpf.length <= 6) return `${cpf.slice(0, 3)}.${cpf.slice(3)}`
        else if (cpf.length <= 9) return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6)}`
        else return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`
    }

    const formatPhone = (value: string) => {
        const numbers = value.replace(/\D/g, "")
        const phone = numbers.slice(0, 11)
        if (phone.length <= 2) return phone.length ? `(${phone}` : phone
        else if (phone.length <= 7) return `(${phone.slice(0, 2)}) ${phone.slice(2)}`
        else return `(${phone.slice(0, 2)}) ${phone.slice(2, 7)}-${phone.slice(7)}`
    }

    const validateForm = () => {
        const emailValid = fields.email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) : true
        const cpfValid = fields.cpf ? (cpf || "").length === 14 && validateCPF(cpf || "") : true
        const phoneValid = fields.phone ? (phone || "").replace(/\D/g, "").length >= 10 : true

        const valid = emailValid && cpfValid && phoneValid
        setIsValid(valid)
    }

    useEffect(() => {
        validateForm()
    }, [email, cpf, phone])

    const handleCpfChange = (value: string) => {
        if (onCpfChange) {
            const formattedCPF = formatCPF(value)
            onCpfChange(formattedCPF)
            if (fields.cpf && formattedCPF.length === 14) {
                setLocalCpfError(validateCPF(formattedCPF) ? null : "CPF inválido")
            } else {
                setLocalCpfError(null)
            }
        }
    }

    const handlePhoneChange = (value: string) => {
        if (onPhoneChange) {
            onPhoneChange(formatPhone(value))
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (isValid) {
            onNext()
        }

        const standardizedEmail = email.replace(/\s/g, '').toLowerCase();
        const standardizedPhone = phone?.replace(/[^0-9]/g, '').replace(/^0+/, '');
        const countryCode = '55';
        const fullPhone = countryCode + standardizedPhone;
        const clientUserAgent = navigator.userAgent;

        try {
            const ipResponse = await fetch('/api/get-client-ip');
            const { ip, region, city, zip, ip_countryCode } = await ipResponse.json();

            if (typeof window.fbq === 'function') {
                window.fbq('track', 'AddPaymentInfo', {
                    value: 19.90,
                    user_data: {
                        em: standardizedEmail || "",
                        ph: fullPhone || "",
                        client_ip_address: ip || "",
                        client_user_agent: clientUserAgent || "",
                        ct: city || "",
                        st: region || "",
                        // zp: zip,
                        country: ip_countryCode || "br",
                    },
                    currency: 'BRL',
                    content_name: 'Recado especial do Papai Noel para crianças',
                    content_ids: ['video-personalizado-papai-noel-kids'],
                    content_category: 'Recado personalizado do Papai Noel para crianças',
                    content_type: 'product',
                    num_items: 1,
                });
            }
        } catch (err) {
            console.error("Erro ao capturar dados para o pixel:", err)
        }
    }

    return (
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-gray-100">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg">
                    1
                </div>
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">IDENTIFICAÇÃO</h2>
            </div>
            <form onSubmit={handleSubmit} className="space-y-8">
                {fields.email && (
                    <div>
                        <Label htmlFor="email" className="text-gray-700 font-semibold text-sm uppercase tracking-wide mb-3 block">
                            E-mail
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => onEmailChange(e.target.value)}
                            className="h-16 bg-gray-50 border-2 border-gray-200 rounded-2xl placeholder:text-gray-400 text-lg focus:border-green-500 focus:bg-white transition-all duration-300"
                            placeholder="seu@email.com"
                            required
                        />
                    </div>
                )}
                {fields.cpf && (
                    <div>
                        <Label htmlFor="cpf" className="text-gray-700 font-semibold text-sm uppercase tracking-wide mb-3 block">
                            CPF
                        </Label>
                        <Input
                            id="cpf"
                            type="text"
                            value={cpf || ""}
                            onChange={(e) => handleCpfChange(e.target.value)}
                            className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-lg focus:border-green-500 focus:bg-white transition-all duration-300 ${localCpfError ? "border-red-500" : "border-gray-200"
                                }`}
                            placeholder="000.000.000-00"
                            required
                            maxLength={14}
                        />
                        {localCpfError && <p className="text-sm text-red-500 mt-1">{localCpfError}</p>}
                    </div>
                )}
                {fields.phone && (
                    <div>
                        <Label htmlFor="phone" className="text-gray-700 font-semibold text-sm uppercase tracking-wide mb-3 block">
                            Celular
                        </Label>
                        <Input
                            id="phone"
                            type="text"
                            value={phone || ""}
                            onChange={(e) => handlePhoneChange(e.target.value)}
                            className="h-16 bg-gray-50 border-2 border-gray-200 rounded-2xl placeholder:text-gray-400 text-lg focus:border-green-500 focus:bg-white transition-all duration-300"
                            placeholder="(00) 00000-0000"
                            required
                            maxLength={15}
                        />
                    </div>
                )}
                <Button
                    type="submit"
                    className={`w-full h-16 text-white font-bold text-lg mt-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl ${!isValid ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                        }`}
                    disabled={!isValid}
                >
                    Continuar
                </Button>
            </form>
        </div>
    )
}

function PaymentStep({
    formData,
    onBack,
    selectedBumps,
    onToggleBump,
    onPixGenerated,
}: {
    formData: any
    onBack: () => void
    selectedBumps: string[]
    onToggleBump: (bumpId: string) => void
    onPixGenerated: (data: { code: string; qrcode_base64: string; total_amount: number }) => void
}) {
    const router = useRouter()
    const pollingRef = useRef(false)
    const [isProcessingPayment, setIsProcessingPayment] = useState(false)

    const basePrice = 19.9
    const bumpPrices: Record<string, number> = {
        "fast-delivery": 9.9,
        "carta-presentes": 4.9,
        "carta-comportamento": 4.9,
    }

    const bumps = [
        {
            id: "fast-delivery",
            title: "Entrega expressa (2h)",
            price: 9.9,
            description: "Receba o vídeo em até 2 horas após a compra",
        },
        {
            id: "carta-presentes",
            title: "Carta de Presentes (PDF)",
            price: 4.9,
            description: "Carta personalizada para imprimir",
        },
        {
            id: "carta-comportamento",
            title: "Certificado de Comportamento (PDF)",
            price: 4.9,
            description: "Carta personalizada para imprimir",
        },
    ]

    const bumpsTotal = selectedBumps.reduce((sum, bumpId) => sum + (bumpPrices[bumpId] || 0), 0)
    const total = basePrice + bumpsTotal

    const PixTitleRef = useRef<HTMLHeadingElement>(null)

    const handlePayment = async () => {
        console.log("Processando pagamento...", formData, selectedBumps)

        setIsProcessingPayment(true)

        try {
            // Calcular valor total em centavos
            const basePriceInCents = 1990 // R$ 19,90 em centavos
            const bumpPricesInCents: Record<string, number> = {
                'fast-delivery': 990,
                "carta-presentes": 490,
                "carta-comportamento": 490,
            }
            const bumpsTotalInCents = selectedBumps.reduce(
                (sum, bumpId) => sum + (bumpPricesInCents[bumpId] || 0),
                0
            )
            const totalAmountInCents = basePriceInCents + bumpsTotalInCents

            // Pegar saleId da URL (se disponível)
            const urlParams = new URLSearchParams(window.location.search)
            const saleId = urlParams.get("saleId")

            // Preparar dados para a API
            const pixData = {
                saleId: saleId,
                email: formData.email,
                phone: formData.phone,
                document: formData.cpf,
                amount: totalAmountInCents,
                selected_bumps: JSON.stringify(selectedBumps),
            }

            console.log(pixData)

            // Enviar para a API
            const response = await fetch("/api/generate-pix", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(pixData),
            })

            let result: any
            try {
                result = await response.json()
            } catch (parseError) {
                console.error("Erro ao interpretar resposta da API PIX:", parseError)
                alert("Erro ao gerar PIX. Tente novamente em alguns instantes.")
                setIsProcessingPayment(false)
                return
            }

            if (!response.ok || !result?.success) {
                console.error("Erro ao gerar PIX:", result)
                alert("Erro ao gerar PIX. Tente novamente em alguns instantes.")
                setIsProcessingPayment(false)
                return
            }

            console.log("PIX gerado com sucesso:", result)

            const transactionData = result.transaction?.data
            if (!transactionData) {
                console.error("Resposta PIX sem transaction.data:", result)
                alert("Erro ao gerar PIX. Tente novamente em alguns instantes.")
                setIsProcessingPayment(false)
                return
            }

            const pixFromApi = transactionData.pix
            const code: string =
                pixFromApi?.code ||
                transactionData.qr_code ||
                transactionData.pix_copia_cola

            if (!code) {
                console.error("Código PIX ausente na resposta:", transactionData)
                alert("Erro ao gerar PIX. Tente novamente em instantes.")
                setIsProcessingPayment(false)
                return
            }

            const totalAmountFromApi: number =
                typeof transactionData.total_amount === "number"
                    ? transactionData.total_amount
                    : typeof transactionData.amount === "number"
                        ? transactionData.amount
                        : totalAmountInCents

            // Armazenar dados do PIX e avançar para próximo step
            onPixGenerated({
                code,
                qrcode_base64: pixFromApi?.qrcode_base64 || "",
                total_amount: totalAmountFromApi,
            })

            setTimeout(() => {
                PixTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }, 100)

            pollingRef.current = true

            const ipResponse = await fetch('/api/get-client-ip');
            const { ip, region, city, zip, ip_countryCode } = await ipResponse.json();

            const poll = async () => {
                if (!pollingRef.current) return

                try {
                    const r = await fetch("/api/payment_status", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ saleId }),
                    })

                    const standardizedEmail = formData.email.replace(/\s/g, '').toLowerCase();
                    const standardizedPhone = formData.email?.replace(/[^0-9]/g, '').replace(/^0+/, '');
                    const countryCode = '55';
                    const fullPhone = countryCode + standardizedPhone;
                    const clientUserAgent = navigator.userAgent;



                    const json = await r.json()
                    if (json?.ok && json.saleStatus) {
                        const status = json.saleStatus
                        console.log("ok payment_status returned:", json)

                        if (status === "approved") {
                            pollingRef.current = false

                            if (typeof window.fbq === 'function') {
                                window.fbq('track', 'Purchase', {
                                    value: totalAmountInCents / 100 || 19.90,
                                    user_data: {
                                        em: standardizedEmail || "",
                                        ph: fullPhone || "",
                                        client_ip_address: ip || "",
                                        client_user_agent: clientUserAgent || "",
                                        ct: city || "",
                                        st: region || "",
                                        // zp: zip,
                                        country: ip_countryCode || "br",
                                    },
                                    currency: 'BRL',
                                    content_name: 'Recado especial do Papai Noel para crianças',
                                    content_ids: ['video-personalizado-papai-noel-kids'],
                                    content_category: 'Recado personalizado do Papai Noel para crianças',
                                    content_type: 'product',
                                    num_items: 1,
                                });
                            }

                            // let fastVar = 0
                            // for (let index = 0; index < selectedBumps.length; index++) {
                            //     const element = selectedBumps[index];
                            //     if (element === 'fast-delivery') {
                            //         fastVar = 1
                            //     }
                            // }

                            setTimeout(() => {
                                router.push(`/obrigado?email=${formData.email}&celular=${formData.phone}&whatsapp=0`)
                            }, 12733);

                            return
                        }
                    }

                    setTimeout(poll, 15000)
                } catch (err) {
                    console.error("poll error", err)
                    setTimeout(poll, 15000)
                }
            }

            setTimeout(poll, 2000)

            // Finaliza o loading após exibir o PIX
            setIsProcessingPayment(false)
        } catch (error) {
            console.error("Erro na requisição:", error)
            alert("Erro ao processar pagamento. Tente novamente.")
            setIsProcessingPayment(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900">IDENTIFICAÇÃO</h3>
                            {formData.email && <p className="text-sm text-gray-600">{formData.email}</p>}
                            {formData.cpf && <p className="text-sm text-gray-600">{formData.cpf}</p>}
                            {formData.phone && <p className="text-sm text-gray-600">{formData.phone}</p>}
                        </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={onBack} className="text-gray-500 hover:text-gray-700">
                        <Edit className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-gray-100">
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg">
                        2
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">PAGAMENTO</h2>
                </div>

                <div className="bg-gray-50 rounded-2xl p-4 mb-6">
                    <div className="flex justify-between text-sm mb-2">
                        <span>Vídeo Personalizado</span>
                        <span>R$ {basePrice.toFixed(2).replace('.', ',')}</span>
                    </div>
                    {selectedBumps.map((bumpId) => (
                        <div key={bumpId} className="flex justify-between text-sm mb-2 text-gray-600">
                            <span>
                                {bumpId === "fast-delivery"
                                    ? "Entrega Expressa"
                                    : bumpId === "carta-presentes"
                                        ? "Carta de Presentes"
                                        : "Certificado de Comportamento"}
                            </span>
                            <span>+ R$ {bumpPrices[bumpId].toFixed(2).replace('.', ',')}</span>
                        </div>
                    ))}
                    <div className="border-t border-gray-300 pt-2 mt-2 flex justify-between font-bold text-lg text-green-600">
                        <span>Total</span>
                        <span>R$ {total.toFixed(2).replace('.', ',')}</span>
                    </div>
                </div>

                <div className="space-y-3 mb-6">
                    <h3 className="font-bold text-gray-700 text-sm tracking-wide mb-3">Você também pode gostar:</h3>
                    {bumps.map((bump) => (
                        <div
                            key={bump.id}
                            onClick={() => onToggleBump(bump.id)}
                            className={`border-2 rounded-2xl p-4 cursor-pointer transition-all ${selectedBumps.includes(bump.id)
                                ? "border-green-500 bg-green-50"
                                : "border-gray-200 hover:border-gray-300"
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 mt-1 ${selectedBumps.includes(bump.id) ? "border-green-500 bg-green-500" : "border-gray-300"
                                        }`}
                                >
                                    {selectedBumps.includes(bump.id) && <Check className="w-4 h-4 text-white" />}
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <h4 className="font-bold text-gray-900 text-sm">{bump.title}</h4>
                                        <span className="text-green-600 font-bold text-sm">+ R$ {bump.price.toFixed(2).replace('.', ',')}</span>
                                    </div>
                                    <p className="text-xs text-gray-600">{bump.description}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-6 mb-8" ref={PixTitleRef}>
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-4 h-4 rounded-full border-2 border-green-500 bg-green-500 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-white" />
                        </div>
                        <span className="font-medium text-gray-900">Pix</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                        A confirmação de pagamento é realizada em poucos minutos. Utilize o aplicativo do seu banco para pagar.
                    </p>
                    <Button
                        onClick={handlePayment}
                        disabled={isProcessingPayment}
                        className="w-full h-16 text-white text-lg bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isProcessingPayment ? (
                            <div className="flex items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span>Processando...</span>
                            </div>
                        ) : (
                            "Finalizar Pagamento"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}

function CheckoutHeader() {
    return (
        <header className="bg-white border-b border-gray-200 px-4 py-3">
            <div className="max-w-md mx-auto flex items-center justify-center">
                <div className="flex items-center gap-2 text-xs md:text-sm text-gray-600">
                    <Lock className="w-4 h-4 md:w-5 md:h-5" />
                    <div>
                        <div className="font-medium">PAGAMENTO</div>
                        <div className="text-xs">100% SEGURO</div>
                    </div>
                </div>
            </div>
        </header>
    )
}

function StepProgress({ currentStep }: { currentStep: number }) {
    return (
        <div className="flex items-center justify-center py-4">
            <div className="flex items-center space-x-2">
                {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className={`w-3 h-3 rounded-full ${i + 1 <= currentStep ? "bg-green-500" : "bg-gray-300"}`} />
                ))}
            </div>
        </div>
    )
}

function PixDisplay({
    pixCode,
    qrcodeBase64,
    totalAmount,
}: {
    pixCode: string
    qrcodeBase64: string
    totalAmount: number
}) {
    const [copied, setCopied] = useState(false)

    const handleCopyPixCode = async () => {
        try {
            await navigator.clipboard.writeText(pixCode)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error("Erro ao copiar:", err)
        }
    }

    const formatCurrency = (cents: number) => {
        return (cents / 100).toFixed(2).replace(".", ",")
    }

    return (
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-gray-100">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg">
                    3
                </div>
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">PAGAMENTO PIX</h2>
            </div>

            <div className="bg-green-50 rounded-2xl p-4 mb-6 text-center">
                <p className="text-sm text-gray-600 mb-1">Valor a pagar</p>
                <p className="text-3xl font-bold text-green-600">R$ {formatCurrency(totalAmount)}</p>
            </div>

            <div className="mb-4">
                <Label className="text-gray-700 font-semibold text-sm uppercase tracking-wide mb-3 block">
                    Código PIX Copia e Cola
                </Label>
                <div className="relative">
                    <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-4 pr-14 overflow-x-auto">
                        <code className="text-xs font-mono text-gray-700 break-all">
                            {pixCode}
                        </code>
                    </div>
                </div>
                <div className="flex justify-center mt-4">
                    <Button
                        onClick={handleCopyPixCode}
                        className={`p-4 rounded-xl ${copied
                            ? "bg-green-500 hover:bg-green-600"
                            : "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                            }`}
                    >
                        {copied ? <Check className="w-5 h-5" /> : `Copiar Código PIX`}
                    </Button>
                </div>
                {copied && (
                    <p className="text-sm text-green-600 mt-2 font-medium">✓ Código copiado!</p>
                )}
            </div>

            <div className="bg-blue-50 rounded-2xl p-4 mb-6">
                <h3 className="font-bold text-gray-900 mb-2">📱 Como pagar:</h3>
                <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
                    <li>Copie o código acima</li>
                    <li>Abra o app do seu banco</li>
                    <li>Abra a aba do PIX</li>
                    <li>Cole o código copiado acima</li>
                    <li>Confirme o pagamento</li>
                </ol>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 mb-4">
                <p className="text-sm text-yellow-800">
                    ⏱️ Após o pagamento confirmado, você será redirecionado automaticamente para a próxima página.
                </p>
            </div>
        </div>
    )
}

export default function CheckoutPage() {
    const router = useRouter()
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const scrollContentRef = useRef<HTMLDivElement>(null)
    const searchParams = useSearchParams()
    const [currentStep, setCurrentStep] = useState(1)
    const [formData, setFormData] = useState({
        email: "",
        cpf: "",
        phone: "",
    })
    const [selectedBumps, setSelectedBumps] = useState<string[]>([])
    const [childName, setChildName] = useState("")
    const [pixData, setPixData] = useState<{
        code: string
        qrcode_base64: string
        total_amount: number
    } | null>(null)

    useEffect(() => {
        const nome = searchParams.get("nome")
        const emailParam = searchParams.get("email")

        if (nome) setChildName(nome)
        if (emailParam) {
            setFormData((prev) => ({ ...prev, email: emailParam }))
        }
    }, [searchParams])

    const updateFormData = (data: Partial<typeof formData>) => {
        setFormData((prev) => ({ ...prev, ...data }))
    }

    const nextStep = () => {
        setCurrentStep((prev) => prev + 1)
    }

    const prevStep = () => {
        setCurrentStep((prev) => prev - 1)
    }

    const toggleBump = (bumpId: string) => {
        setSelectedBumps((prev) => (prev.includes(bumpId) ? prev.filter((id) => id !== bumpId) : [...prev, bumpId]))
    }

    const handlePixGenerated = (data: { code: string; qrcode_base64: string; total_amount: number }) => {
        setPixData(data)
        setCurrentStep(3)
    }

    const basePrice = 19.9
    const bumpPrices: Record<string, number> = {
        'fast-delivery': 9.9,
        "carta-presentes": 4.9,
        "carta-comportamento": 4.9,
    }
    const bumpsTotal = selectedBumps.reduce((sum, bumpId) => sum + (bumpPrices[bumpId] || 0), 0)
    const total = basePrice + bumpsTotal

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current
        const scrollContent = scrollContentRef.current

        if (!scrollContainer || !scrollContent) return

        let scrollPosition = 0
        let animationFrameId: number
        const scrollSpeed = 0.2733345 // pixels per frame

        const scroll = () => {
            scrollPosition += scrollSpeed

            const singleSetWidth = scrollContent.scrollWidth / 2
            if (scrollPosition >= singleSetWidth) {
                scrollPosition = 0
            }

            scrollContainer.scrollLeft = scrollPosition
            animationFrameId = requestAnimationFrame(scroll)
        }

        animationFrameId = requestAnimationFrame(scroll)

        const handleMouseEnter = () => {
            cancelAnimationFrame(animationFrameId)
        }

        const handleMouseLeave = () => {
            animationFrameId = requestAnimationFrame(scroll)
        }

        scrollContainer.addEventListener("mouseenter", handleMouseEnter)
        scrollContainer.addEventListener("mouseleave", handleMouseLeave)

        return () => {
            cancelAnimationFrame(animationFrameId)
            scrollContainer.removeEventListener("mouseenter", handleMouseEnter)
            scrollContainer.removeEventListener("mouseleave", handleMouseLeave)
        }
    }, [])

    const testimonials = [
        {
            stars: 5,
            text: "Meus filhos de 4 e 3 anos ficaram absolutamente encantados! Valeu cada centavo! Ano que vem to aqui comprando denovo com certeza.",
            image: "/2.jpg",
            imageAlt: "Família assistindo vídeo do Papai Noel",
            initials: "MS",
            name: "Maria Silva",
            location: "São Paulo, SP",
            bgColor: "bg-pink-200",
            textColor: "text-pink-800",
        },
        {
            stars: 5,
            text: "Que experiência incrível! A qualidade do vídeo é excelente e chegou super rápido. Minha filha assistiu umas 10 vezes seguidas. Recomendo muito!",
            image: "/1.jpg",
            imageAlt: "Menina assistindo vídeo do Papai Noel",
            initials: "JS",
            name: "João Santos",
            location: "Rio de Janeiro, RJ",
            bgColor: "bg-blue-200",
            textColor: "text-blue-800",
        },
        {
            stars: 5,
            text: "Simplesmente demais o papai noel falando o nome dela e tudo que preenchemos na hora da compra pro vídeo. Muito emocionante ver o rostinho dela, obrigado de verdade!",
            image: "/3.jpg",
            imageAlt: "Menina assistindo vídeo personalizado do Papai Noel",
            initials: "AC",
            name: "Ana Costa",
            location: "Belo Horizonte, MG",
            bgColor: "bg-purple-200",
            textColor: "text-purple-800",
        },
        {
            stars: 5,
            text: "Meus netos amaram, foi a maior e melhor surpresa possível. Um presente inesquecível que vou guardar para sempre. Obrigado por esse momento.",
            image: "/4.jpg",
            imageAlt: "Netos felizes assistindo vídeo de Natal",
            initials: "RP",
            name: "Rosa Pereira",
            location: "Curitiba, PR",
            bgColor: "bg-green-200",
            textColor: "text-green-800",
        },
        {
            stars: 5,
            text: "Serviço impecável! O vídeo chegou rapidinho e a qualidade superou minhas expectativas. Meu filho assistiu chorando de emoção. Muito obrigado!",
            image: "/5.jpg",
            imageAlt: "Criança emocionada assistindo vídeo",
            initials: "CA",
            name: "Carlos Almeida",
            location: "Porto Alegre, RS",
            bgColor: "bg-yellow-200",
            textColor: "text-yellow-800",
        },
        {
            stars: 5,
            text: "Que ideia genial! Comprei para minha sobrinha e ela não tirou o olho da TV. O Papai Noel sabia tudo sobre ela (claro, nós que enviamos né kkkkk), foi demais. Experiência mágica!",
            image: "/6.jpg",
            imageAlt: "Criança assistindo vídeo feliz",
            initials: "LF",
            name: "Luciana Fernandes",
            location: "Brasília, DF",
            bgColor: "bg-indigo-200",
            textColor: "text-indigo-800",
        },
        {
            stars: 5,
            text: "MELHOR COMPRA do ANO! A facilidade pra personalizar e quão rápido chegou impressionou a mim e minha esposa. Minha filha não preciso nem dizer, amou! A família Ribeiro agradece demais ao Natal Em Família.",
            image: "/7.jpg",
            imageAlt: "Menina feliz com vídeo do papai noel",
            initials: "PM",
            name: "Pedro Ribeiro",
            location: "Recife, PE",
            bgColor: "bg-red-200",
            textColor: "text-red-800",
        },
    ]

    return (
        <div className="min-h-screen bg-gray-50">
            <Script
                id="facebook-pixel"
                strategy="afterInteractive"
                dangerouslySetInnerHTML={{
                    __html: `
                        !function(f,b,e,v,n,t,s)
                        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                        n.queue=[];t=b.createElement(e);t.async=!0;
                        t.src=v;s=b.getElementsByTagName(e)[0];
                        s.parentNode.insertBefore(t,s)}(window, document,'script',
                        'https://connect.facebook.net/en_US/fbevents.js');
                        fbq('init', '1402872784010051');
                        fbq('track', 'PageView');
                    `,
                }}
            />

            <div className="max-w-md mx-auto">

                <div
                    style={{
                        margin: "20px",
                        width: '90%',
                        borderRadius: "18px",
                        height: '250px',
                        backgroundImage: 'url("/banner.png")',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                    }}
                />

                {/* <div className="bg-green-500 text-white text-center py-4 px-4">
                    <h1 className="text-base md:text-lg font-medium">Últimos vídeos nesse valor antes do natal!</h1>
                </div> */}

                <div className="px-4 space-y-6 mt-6">
                    <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl text-green-300">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M20.2426 4.75736C22.5053 7.02472 22.583 10.637 20.4786 12.993L11.9999 21.485L3.52138 12.993C1.41705 10.637 1.49571 7.01901 3.75736 4.75736C6.02157 2.49315 9.64519 2.41687 12.001 4.52853C14.35 2.42 17.98 2.49 20.2426 4.75736ZM5.17157 6.17157C3.68183 7.66131 3.60704 10.0473 4.97993 11.6232L11.9999 18.6543L19.0201 11.6232C20.3935 10.0467 20.319 7.66525 18.827 6.1701C17.3397 4.67979 14.9458 4.60806 13.3743 5.98376L9.17157 10.1869L7.75736 8.77264L10.582 5.946L10.5002 5.87701C8.92545 4.61197 6.62322 4.71993 5.17157 6.17157Z"></path></svg>
                            </div>
                            <div className="flex-1">
                                <div className="text-sm text-gray-900 font-medium">
                                    {childName
                                        ? `Vídeo Personalizado do Papai Noel para ${childName}`
                                        : "Vídeo Personalizado do Papai Noel"}
                                </div>
                                {/* <div className="text-xs text-gray-500">Entrega em até 24 horas</div> */}
                            </div>
                        </div>
                        <div className="border-t border-gray-200 pt-4">
                            <div className="flex justify-between font-bold text-lg">
                                <span className="text-green-500">Total</span>
                                <span className="text-green-500">R$ {total.toFixed(2).replace('.', ',')}</span>
                            </div>
                        </div>
                    </div>

                    <StepProgress currentStep={currentStep} />

                    {currentStep === 1 && (
                        <IdentificationStep
                            email={formData.email}
                            cpf={formData.cpf}
                            phone={formData.phone}
                            onEmailChange={(email) => updateFormData({ email })}
                            onCpfChange={(cpf) => updateFormData({ cpf })}
                            onPhoneChange={(phone) => updateFormData({ phone })}
                            onNext={nextStep}
                            fields={{ email: true, cpf: true, phone: true }}
                        />
                    )}
                    {currentStep === 2 && (
                        <PaymentStep
                            formData={formData}
                            onBack={prevStep}
                            selectedBumps={selectedBumps}
                            onToggleBump={toggleBump}
                            onPixGenerated={handlePixGenerated}
                        />
                    )}
                    {currentStep === 3 && pixData && (
                        <PixDisplay
                            pixCode={pixData.code}
                            qrcodeBase64={pixData.qrcode_base64}
                            totalAmount={pixData.total_amount}
                        />
                    )}

                    <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">O que nossos clientes dizem</h3>
                        <div className="relative max-w-7xl mx-auto">
                            <div className="absolute left-0 top-0 bottom-0 w-24 md:w-32 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none" />
                            <div className="absolute right-0 top-0 bottom-0 w-24 md:w-32 bg-gradient-to-l from-gray-50 to-transparent z-10 pointer-events-none" />

                            <div
                                ref={scrollContainerRef}
                                className="overflow-x-hidden"
                                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                            >
                                <style jsx>{`
                                    div::-webkit-scrollbar {
                                        display: none;
                                    }
                                `}</style>
                                <div ref={scrollContentRef} className="flex gap-6">
                                    {testimonials.map((testimonial, index) => (
                                        <div
                                            key={`original-${index}`}
                                            className="bg-white rounded-2xl p-5 md:p-6 shadow-lg flex-shrink-0 w-[280px] md:w-[350px]"
                                        >
                                            <div className="flex gap-1 mb-3 md:mb-4">
                                                {[...Array(testimonial.stars)].map((_, i) => (
                                                    <Star key={i} className="w-4 h-4 md:w-5 md:h-5 fill-yellow-400 text-yellow-400" />
                                                ))}
                                            </div>
                                            <p className="text-sm md:text-base text-gray-700 mb-3 md:mb-4">{testimonial.text}</p>
                                            <img
                                                src={testimonial.image || "/placeholder.svg"}
                                                alt={testimonial.imageAlt}
                                                className="w-full h-48 object-cover rounded-lg mb-3"
                                            />
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`w-10 h-10 rounded-full ${testimonial.bgColor} flex items-center justify-center ${testimonial.textColor} font-semibold text-sm`}
                                                >
                                                    {testimonial.initials}
                                                </div>
                                                <div>
                                                    <p className="text-sm md:text-base font-semibold text-gray-900">{testimonial.name}</p>
                                                    <p className="text-xs md:text-sm text-gray-500">{testimonial.location}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {testimonials.map((testimonial, index) => (
                                        <div
                                            key={`duplicate-${index}`}
                                            className="bg-white rounded-2xl p-5 md:p-6 shadow-lg flex-shrink-0 w-[280px] md:w-[350px]"
                                        >
                                            <div className="flex gap-1 mb-3 md:mb-4">
                                                {[...Array(testimonial.stars)].map((_, i) => (
                                                    <Star key={i} className="w-4 h-4 md:w-5 md:h-5 fill-yellow-400 text-yellow-400" />
                                                ))}
                                            </div>
                                            <p className="text-sm md:text-base text-gray-700 mb-3 md:mb-4">{testimonial.text}</p>
                                            <img
                                                src={testimonial.image || "/placeholder.svg"}
                                                alt={testimonial.imageAlt}
                                                className="w-full h-48 object-cover rounded-lg mb-3"
                                            />
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`w-10 h-10 rounded-full ${testimonial.bgColor} flex items-center justify-center ${testimonial.textColor} font-semibold text-sm`}
                                                >
                                                    {testimonial.initials}
                                                </div>
                                                <div>
                                                    <p className="text-sm md:text-base font-semibold text-gray-900">{testimonial.name}</p>
                                                    <p className="text-xs md:text-sm text-gray-500">{testimonial.location}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <CheckoutHeader />
        </div>
    )
}
