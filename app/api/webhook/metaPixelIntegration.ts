import { FacebookAdsApi, ServerEvent, UserData, CustomData, Content, EventRequest } from 'facebook-nodejs-business-sdk';
import * as crypto from 'crypto'; // <--- Adicionado para hashing

interface UtmTracking {
    src?: string | null;
    fbclid?: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
    utmContent?: string | null;
    utmTerm?: string | null;
}

export async function dispatchMetaAdsPurchaseEventReal(sale: any, utmTracking: UtmTracking | null) {
    try {
        const pixelId = process.env.META_PIXEL_ID;
        const accessToken = process.env.META_CONVERSIONS;

        if (accessToken && pixelId) {
            FacebookAdsApi.init(accessToken);

            const current_timestamp = Math.floor(new Date().getTime() / 1000);

            const normalizedEmail = sale.buyerEmail
                ? crypto.createHash('sha256').update(sale.buyerEmail.trim().toLowerCase()).digest('hex')
                : null;

            // Para telefone, remover caracteres não numéricos antes do hash
            const normalizedPhone = sale.buyerPhone
                ? crypto.createHash('sha256').update(sale.buyerPhone.replace(/[^0-9]/g, '')).digest('hex')
                : null;

            const userData = new UserData()
                // Usar os valores hasheados
                .setEmails(normalizedEmail ? [normalizedEmail] : [""])
                .setPhones(normalizedPhone ? [normalizedPhone] : [""])
                .setClientIpAddress(sale.clientIp || "")
                .setClientUserAgent(sale.clientUserAgent || "")
                .setCity(sale.clientCity || "")
                .setState(sale.clientState || "")
                .setCountry(sale.clientCountry || "br");

            const customDataObj: any = {
                currency: 'BRL',
                value: sale.value / 100 || 19.90,
            };

            const content = new Content()
                .setId('video-personalizado-papai-noel-kids')
                .setQuantity(1)
                .setItemPrice(sale.value / 100 || 19.90)
                .setTitle('Vídeo personalizado do Papai Noel para crianças')
                .setCategory('presente-infantil');

            const customData = new CustomData(customDataObj).setContents([content]);

            const eventSourceUrl = new URL(
                process.env.WEBSITE_PUBLIC_URL
                    ? `${process.env.WEBSITE_PUBLIC_URL}/obrigado`
                    : 'https://natalemfamilia.com/obrigado'
            );

            // adiciona os parâmetros UTM (somente se existirem)
            if (utmTracking) {
                if (utmTracking.utmSource) eventSourceUrl.searchParams.set('utm_source', utmTracking.utmSource);
                if (utmTracking.utmMedium) eventSourceUrl.searchParams.set('utm_medium', utmTracking.utmMedium);
                if (utmTracking.utmCampaign) eventSourceUrl.searchParams.set('utm_campaign', utmTracking.utmCampaign);
                if (utmTracking.utmContent) eventSourceUrl.searchParams.set('utm_content', utmTracking.utmContent);
                if (utmTracking.utmTerm) eventSourceUrl.searchParams.set('utm_term', utmTracking.utmTerm);
                if (utmTracking.fbclid) eventSourceUrl.searchParams.set('fbclid', utmTracking.fbclid);
            }

            const serverEvent = new ServerEvent()
                .setEventName('Purchase')
                .setEventTime(current_timestamp)
                .setUserData(userData)
                .setCustomData(customData)
                .setEventSourceUrl(eventSourceUrl.toString())
                .setActionSource('website');

            const events = [serverEvent];

            const eventRequest = new EventRequest(accessToken, pixelId)
                .setEvents(events);

            await eventRequest.execute();

            // const api = new FacebookAdsApi(accessToken);
            // await api.call('POST', `${pixelId}/events`, { data: events.map(e => e.normalize()) });

            console.log(`[EVENT META ADS PURCHASE] Evento de purchase enviado com sucesso para saleId: ${sale.saleId}`);
        }
    } catch (error: any) {
        console.error(`[EVENT META ADS PURCHASE] Erro ao enviar evento de purchase para saleId: ${sale.saleId}`, error.response?.data || error.message);
        console.error(`[EVENT META ADS PURCHASE] Erro ao enviar evento de purchase para saleId: ${sale.saleId}`, JSON.stringify(error));
    }
}