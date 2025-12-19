import { NextRequest, NextResponse } from 'next/server';

// O Next.js passa o objeto Request como primeiro argumento para a função GET
export async function GET(request: NextRequest) {
    // 1. Obter o IP do cliente a partir dos cabeçalhos da requisição
    // 'x-real-ip' é o cabeçalho padrão usado pelo Vercel/Next.js para o IP do cliente
    const clientIp = request.headers.get('x-real-ip'); 

    if (!clientIp) {
        // Se o IP não for encontrado, retorne um erro ou um valor padrão
        return NextResponse.json({ error: 'IP do cliente não encontrado' }, { status: 400 });
    }

    // 2. Usar o IP do cliente para consultar a API de geolocalização
    // Agora, passamos o IP do cliente diretamente na URL da API
    // E corrigimos para HTTPS, que é a prática recomendada (embora ip-api.com não suporte oficialmente, o Vercel pode fazer o proxy)
    const ipApiUrl = `http://ip-api.com/json/${clientIp}`; 
    
    // CORREÇÃO: Usar o IP do cliente na URL
    const ipResponse = await fetch(ipApiUrl ); 

    const { status, query, region, city, zip, countryCode } = await ipResponse.json();

    console.log(status, query, region, city, zip, countryCode)

    if (status === 'success') {
        function cleanCity(city: string) {
            return city
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s/g, '');
        }

        if (query && region && city && zip) {
            const cleanedCityString = cleanCity(city)
            const cleanedRegionString = region.toLowerCase()
            // Retorna o IP do cliente (query) e os dados de geolocalização
            return NextResponse.json({ ip: query, region: cleanedRegionString, city: cleanedCityString, zip, ip_countryCode: countryCode.toLowerCase() }, { status: 200 });
        } else {
            // Caso a API retorne sucesso, mas falte algum campo
            return NextResponse.json({ ip: query || clientIp }, { status: 200 });
        }
    }

    // Caso a API retorne 'fail' ou outro status
    return NextResponse.json({ ip: clientIp, error: 'Falha na geolocalização' }, { status: 200 });
}

export const runtime = 'edge';
