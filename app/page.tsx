"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Check, Zap, Star, ChevronDown, Loader2, UtensilsCrossed } from "lucide-react"
import Script from "next/script"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter } from "next/navigation" // Import useRouter for redirection
import VideoPlayer from "@/components/VideoPlayer"

export default function NatalEspecialPage() {
    const [selectedBumps, setSelectedBumps] = useState<string[]>([])
    const onToggleBump = (id: string) => {
        setSelectedBumps(prev =>
            prev.includes(id)
                ? prev.filter(b => b !== id)
                : [...prev, id]
        )
    }
    const [showPersonalize, setShowPersonalize] = useState(false)
    const [openFaq, setOpenFaq] = useState<number | null>(null)
    const pricingRef = useRef<HTMLDivElement>(null)
    const personalizeTitleRef = useRef<HTMLHeadingElement>(null)
    const router = useRouter() // Initialize useRouter for redirection
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const scrollContentRef = useRef<HTMLDivElement>(null)

    // Form state
    const [childName, setChildName] = useState("")
    const [email, setEmail] = useState("")
    const [customer_name, setCustomerName] = useState("")
    const [phone, setPhone] = useState("")
    const [cpf, setCpf] = useState("")
    const [localCpfError, setLocalCpfError] = useState<string | null>(null)
    const [gender, setGender] = useState("")
    const [age, setAge] = useState(5) // Estado para idade da criança
    const [behavior, setBehavior] = useState("")
    const [activeTab, setActiveTab] = useState("dados")
    const [selectedTemplate, setSelectedTemplate] = useState("")

    const [activity, setActivity] = useState<string | "skip">("")
    const [routine, setRoutine] = useState<string | "skip">("")
    const [compliment, setCompliment] = useState<string | "skip">("")
    const [observation, setObservation] = useState<string | "skip">("")
    const [advice, setAdvice] = useState<string | "skip">("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const pollingRef = useRef(false)

    const activityOptions = [
        { value: "Ouvi dizer que ama andar de patinete", label: "Ouvi dizer que ama andar de patinete" },
        { value: "Ouvi dizer que ama brincar de carrinho de corrida", label: "Ouvi dizer que ama brincar de carrinho de corrida" },
        { value: "Ouvi dizer que ama ler a Bíblia de Jesus", label: "Ouvi dizer que ama ler a Bíblia de Jesus" },
        { value: "Ouvi dizer que ama brincar com robôs", label: "Ouvi dizer que ama brincar com robôs" },
        { value: "Ouvi dizer que ama montar com blocos de construção", label: "Ouvi dizer que ama montar com blocos de construção" },
        { value: "Ouvi dizer que ama pintar as unhas e brincar de salão", label: "Ouvi dizer que ama pintar as unhas e brincar de salão" },
        { value: "Ouvi dizer que ama cantar", label: "Ouvi dizer que ama cantar" },
        { value: "Ouvi dizer que ama cantar e dançar", label: "Ouvi dizer que ama cantar e dançar" },
        { value: "Ouvi dizer que ama cantar e fazer coreografias", label: "Ouvi dizer que ama cantar e fazer coreografias" },
        { value: "Ouvi dizer que ama unicórnios", label: "Ouvi dizer que ama unicórnios" },
        { value: "Ouvi dizer que ama pintar e colorir", label: "Ouvi dizer que ama pintar e colorir" },
        { value: "Ouvi dizer que ama jogar futebol", label: "Ouvi dizer que ama jogar futebol" },
        { value: "Ouvi dizer que ama brincar na piscina", label: "Ouvi dizer que ama brincar na piscina" },
        { value: "Ouvi dizer que ama ir ao parque de diversões", label: "Ouvi dizer que ama ir ao parque de diversões" },
        { value: "Ouvi dizer que ama assistir desenhos", label: "Ouvi dizer que ama assistir desenhos" },
        { value: "Ouvi dizer que ama muito os avós", label: "Ouvi dizer que ama muito os avós" },
        { value: "Ouvi dizer que ama muito os pais", label: "Ouvi dizer que ama muito os pais" },
        { value: "Ouvi dizer que ama muito a sua mamãe", label: "Ouvi dizer que ama muito a mamãe" },
        { value: "Ouvi dizer que ama muito o seu papai", label: "Ouvi dizer que ama muito o papai" },
        { value: "Ouvi dizer que faz aula de ballet", label: "Ouvi dizer que faz aula de ballet" },
        { value: "Ouvi dizer que você ama brincar com a turma da escola", label: "Ouvi dizer que você ama brincar com a turma da escola" },
        { value: "Ouvi dizer que você ama brincar com massinha", label: "Ouvi dizer que você ama brincar com massinha" },
        { value: "Ouvi dizer que você ama brincar de casinha", label: "Ouvi dizer que você ama brincar de casinha" },
        { value: "Ouvi dizer que você ama sorvete", label: "Ouvi dizer que você ama sorvete" },
        { value: "Ouvi dizer que você ama jogar no tablet", label: "Ouvi dizer que você ama jogar no tablet" },
        { value: "Ouvi dizer que você ama jogos de videogame", label: "Ouvi dizer que você ama jogos de videogame" },
    ]

    const complimentOptions = [
        { value: "Acho incrível que sempre arruma a mesa depois do jantar", label: "Acho incrível que sempre arruma a mesa depois do jantar" },
        { value: "Acho lindo que dá beijinhos de boa noite na mamãe", label: "Acho lindo que dá beijinhos de boa noite na mamãe" },
        { value: "Acho maravilhoso que você esteja lendo bastante a sua Bíblia", label: "Acho maravilhoso que você esteja lendo bastante a sua Bíblia" },
        { value: "Acho incrível que já guarda sozinho os brinquedos", label: "Acho incrível que já guarda sozinho os brinquedos" },
        { value: "Acho maravilhoso que você é sempre tão sorridente", label: "Acho maravilhoso que você é sempre tão sorridente" },
        { value: "Acho lindo que sempre agradece com educação", label: "Acho lindo que sempre agradece com educação" },
        { value: "Acho ótimo que ajuda a regar as plantas", label: "Acho ótimo que ajuda a regar as plantas" },
        { value: "Acho lindo que demonstra tanto carinho pelos pais", label: "Acho lindo que demonstra tanto carinho pelos pais" },
        { value: "Acho ótimo que come legumes sem reclamar", label: "Acho ótimo que come legumes sem reclamar" },
        { value: "Acho incrível que protege a irmã menor", label: "Acho incrível que protege a irmã menor" },
        { value: "Acho incrível que brinca com o irmãozinho com paciência", label: "Acho incrível que brinca com o irmãozinho com paciência" },
        { value: "Acho maravilhoso que ama fazer lição de casa", label: "Acho maravilhoso que ama fazer lição de casa" },
        { value: "Acho incrível que já lê histórias sozinho", label: "Acho incrível que já lê histórias sozinho" },
        { value: "Acho ótimo que já dorme no quarto sozinho", label: "Acho ótimo que já dorme no quarto sozinho" },
        { value: "Acho incrível que já pedala sem rodinhas", label: "Acho incrível que já pedala sem rodinhas" },
        { value: "Acho ótimo que abandonou a chupeta com coragem", label: "Acho ótimo que abandonou a chupeta com coragem" },
        { value: "Acho lindo que desenha com tantos detalhes", label: "Acho lindo que desenha com tantos detalhes" },
        { value: "Acho fofo que dá abraço apertado na mamãe todo dia", label: "Acho fofo que dá abraços apertados na mamãe todo dia" },
        { value: "Acho fofo que dá abraços apertados no papai e na mamãe todo dia", label: "Acho fofo que dá abraços apertados no papai e na mamãe todo dia" },
        { value: "Acho fofo que dá abraços apertados no papai todo dia", label: "Acho fofo que dá abraços apertados no papai todo dia" },
        { value: "Acho maravilhoso que sempre pede por favor", label: "Acho maravilhoso que sempre pede por favor" },
    ]

    const observationOptions = [
        { value: "Eu também sei que papai e mamãe te amam mais que tudo", label: "Eu também sei que papai e mamãe te amam mais que tudo" },
        { value: "Eu também sei que a tia da escola vive te elogiando", label: "Eu também sei que a tia da escola vive te elogiando" },
        { value: "E também sei que você ama ir à Igreja", label: "E também sei que você ama ir à Igreja" },
        { value: "Eu também sei que você ama as aulas de teclado", label: "Eu também sei que você ama as aulas de teclado" },
        { value: "Eu também sei que você ama estudar ciências", label: "Eu também sei que você ama estudar ciências" },
        { value: "Eu também sei que você ama pizza de fim de semana", label: "Eu também sei que você ama pizza de final de semana" },
        { value: "Eu também sei que você ama gatos e cachorros", label: "Eu também sei que você ama gatos e cachorros" },
        { value: "Eu também sei que você colore super bem", label: "Eu também sei que você colore super bem" },
        { value: "Eu também sei que você é super sincero", label: "Eu também sei que você é super sincero" },
        { value: "Eu também sei que você ama o recreio na escola", label: "Eu também sei que você ama o recreio na escola" },
        { value: "Eu também sei que você ama brincar de pega-pega", label: "Eu também sei que você ama brincar de pega-pega" },
        { value: "Eu também sei que você curte basquete", label: "Eu também sei que você curte basquete" },
        { value: "Eu também sei que você ama se vestir de herói", label: "Eu também sei que você ama se vestir de herói" },
        { value: "Eu também sei que você quer muito uma irmãzinha", label: "Eu também sei que você quer muito uma irmãzinha" },
        { value: "Eu também sei que você quer muito um irmãozinho", label: "Eu também sei que você quer muito um irmãozinho" },
        { value: "Eu também sei que você tem um cachorro fofinho", label: "Eu também sei que você tem um cachorro fofinho" },
        { value: "Eu também sei que você tem um gatinho fofinho", label: "Eu também sei que você tem um gatinho fofinho" },
    ]

    const messageOptions = [
        { value: "O seu quarto anda meio desorganizado", label: "O seu quarto anda meio desorganizado" },
        { value: "Você tem visto muitos desenhos ultimamente", label: "Você tem visto muitos desenhos ultimamente" },
        { value: "Você não tem lido muito a Bíblia que ganhou", label: "Você não tem lido muito a Bíblia que ganhou" },
        { value: "Você tem discutido com a irmãzinha", label: "Você tem discutido com a irmãzinha" },
        { value: "Você tem brigado com o irmão", label: "Você tem brigado com o irmão" },
        { value: "Você ainda chupa o dedinho", label: "Você ainda chupa o dedinho" },
        { value: "Você tem comido bastante chocolate", label: "Você tem comido bastante chocolate" },
        { value: "Você tem deitado muito tarde", label: "Você tem deitado muito tarde" },
        { value: "Você tem feito manha em alguns momentos", label: "Você tem feito manha em alguns momentos" },
        { value: "Você tem recusado os vegetais no prato", label: "Você tem recusado os vegetais no prato" },
        { value: "Você esquece de escovar os dentes à noite", label: "Você esquece de escovar os dentes à noite" },
        { value: "Você tem evitado frutas no lanche", label: "Você tem evitado frutas no lanche" },
        { value: "Você ainda prefere dormir na cama dos pais", label: "Você ainda prefere dormir na cama dos pais" },
        { value: "Você fica bastante tempo no tablet", label: "Você fica bastante tempo no tablet" },
        { value: "Você tem roído as unhas", label: "Você tem roído as unhas" },
    ]

    const adviceOptions = [
        { value: "Diga obrigado aos seus pais todos os dias", label: "Diga obrigado aos seus pais todos os dias" },
        { value: "Ajude a montar a árvore de Natal com a família", label: "Ajude a montar a árvore de Natal com a família" },
        { value: "Lembre-se de sempre seguir os passos de Jesus", label: "Lembre-se de sempre seguir os passos de Jesus" },
        { value: "Ajude a mamãe a dobrar as roupas", label: "Ajude a mamãe a dobrar as roupas" },
        { value: "Demonstre amor pela sua família todos os dias", label: "Demonstre amor pela sua família todos os dias" },
        { value: "Coma coisas saudáveis e brinque bastante ao ar livre", label: "Coma coisas saudáveis e brinque bastante ao ar livre" },
        { value: "Dê um abraço bem forte na mamãe hoje", label: "Dê um abraço bem forte na mamãe hoje" },
        { value: "Obedeça papai e mamãe com alegria", label: "Obedeça papai e mamãe com alegria" },
        { value: "Preste atenção nos conselhos dos pais", label: "Preste atenção nos conselhos dos pais" },
        { value: "Capriche na lição de casa", label: "Capriche na lição de casa" },
        { value: "Não esqueça de incluir frutas no lanche", label: "Não esqueça de incluir frutas no lanche" },
        { value: "Corra atrás dos seus sonhos com coragem", label: "Corra atrás dos seus sonhos com coragem" },
        { value: "Guarde os brinquedos depois de brincar", label: "Guarde os brinquedos depois de brincar" },
        { value: "Evite fazer manha quando não ganha o que quer", label: "Evite fazer manha quando não ganha o que quer" },
        { value: "Seja forte e não desista fácil", label: "Seja forte e não desista fácil" },
        { value: "Sorria bastante e espalhe alegria", label: "Sorria bastante e espalhe alegria" },
    ]

    const routineOptions = [
        { value: "Eu sei que é uma criança muito especial", label: "Eu sei que é uma criança muito especial" },
        { value: "Eu sei que já consegue calçar os sapatos sem ajuda", label: "Eu sei que já consegue calçar os sapatos sem ajuda" },
        { value: "Eu sei que o papai te leva de carro para a escola", label: "Eu sei que o papai te leva de carro para a escola" },
        { value: "Eu sei que a mamãe te deixa na porta da escola", label: "Eu sei que a mamãe te deixa na porta da escola" },
        { value: "Eu sei que você pega a van da escola", label: "Eu sei que você pega a van da escola" },
        { value: "Eu sei que você ama ajudar na cozinha", label: "Eu sei que você ama ajudar na cozinha" },
        { value: "Eu sei que você ama jogar bola", label: "Eu sei que você ama jogar bola" },
        { value: "Eu sei que você ama colocar fantasia", label: "Eu sei que você ama colocar fantasia" },
        { value: "Eu sei que você passa o dia inventando brincadeiras", label: "Eu sei que você passa o dia inventando brincadeiras" },
        { value: "Eu sei que você é uma criança super feliz", label: "Eu sei que você é uma criança super feliz" },
        { value: "Eu sei que você vive com um sorriso no rosto", label: "Eu sei que você vive com um sorriso no rosto" },
        { value: "Eu sei que você faz aula de judô", label: "Eu sei que você faz aula de judô" },
        { value: "Eu sei que você faz aula de karatê", label: "Eu sei que você faz aula de karatê" },
        { value: "Eu sei que você já está no ensino fundamental", label: "Eu sei que você já está no ensino fundamental" },
        { value: "Eu sei que você já vai a escolinha", label: "Eu sei que você já vai a escolinha" },
        { value: "Eu sei que você leva uma fruta no lanche", label: "Eu sei que você leva uma fruta no lanche" },
        { value: "Eu sei que você mora numa casa bem bonita", label: "Eu sei que você mora numa casa bem bonita" },
        { value: "Eu sei que você se diverte o dia inteiro", label: "Eu sei que você se diverte o dia inteiro" },
        { value: "Eu sei que você tem um cantinho só seu", label: "Eu sei que você tem um cantinho só seu" },
    ]

    // Versão final do handleSubmit que aguarda o saleId e envia na URL
    const handleSubmit = async () => {
        setIsSubmitting(true)

        // Preparar dados para a API
        // const pixData = {
        //     email: email,
        //     phone: phone,
        //     document: cpf,
        //     name: customer_name,
        //     selected_bumps: JSON.stringify(selectedBumps),
        // }

        const urlParams = new URLSearchParams(window.location.search)

        const ipResponse = await fetch('/api/get-client-ip');
        const { ip, region, city, zip, ip_countryCode } = await ipResponse.json();

        const standardizedEmail = email.replace(/\s/g, '').toLowerCase();
        // const standardizedPhone = phone?.replace(/[^0-9]/g, '').replace(/^0+/, '');
        // const countryCode = '55';
        // const fullPhone = countryCode + standardizedPhone;

        console.log('standardizedEmail: ' + standardizedEmail)

        const clientUserAgent = navigator.userAgent;
        console.log('clientUserAgent: ' + clientUserAgent)

        const trackingData = {
            event: "CHECKOUT_INITIATED",
            // selectedBumps: selectedBumps,
            utms: {
                utm_source: urlParams.get("utm_source") || "",
                utm_campaign: urlParams.get("utm_campaign") || "",
                utm_medium: urlParams.get("utm_medium") || "",
                utm_content: urlParams.get("utm_content") || "",
                utm_term: urlParams.get("utm_term") || "",
                src: urlParams.get("src") || "",
            },
            fbclid: urlParams.get("fbclid") || "",

            sendToEmail: standardizedEmail,
            // sendToPhone: phone,
            // sendToName: customer_name,
            // sendToDocument: cpf,
            clientIp: ip || "",
            clientUserAgent: navigator.userAgent || "",
            clientCity: city || "",
            clientState: region || "",
            clientCountry: ip_countryCode || "br",

            childName: childName,
            gender: gender,
            behavior: behavior,
            template: selectedTemplate,
            santaMessages: {
                advice: advice === "skip" ? "" : advice,
                activities: activity === "skip" ? "" : activity,
                compliments: compliment === "skip" ? "" : compliment,
                observations: observation === "skip" ? "" : observation,
                daily: routine === "skip" ? "" : routine,
                messages: "",
            },
        }

        // Imprimindo no console
        // console.log(JSON.stringify(pixData, null, 2))
        console.log(JSON.stringify(trackingData, null, 2))

        // Enviar para a API
        const response = await fetch("/api/new-purchase", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(trackingData),
        })

        let result: any
        try {
            result = await response.json()
        } catch (parseError) {
            console.error("Erro ao interpretar resposta de new-purchase:", parseError)
            alert("Erro ao tentar finalizar carrinho. Verifique seus dados preenchidos e tente novamente, por favor.")
            setIsSubmitting(false)
            return
        }

        if (!response.ok || !result?.success) {
            console.error("Erro ao gerar nova compra:", result)
            alert("Erro ao tentar finalizar carrinho. Verifique seus dados preenchidos e tente novamente.")
            setIsSubmitting(false)
            return
        }

        const saleId = result.saleId

        // Armazenar dados do PIX e avançar para próximo step
        // setPixCode(pixFromApi)
        // setActiveTab('pix_tab')

        // pollingRef.current = true

        // const poll = async () => {
        //     if (!pollingRef.current) return

        //     try {
        //         let saleId = transactionData.saleId
        //         const r = await fetch("/api/payment_status", {
        //             method: "POST",
        //             headers: { "Content-Type": "application/json" },
        //             body: JSON.stringify({ saleId }),
        //         })

        //         const json = await r.json()
        //         if (json?.ok && json.saleStatus) {
        //             const status = json.saleStatus
        //             console.log("ok payment_status returned:", json)

        //             if (status === "approved") {
        //                 if (typeof window.fbq === 'function') {
        //                     window.fbq('track', 'Purchase', {
        //                         value: total || 19.90,
        //                         user_data: {
        //                             em: standardizedEmail || "",
        //                             ph: fullPhone || "",
        //                             client_ip_address: ip || "",
        //                             client_user_agent: clientUserAgent || "",
        //                             ct: city || "",
        //                             st: region || "",
        //                             // zp: zip,
        //                             country: ip_countryCode || "br",
        //                         },
        //                         currency: 'BRL',
        //                         content_name: 'Recado especial do Papai Noel para crianças',
        //                         content_ids: ['video-personalizado-papai-noel-kids'],
        //                         content_category: 'Recado personalizado do Papai Noel para crianças',
        //                         content_type: 'product',
        //                         num_items: 1,
        //                     });
        //                 }

        //                 pollingRef.current = false

        //                 let fastVar = 0
        //                 for (let index = 0; index < selectedBumps.length; index++) {
        //                     const element = selectedBumps[index];
        //                     if (element === 'fast-delivery') {
        //                         fastVar = 1
        //                     }
        //                 }

        //                 setTimeout(() => { router.push(`/obrigado?email=${standardizedEmail}&celular=${fullPhone}&fbclid=${trackingData.fbclid}&whatsapp=0&fast=${fastVar}`) }, 7331)
        //                 return
        //             }
        //         }

        //         setTimeout(poll, 15000)
        //     } catch (err) {
        //         console.error("poll error", err)
        //         setTimeout(poll, 15000)
        //     }
        // }

        // setTimeout(poll, 2000)

        if (typeof window.fbq === 'function') {
            window.fbq('track', 'InitiateCheckout', {
                value: total || 19.90,
                user_data: {
                    em: standardizedEmail,
                    // ph: fullPhone,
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

        setTimeout(() => { router.push(`/finalizar-compra?email=${standardizedEmail}&saleId=${saleId}&fbclid=${trackingData.fbclid}&nome=${childName}&utm_source=${trackingData.utms.utm_source}&utm_campaign=${trackingData.utms.utm_campaign}&utm_content=${trackingData.utms.utm_content}&utm_medium=${trackingData.utms.utm_medium}&utm_term=${trackingData.utms.utm_term}`) }, 3371)

        // if (typeof window.fbq === 'function') {
        //     window.fbq('track', 'AddPaymentInfo', {
        //         value: total || 19.90,
        //         user_data: {
        //             em: standardizedEmail,
        //             ph: fullPhone,
        //             client_ip_address: ip || "",
        //             client_user_agent: clientUserAgent || "",
        //             ct: city || "",
        //             st: region || "",
        //             // zp: zip,
        //             country: ip_countryCode || "br",
        //         },
        //         currency: 'BRL',
        //         content_name: 'Recado especial do Papai Noel para crianças',
        //         content_ids: ['video-personalizado-papai-noel-kids'],
        //         content_category: 'Recado personalizado do Papai Noel para crianças',
        //         content_type: 'product',
        //         num_items: 1,
        //     });
        // }
    }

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

    const handleCpfChange = (value: string) => {
        if (value) {
            const formattedCPF = formatCPF(value)
            setCpf(formattedCPF)
            if (value && formattedCPF.length === 14) {
                setLocalCpfError(validateCPF(formattedCPF) ? null : "CPF inválido")
            } else {
                setLocalCpfError(null)
            }
        } else {
            setCpf('')
        }
    }

    const formatPhone = (value: string) => {
        const numbers = value.replace(/\D/g, "")
        const phone = numbers.slice(0, 11)
        if (phone.length <= 2) return phone.length ? `(${phone}` : phone
        else if (phone.length <= 7) return `(${phone.slice(0, 2)}) ${phone.slice(2)}`
        else return `(${phone.slice(0, 2)}) ${phone.slice(2, 7)}-${phone.slice(7)}`
    }

    const handlePhoneChange = (value: string) => {
        if (value) {
            setPhone(formatPhone(value))
        } else {
            setPhone('')
        }
    }

    const handleAddToCart = async () => {
        setShowPersonalize(true)

        const clientUserAgent = navigator.userAgent;
        console.log('clientUserAgent: ' + clientUserAgent)

        const ipResponse = await fetch('/api/get-client-ip');

        const { ip, region, city, zip, ip_countryCode } = await ipResponse.json();

        if (typeof window.fbq === 'function') {
            window.fbq('track', 'AddToCart', {
                value: 19.90,
                user_data: {
                    // em: standardizedEmail || "",
                    // ph: fullPhone || "",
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
    }

    const toggleFaq = (index: number) => {
        setOpenFaq(openFaq === index ? null : index)
    }

    const scrollToPricing = () => {
        pricingRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    }

    const [copied, setCopied] = useState(false)
    const [pixCode, setPixCode] = useState("")

    const handleCopyPixCode = async () => {
        try {
            await navigator.clipboard.writeText(pixCode)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error("Erro ao copiar:", err)
        }
    }

    const isFormValid = childName.trim() !== "" && gender !== "" && behavior !== "" && email.trim() !== ""
    const isAdultDataValid = customer_name.trim() !== "" && email.trim() !== "" && phone.trim() !== "" && validateCPF(cpf)
    const isTemplateValid = selectedTemplate !== ""

    const areAllQuestionsAnswered =
        activity !== "" && compliment !== "" && observation !== "" && routine !== "" && advice !== ""

    const handleAdvance = async () => {
        if (activeTab === "dados" && isFormValid) {
            setSelectedTemplate('template_2')

            setActiveTab("perguntas")

            setTimeout(() => {
                personalizeTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }, 100)
        } else if (activeTab === "perguntas" && areAllQuestionsAnswered) {
            setActiveTab("pay_tab")

            setTimeout(() => {
                personalizeTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }, 100)
        } else if (activeTab === "dados_adulto" && isAdultDataValid) {
            setActiveTab("pay_tab")
            setTimeout(() => {
                personalizeTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }, 100)

            const standardizedEmail = email.replace(/\s/g, '').toLowerCase();
            const standardizedPhone = phone?.replace(/[^0-9]/g, '').replace(/^0+/, '');
            const countryCode = '55';
            const fullPhone = countryCode + standardizedPhone;

            console.log('standardizedEmail: ' + standardizedEmail)

            const clientUserAgent = navigator.userAgent;
            console.log('clientUserAgent: ' + clientUserAgent)

            const ipResponse = await fetch('/api/get-client-ip');

            const { ip, region, city, zip, ip_countryCode } = await ipResponse.json();

            if (typeof window.fbq === 'function') {
                window.fbq('track', 'AddToCart', {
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
        }
    }

    useEffect(() => {
        if (showPersonalize) {
            setTimeout(() => {
                personalizeTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }, 100)
        }
    }, [showPersonalize])

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current
        const scrollContent = scrollContentRef.current

        if (!scrollContainer || !scrollContent) return

        let scrollPosition = 0
        let animationFrameId: number
        const scrollSpeed = 0.2733345 // pixels per frame

        const scroll = () => {
            scrollPosition += scrollSpeed

            // Get the width of one set of testimonials (half of total content)
            const singleSetWidth = scrollContent.scrollWidth / 2

            // Reset position seamlessly when we've scrolled past the first set
            if (scrollPosition >= singleSetWidth) {
                scrollPosition = 0
            }

            scrollContainer.scrollLeft = scrollPosition
            animationFrameId = requestAnimationFrame(scroll)
        }

        animationFrameId = requestAnimationFrame(scroll)

        // Pause on hover
        const handleMouseEnter = () => {
            cancelAnimationFrame(animationFrameId)
        }

        const handleMouseLeave = () => {
            animationFrameId = requestAnimationFrame(scroll)
        }

        // scrollContainer.addEventListener("mouseenter", handleMouseEnter)
        // scrollContainer.addEventListener("mouseleave", handleMouseLeave)

        return () => {
            cancelAnimationFrame(animationFrameId)
            scrollContainer.removeEventListener("mouseenter", handleMouseEnter)
            scrollContainer.removeEventListener("mouseleave", handleMouseLeave)
        }
    }, [])

    const bumps = [
        {
            id: "fast-delivery",
            title: "Entrega Expressa (2h)",
            price: 9.9,
            description: "Receba o vídeo em até duas horas",
        },
        {
            id: "carta-presentes",
            title: "Carta de Presentes PDF",
            price: 4.9,
            description: "Carta personalizada para imprimir",
        },
        {
            id: "carta-comportamento",
            title: "Certificado de Comportamento PDF",
            price: 4.9,
            description: "Carta personalizada para imprimir",
        },
    ]

    const basePrice = 19.90

    const bumpsTotal = selectedBumps.reduce((sum, id) => {
        const bump = bumps.find(b => b.id === id)
        return sum + (bump?.price || 0)
    }, 0)

    const total = basePrice + bumpsTotal

    const testimonials = [
        {
            stars: 5,
            text: "Meus filhos de 4 e 3 anos ficaram absolutamente encantados! Valeu cada centavo! Ano que vem to aqui comprando denovo com certeza.",
            image: "/4.jpg",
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
            image: "/2.jpg",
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
            image: "/6.jpg",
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
            image: "/7.jpg",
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
            image: "/5.jpg",
            imageAlt: "Menina feliz com vídeo do papai noel",
            initials: "PM",
            name: "Pedro Ribeiro",
            location: "Recife, PE",
            bgColor: "bg-red-200",
            textColor: "text-red-800",
        },
    ]

    if (showPersonalize) {
        return (
            <div className="min-h-screen bg-gray-50" ref={personalizeTitleRef}>
                <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
                    <h1
                        className="text-2xl md:text-4xl font-bold text-center mb-6 md:mb-8 text-gray-900"
                    >
                        Personalize seu Vídeo do Papai Noel
                    </h1>

                    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                        <div className="flex bg-gray-100">
                            <button
                                onClick={() => setActiveTab("dados")}
                                className={`flex-1 py-3 px-2 md:px-4 text-sm md:text-base font-bold transition-colors ${activeTab === "dados" ? "bg-white text-gray-900 shadow" : "text-gray-500"
                                    }`}
                                disabled={(activeTab === "pix_tab")}
                            >
                                Criança
                            </button>
                            <button
                                onClick={() => isFormValid && setActiveTab("perguntas")}
                                disabled={!isFormValid || activeTab == "pix_tab"}
                                className={`flex-1 py-3 px-2 md:px-4 text-sm md:text-base font-medium transition-colors ${activeTab === "perguntas" ? "bg-white text-gray-900 shadow" : "text-gray-500"
                                    } ${!isFormValid || activeTab == "pix_tab" ? "cursor-not-allowed opacity-50" : ""}`}
                            >
                                Vídeo
                            </button>
                            {/* <button
                                onClick={() => areAllQuestionsAnswered && setActiveTab("dados_adulto")}
                                disabled={!areAllQuestionsAnswered || activeTab == "pix_tab"}
                                className={`flex-1 py-3 px-2 md:px-4 text-sm md:text-base font-medium transition-colors ${activeTab === "dados_adulto" ? "bg-white text-gray-900 shadow" : "text-gray-500"
                                    } ${!areAllQuestionsAnswered || activeTab == "pix_tab" ? "cursor-not-allowed opacity-50" : ""}`}
                            >
                                Contato
                            </button> */}
                            {/* <button
                                onClick={() => areAllQuestionsAnswered && setActiveTab("pay_tab")}
                                disabled={!areAllQuestionsAnswered || activeTab == "pix_tab"}
                                className={`flex-1 py-3 px-2 md:px-4 text-sm md:text-base font-medium transition-colors ${activeTab === "pay_tab" || activeTab === "pix_tab" ? "bg-white text-gray-900 shadow" : "text-gray-500"
                                    } ${!areAllQuestionsAnswered || activeTab == "pix_tab" ? "cursor-not-allowed opacity-50" : ""}`}
                            >
                                Pagamento
                            </button> */}
                        </div>

                        <div className="p-4 md:p-6">
                            {activeTab === "dados" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">1/2 Sobre a Criança</h2>

                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium mb-2">Adicione o nome da criança:</label>
                                                <Input
                                                    placeholder="Aperte aqui pra digitar o nome..."
                                                    value={childName}
                                                    maxLength={22}
                                                    onChange={(e) => setChildName(e.target.value)}
                                                    className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-m focus:border-green-500 focus:bg-white transition-all duration-300 `}
                                                />
                                                {/* <p className="text-xs md:text-sm text-gray-500 mt-1">Apenas uma criança por vídeo.</p> */}
                                            </div>


                                            <div>
                                                <label className="block text-sm font-medium mb-2">Endereço de E-mail:</label>
                                                <Input
                                                    type="email"
                                                    placeholder="Digite o email para receber o vídeo..."
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-m focus:border-green-500 focus:bg-white transition-all duration-300 `}

                                                />
                                                {/* <p className="text-xs md:text-sm text-gray-500 mt-1">Apenas um e-mail por vídeo comprado.</p> */}
                                            </div>


                                            <div className="mt-4">
                                                <label className="block text-sm font-medium mb-3 md:mb-4">A criança é:</label>
                                                <div className="grid grid-cols-2 gap-3 md:gap-4">
                                                    <button
                                                        onClick={() => setGender("menino")}
                                                        className={`p-4 md:p-6 border-2 rounded-lg flex flex-col items-center gap-2 transition-colors ${gender === "menino"
                                                            ? "border-blue-500 bg-blue-50"
                                                            : "border-gray-200 hover:border-gray-300"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center ${gender === "menino" ? "bg-blue-500" : "bg-gray-200"
                                                                }`}
                                                        >
                                                            <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-white" />
                                                        </div>
                                                        <span className="text-sm md:text-base font-medium">Menino</span>
                                                    </button>
                                                    <button
                                                        onClick={() => setGender("menina")}
                                                        className={`p-4 md:p-6 border-2 rounded-lg flex flex-col items-center gap-2 transition-colors ${gender === "menina" ? "border-pink-500 bg-pink-50" : "border-gray-200 hover:border-gray-300"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center ${gender === "menina" ? "bg-pink-500 text-white" : "bg-gray-200"
                                                                }`}
                                                        >
                                                            <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-white" />
                                                        </div>
                                                        <span className="text-sm md:text-base font-medium">Menina</span>
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="mt-5">
                                                <label className="block text-sm font-medium mb-3 md:mb-4">Idade da criança:</label>
                                                <div className="bg-white border-2 border-gray-200 rounded-lg p-4 md:p-6">
                                                    <div className="flex items-center justify-center mb-4">
                                                        <div className="text-4xl md:text-5xl font-bold text-green-600">{age}</div>
                                                        <div className="ml-2 text-lg md:text-xl text-gray-600">{age === 1 ? "ano" : "anos"}</div>
                                                    </div>
                                                    <div className="relative">
                                                        <input
                                                            type="range"
                                                            min="1"
                                                            max="13"
                                                            value={age}
                                                            onChange={(e) => setAge(Number(e.target.value))}
                                                            className="w-full h-2 bg-transparent appearance-none cursor-pointer slider-thumb"
                                                        />
                                                        <style jsx>{`
                              .slider-thumb {
                                background: transparent;
                              }
                              .slider-thumb::-webkit-slider-thumb {
                                appearance: none;
                                width: 20px;
                                height: 20px;
                                border-radius: 50%;
                                background: #4adc26ff;
                                cursor: pointer;
                                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                                margin-top: -6px;
                              }
                              .slider-thumb::-moz-range-thumb {
                                width: 20px;
                                height: 20px;
                                border-radius: 50%;
                                background: #4adc26ff;
                                cursor: pointer;
                                border: none;
                                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                              }
                              .slider-thumb::-webkit-slider-runnable-track {
                                background: linear-gradient(
                                  to right,
                                  #4adc26ff 0%,
                                  #4adc26ff ${((age - 1) / 12) * 100}%,
                                  #e5e7eb ${((age - 1) / 12) * 100}%,
                                  #e5e7eb 100%
                                );
                                height: 8px;
                                border-radius: 4px;
                              }
                              .slider-thumb::-moz-range-track {
                                background: #e5e7eb;
                                height: 8px;
                                border-radius: 4px;
                              }
                              .slider-thumb::-moz-range-progress {
                                background: #4adc26ff;
                                height: 8px;
                                border-radius: 4px;
                              }
                            `}</style>
                                                    </div>
                                                    <div className="flex justify-between text-xs md:text-sm text-gray-500 mt-2">
                                                        <span>1 ano</span>
                                                        <span>13 anos</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-5">
                                                <label className="block text-sm font-medium mb-3 md:mb-4">A criança se comportou bem esse ano?</label>
                                                <div className="grid grid-cols-3 gap-2 md:gap-4">
                                                    <button
                                                        onClick={() => setBehavior("sim")}
                                                        className={`p-3 md:p-6 border-2 rounded-lg flex flex-col items-center gap-1 md:gap-2 transition-colors ${behavior === "sim"
                                                            ? "border-green-500 bg-green-50"
                                                            : "border-gray-200 hover:border-gray-300"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-xl md:text-2xl ${behavior === "sim" ? "bg-green-500 text-white" : "bg-gray-200"
                                                                }`}
                                                        >
                                                            😊
                                                        </div>
                                                        <span className="text-xs md:text-base font-medium">Sim</span>
                                                    </button>
                                                    <button
                                                        onClick={() => setBehavior("mais-ou-menos")}
                                                        className={`p-3 md:p-6 border-2 rounded-lg flex flex-col items-center gap-1 md:gap-2 transition-colors ${behavior === "mais-ou-menos"
                                                            ? "border-yellow-500 bg-yellow-50"
                                                            : "border-gray-200 hover:border-gray-300"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-xl md:text-2xl ${behavior === "mais-ou-menos" ? "bg-yellow-500 text-white" : "bg-gray-200"
                                                                }`}
                                                        >
                                                            😐
                                                        </div>
                                                        <span className="text-xs md:text-base font-medium text-center leading-tight">
                                                            Mais ou menos
                                                        </span>
                                                    </button>
                                                    <button
                                                        onClick={() => setBehavior("sem-resposta")}
                                                        className={`p-3 md:p-6 border-2 rounded-lg flex flex-col items-center gap-1 md:gap-2 transition-colors ${behavior === "sem-resposta"
                                                            ? "border-blue-500 bg-blue-50"
                                                            : "border-gray-200 hover:border-gray-300"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-xl md:text-2xl ${behavior === "sem-resposta" ? "bg-blue-500 text-white" : "bg-gray-200"
                                                                }`}
                                                        >
                                                            🤔
                                                        </div>
                                                        <span className="text-xs md:text-base font-medium text-center leading-tight">
                                                            Sem resposta
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleAdvance}
                                        disabled={!isFormValid}
                                        className={`w-full h-16 text-white text-lg mt-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl disabled:cursor-not-allowed ${!isFormValid ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                                            }`}
                                    // className={`w-full py-4 md:py-6 text-base md:text-lg transition-colors ${isFormValid
                                    //     ? "bg-green-600 hover:bg-green-700 text-white"
                                    //     : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                    //     }`}
                                    >
                                        Continuar
                                    </Button>
                                </div>
                            )}

                            {activeTab === "dados_adulto" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">3/4 Dados do Comprador</h2>

                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium mb-2">Nome Completo</label>
                                                <Input
                                                    type="text"
                                                    placeholder="Digite seu nome completo..."
                                                    value={customer_name}
                                                    onChange={(e) => setCustomerName(e.target.value)}
                                                    className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-m focus:border-green-500 focus:bg-white transition-all duration-300 `}

                                                />
                                                {/* <p className="text-xs md:text-sm text-gray-500 mt-1">Apenas um e-mail por vídeo comprado.</p> */}
                                            </div>

                                            <div>
                                                <label htmlFor="cpf" className="block text-sm font-medium mb-2">
                                                    CPF
                                                </label>
                                                <Input
                                                    id="cpf"
                                                    type="text"
                                                    value={cpf || ""}
                                                    onChange={(e) => handleCpfChange(e.target.value)}
                                                    className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-m focus:border-green-500 focus:bg-white transition-all duration-300 `}
                                                    placeholder="000.000.000-00"
                                                    required
                                                    maxLength={14}
                                                />
                                                {localCpfError && <p className="text-sm text-red-500 mt-1">{localCpfError}</p>}
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium mb-2">Telefone (WhatsApp):</label>
                                                <Input
                                                    type="text"
                                                    placeholder="Digite seu WhatsApp aqui..."
                                                    value={phone}
                                                    onChange={(e) => handlePhoneChange(e.target.value)}
                                                    className={`h-16 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-m focus:border-green-500 focus:bg-white transition-all duration-300 `}
                                                />
                                                {/* <p className="text-xs md:text-sm text-gray-500 mt-1">Apenas um e-mail por vídeo comprado.</p> */}
                                            </div>
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleAdvance}
                                        disabled={!isAdultDataValid}
                                        className={`w-full h-16 text-white text-lg mt-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl disabled:cursor-not-allowed ${!isAdultDataValid ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                                            }`}
                                    >
                                        Ir para pagamento
                                    </Button>
                                </div>
                            )}

                            {activeTab === "pay_tab" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">3/3 Finalizar Pagamento</h2>

                                        <div className="space-y-3 mb-6">
                                            <h3 className="font-bold text-gray-700 text-sm tracking-wide mb-3">Você também pode querer levar:</h3>
                                            {bumps.map((bump) => (
                                                <div
                                                    key={bump.id}
                                                    onClick={() => onToggleBump(bump.id)} // use a função definida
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
                                    </div>

                                    <div className="border-t border-gray-300 pt-2 mt-2 flex justify-between font-bold text-lg text-green-600">
                                        <span>Total</span>
                                        <span>R$ {total.toFixed(2).replace('.', ',')}</span>
                                    </div>


                                    <Button
                                        onClick={handleSubmit}
                                        disabled={isSubmitting}
                                        className={`w-full h-16 text-white text-lg mt-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl disabled:cursor-not-allowed ${!areAllQuestionsAnswered || isSubmitting ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                                            }`}
                                    >
                                        {isSubmitting ? (
                                            <div className="flex items-center justify-center gap-2">
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                <span>Processando...</span>
                                            </div>
                                        ) : (
                                            "Finalizar Carrinho"
                                        )}
                                    </Button>
                                </div>
                            )}

                            {activeTab === "pix_tab" && (
                                <div className="p-6 md:p-8 space-y-6">
                                    <div className="bg-blue-50 rounded-2xl p-4 mb-6">
                                        <h3 className="font-bold text-gray-900 mb-2">Resumo do Pedido</h3>
                                        <span>Vídeo especial para {childName}</span>
                                        <br></br>
                                        <span>Encomendado por {customer_name}</span>
                                        <br></br>
                                        <span>R$ {total.toFixed(2).replace('.', ',')}</span>
                                        <h3 className="font-bold text-gray-900 mb-2 mt-3">Dados do Beneficiário</h3>
                                        <span className="text-gray-600">NATAL EM FAMILIA DIGITAL LTDA</span>
                                        <br></br>
                                        <span className="text-gray-600">63.785.757/0001-58</span>
                                    </div>

                                    <div className="mb-4">
                                        <label className="text-gray-700 font-semibold text-sm uppercase tracking-wide mb-3 block">
                                            Código PIX Copia e Cola
                                        </label>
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
                                            ⏱️ Após o pagamento confirmado, você será redirecionado automaticamente.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeTab === "perguntas" && (
                                <div className="space-y-4 md:space-y-6">
                                    <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">2/2 Personalize a História</h2>

                                    <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha uma atividade que a criança gosta de fazer:
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <Select value={activity} onValueChange={setActivity}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Selecione uma opção" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {activityOptions.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <Button
                                            variant="link"
                                            className="text-xs md:text-sm text-gray-500 h-8 md:h-9 px-2 md:px-4 py-2"
                                            onClick={() => setActivity("skip")}
                                        >
                                            Pular esta opção
                                        </Button>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha um elogio que o Papai Noel fará à criança:
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <Select value={compliment} onValueChange={setCompliment}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Selecione uma opção" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {complimentOptions.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <Button
                                            variant="link"
                                            className="text-xs md:text-sm text-gray-500 h-8 md:h-9 px-2 md:px-4 py-2"
                                            onClick={() => setCompliment("skip")}
                                        >
                                            Pular esta opção
                                        </Button>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha algo que faz parte do cotidiano da criança:
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <Select value={routine} onValueChange={setRoutine}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Selecione uma opção" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {routineOptions.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <Button
                                            variant="link"
                                            className="text-xs md:text-sm text-gray-500 h-8 md:h-9 px-2 md:px-4 py-2"
                                            onClick={() => setRoutine("skip")}
                                        >
                                            Pular esta opção
                                        </Button>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha uma observação especial do Papai Noel:
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <Select value={observation} onValueChange={setObservation}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Selecione uma opção" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {observationOptions.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <Button
                                            variant="link"
                                            className="text-xs md:text-sm text-gray-500 h-8 md:h-9 px-2 md:px-4 py-2"
                                            onClick={() => setObservation("skip")}
                                        >
                                            Pular esta opção
                                        </Button>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha um conselho que o Papai Noel dirá à criança:
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <Select value={advice} onValueChange={setAdvice}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Selecione uma opção" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {adviceOptions.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <Button
                                            variant="link"
                                            className="text-xs md:text-sm text-gray-500 h-8 md:h-9 px-2 md:px-4 py-2"
                                            onClick={() => setAdvice("skip")}
                                        >
                                            Pular esta opção
                                        </Button>
                                    </div>

                                    {/* <div className="space-y-2">
                                        <label className="text-xs md:text-sm font-medium leading-none">
                                            Escolha um conselho que o Papai Noel dirá à criança:
                                        </label>

                                        <Input
                                            type="text"
                                            placeholder="Ex: Lembre-se de seguir os passos de Jesus"
                                            value={advice}
                                            maxLength={60}
                                            onChange={(e) => setAdvice(e.target.value)}
                                            className={`h-14 mt-2 bg-gray-50 border-2 rounded-2xl placeholder:text-gray-400 text-sm focus:border-green-500 focus:bg-white transition-all duration-300 `}
                                        />
                                    </div> */}

                                    {/* {!areAllQuestionsAnswered && ( */}
                                    <p className="mt-5 text-xs md:text-sm text-red-500">
                                        Por favor, responda ou pule todas as perguntas para prosseguir.
                                    </p>
                                    {/* )} */}

                                    <div className="mt-6 md:mt-8">
                                        {/* <Button
                                            onClick={handleAdvance}
                                            disabled={!areAllQuestionsAnswered}
                                            className={`w-full h-16 text-white text-lg mt-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl disabled:cursor-not-allowed ${!areAllQuestionsAnswered ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                                                }`}
                                        // className={`w-full py-4 md:py-6 text-base md:text-lg transition-colors ${areAllQuestionsAnswered
                                        //     ? "bg-green-600 hover:bg-green-700 text-white"
                                        //     : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                        //     }`}
                                        >
                                            Continuar
                                        </Button> */}
                                        <Button
                                            onClick={handleSubmit}
                                            disabled={isSubmitting}
                                            className={`w-full h-16 text-white text-lg mt-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl disabled:cursor-not-allowed ${!areAllQuestionsAnswered || isSubmitting ? "opacity-50 cursor-not-allowed" : "hover:from-green-600 hover:to-emerald-600"
                                                }`}
                                        >
                                            {isSubmitting ? (
                                                <div className="flex items-center justify-center gap-2">
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                    <span>Processando...</span>
                                                </div>
                                            ) : (
                                                "Finalizar Carrinho"
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Hero Section
    return (
        <div className="min-h-screen bg-[#0d4a00]">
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

            {/* BARRA FIXA VERMELHA NO TOPO */}
            <div className="fixed top-0 left-0 right-0 z-50 bg-red-700 text-white text-center py-3 shadow-lg">
                <p className="text-sm md:text-base">
                    🚨 <b>AVISO:</b> Os preços aumentarão em{" "}
                    {new Date(Date.now() + 24 * 60 * 60 * 1000)
                        .toLocaleDateString("pt-BR")
                        .split("/")
                        .join("/")} {" "}
                    por conta da alta demanda de pedidos que estamos recebendo. A agenda pode fechar a qualquer momento.
                </p>
            </div>

            {/* Espaço para não sobrepor o conteúdo */}
            <div className="h-18"></div>

            {/* Hero Section */}
            <div className="container mx-auto px-4 py-8 md:py-12 lg:py-20">
                <div className="text-center mb-8 md:mb-12">
                    {/* <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-3 md:mb-4 text-balance px-2">
                        O <span className="text-yellow-400">Papai Noel</span> vai enviar um recado direto pro seu pequeno, <span className="text-yellow-400">falando tudo que você quiser!</span>
                    </h1> */}
                    <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-3 md:mb-4 text-balance px-2">
                        O <span className="text-yellow-400">Papai Noel</span> vai enviar um recado direto pro seu pequeno!
                    </h1>
                    {/* <p className="text-white text-base md:text-lg lg:text-xl flex items-center justify-center gap-2">
                        <Zap className="w-4 h-4 md:w-5 md:h-5 text-yellow-300 fill-yellow-300" />
                        O Papai Noel vai falar tudo que você quiser!
                        <Zap className="w-4 h-4 md:w-5 md:h-5 text-yellow-300 fill-yellow-300" />
                    </p> */}
                </div>

                {/* Video Player */}
                <div className="max-w-3xl mx-auto mb-6 md:mb-8" id="planos-section">
                    <VideoPlayer mode="1" src="https://bucket.natalemfamilia.com/VSL%20ABEN%C3%87OAD%C3%8DSSIMA%20PELO%20ESP%C3%8DRITO%20SANTO%20DE%20CRISTO%20D'US.mp4" />
                </div>

                <div className="text-center">
                    <Button
                        onClick={scrollToPricing}
                        className="bg-green-600 hover:bg-emerald-700 text-white px-8 md:px-10 py-5 md:py-7 text-base md:text-lg rounded-full shadow-lg subtle-bounce"
                    >
                        Quero Surpreender Meu Pequeno!
                    </Button>
                </div>
            </div>

            {/* Testimonials Section */}
            <div className="bg-gray-50 py-12 md:py-16 overflow-hidden">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-3 md:mb-4 text-gray-900">
                        O que dizem as famílias
                    </h2>
                    <p className="text-center text-gray-600 mb-8 md:mb-12 text-base md:text-lg px-4">
                        Veja o que outros responsáveis estão comentando sobre a experiência
                    </p>

                    <div className="relative max-w-7xl mx-auto">
                        {/* Left gradient fade */}
                        <div className="absolute left-0 top-0 bottom-0 w-24 md:w-32 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none" />

                        {/* Right gradient fade */}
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
                            <style jsx global>{`
                @keyframes subtle-bounce {
                  0%, 100% {
                    transform: translateY(0);
                  }
                  50% {
                    transform: translateY(-8px);
                  }
                }
                .subtle-bounce {
                  animation: subtle-bounce 2s ease-in-out infinite;
                }
              `}</style>
                            <div ref={scrollContentRef} className="flex gap-6">
                                {/* First set of testimonials */}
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
                                {/* Second set of testimonials (duplicate for seamless loop) */}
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

            {/* Pricing Section */}
            <div ref={pricingRef} className="bg-white py-12 md:py-16">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-3 md:mb-4 text-gray-900">
                        Agora é com você!
                    </h2>
                    <p className="text-center text-gray-600 mb-8 md:mb-12 text-base md:text-lg px-4">
                        Drible os preços inflados dos presentes de natal com um que ficará marcado pra sempre na vida do seu filho
                    </p>

                    <div className="max-w-md mx-auto">
                        <div className="relative border-4 border-green-200 rounded-3xl p-6 md:p-8 bg-green-50">
                            <div className="absolute -top-3 -right-3 md:-top-4 md:-right-4 bg-yellow-400 text-red-900 font-bold px-3 py-1 md:px-4 md:py-2 rounded-full text-xs md:text-sm">
                                ECONOMIZE R$ 40,10 (APENAS HOJE!)
                            </div>

                            <h3 className="text-xl md:text-2xl font-bold text-center mb-4">Mensagem do Papai Noel</h3>

                            <div className="text-center mb-6">
                                <div style={{ opacity: "33.73%" }} className="text-red-600 line-through text-base md:text-lg">R$ 60,00</div>
                                <div className="text-4xl md:text-5xl font-bold text-green-600">R$ 19,90</div>
                                {/* <div className="text-sm md:text-base text-gray-600 mt-1">ou 3x de R$ 9,97</div> */}
                            </div>

                            <div className="space-y-2 md:space-y-3 mb-6 md:mb-8">
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">História personalizada de 1-2 minutos</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Entrega em até 24 horas</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Menção do nome do seu filho</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Mensagens customizadas por você</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Qualidade Full HD</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Compartilhe quantas vezes quiser</span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm md:text-base text-gray-700">Brindes especiais</span>
                                </div>
                            </div>

                            <Button
                                onClick={handleAddToCart}
                                className="w-full bg-green-600 hover:bg-green-700 text-white py-4 md:py-6 text-base md:text-lg rounded-full subtle-bounce"
                            >
                                Quero Meu Vídeo do Papai Noel
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* FAQ Section */}
            <div className="bg-gray-50 py-12 md:py-16">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-3 md:mb-4 text-gray-900">
                        Perguntas Frequentes
                    </h2>
                    <p className="text-center text-gray-600 mb-8 md:mb-12 text-base md:text-lg px-4">
                        Tire suas dúvidas sobre o vídeo personalizado do Papai Noel
                    </p>

                    <div className="max-w-3xl mx-auto space-y-4">
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(2)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">
                                    Posso acompanhar o status do pedido?
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 2 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 2 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    O vídeo é produzido e enviado pra você em até 24 horas após a confirmação da compra, e sim, você pode acompanhar o status do seu pedido apertando em "Acompanhar Meu Pedido" no final dessa página e preenchendo o E-mail ou CPF usado na compra.
                                </div>
                            )}
                        </div>

                        {/* <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(0)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">
                                    É seguro? Meus dados são protegidos?
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 0 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 0 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    Com certeza. Seguimos a LGPD rigorosamente. Os dados são usados EXCLUSIVAMENTE para preparar o envio do vídeo e são processados por sistemas criptografados de ponta a ponta.
                                </div>
                            )}
                        </div> */}

                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(1)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">
                                    Por que essa mensagem é tão especial?
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 1 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 1 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    O Papai Noel irá falar exatamente aquilo que você preencher na hora da compra pro seu pequeno,
                                    criando uma atmosfera super-realista pro natal da sua família, fazendo o Papai Noel falar diretamente com seu filho, incrível né?
                                </div>
                            )}
                        </div>

                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(6)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">E se eu tiver algum problema?</span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 5 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 6 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    Estaremos prontos pra resolver tudo pra você, e caso necessário devolver 100% do seu dinheiro sem problemas também.
                                </div>
                            )}
                        </div>

                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(3)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">
                                    Qual é a duração do vídeo?
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 3 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 3 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    O vídeo tem entre 1 e 2 minutos de duração, tempo ideal para manter a atenção das crianças e
                                    transmitir toda a onda do Natal enquanto o Papai Noel diverte a família e principalmente, seu pequeno presenteado.
                                </div>
                            )}
                        </div>

                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(4)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">
                                    O vídeo tem boa qualidade?
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 4 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 4 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    Sim! Todos os vídeos são produzidos em qualidade Full HD (1080p) com áudio claro e nítido. Você pode
                                    assistir em qualquer dispositivo sem problemas.
                                </div>
                            )}
                        </div>

                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                                onClick={() => toggleFaq(5)}
                                className="w-full flex items-center justify-between p-4 md:p-6 text-left bg-white hover:bg-gray-50 transition-colors"
                            >
                                <span className="text-sm md:text-base font-semibold text-gray-900 pr-4">Posso baixar o vídeo?</span>
                                <ChevronDown
                                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${openFaq === 5 ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {openFaq === 5 && (
                                <div className="bg-white px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-gray-600">
                                    Claro! Você receberá o vídeo diretamente no seu E-mail e WhatsApp, poderá salvá-lo no seu celular, computador ou
                                    compartilhar com a família inteira pelo próprio WhatsApp mesmo.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="bg-[#0d4a00] text-white py-8 md:py-10">
                <div className="container mx-auto px-4 text-center">
                    {/* Links de Acompanhar Pedido */}
                    <a href="/meu-pedido" className="text-white hover:text-green-200 text-sm md:text-base">
                        Acompanhar Meu Pedido
                    </a>

                    {/* Copyright */}
                    <p className="text-sm md:text-base text-green-200 mt-4">
                        © 2025 Natal Em Família - Todos os direitos reservados
                    </p>

                    {/* Ícones de Redes Sociais */}
                    <div className="flex justify-center gap-6 mt-6">
                        <a
                            href="https://instagram.com/natalemfamiliavideo"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:scale-110 transition-transform"
                        >
                            <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-.059-1.281-.073-1.689-.073-4.948zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.162c0-3.403-2.759-6.163-6.162-6.163zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                            </svg>
                        </a>

                        <a
                            href="https://www.tiktok.com/@natalemfamiliacom"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:scale-110 transition-transform"
                        >
                            <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                                <path d="M19.69 5.23a6.65 6.65 0 01-1.86-2.56 6.6 6.6 0 01-.99-2.09 6.58 6.58 0 01-.19-1.58h-4.55v12.08a4.07 4.07 0 11-4.07-4.07c.36 0 .7.05 1.03.15v-4.54a8.61 8.61 0 00-1.03-.06 8.62 8.62 0 100 17.24 8.62 8.62 0 008.62-8.62v-4.42a11.1 11.1 0 006.41 2.05v-4.54a6.65 6.65 0 01-3.37-.94z" />
                            </svg>
                        </a>

                        <a
                            href="https://facebook.com/61583627153915"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:scale-110 transition-transform"
                        >
                            <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385h-3.047v-3.469h3.047v-2.643c0-3.021 1.846-4.667 4.54-4.667 1.292 0 2.4.097 2.722.14v3.157h-1.863c-1.465 0-1.75.697-1.75 1.72v2.253h3.5l-.457 3.469h-3.043v8.385c5.737-.9 10.125-5.864 10.125-11.854z" />
                            </svg>
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    )
}

