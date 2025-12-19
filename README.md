# 🚀 Integração Vercel para API de Vídeos

Este projeto contém os endpoints serverless para **hospedar na Vercel**, que atuam como um *gateway* para a API de geração de vídeos hospedada na Railway.

## 🎯 Arquitetura

O fluxo de dados é o seguinte:

1.  **Frontend (Seu site)**: Um formulário coleta os dados do pedido (nome da criança, email, mensagens).
2.  **Confirmação de Compra (Ex: Stripe, Hotmart)**: Após o pagamento ser aprovado, a plataforma de pagamento chama um webhook.
3.  **Endpoint na Vercel (`/api/purchase-confirmed`)**: Este webhook aponta para a API na Vercel.
4.  **API na Vercel**: Recebe a confirmação, valida os dados e **repassa o pedido** para a API na Railway.
5.  **API na Railway**: Recebe o pedido, responde com `202 Accepted` e inicia o processamento pesado (FFmpeg) em background.

![Arquitetura Vercel-Railway](https://i.imgur.com/diagram.png)  *Diagrama de arquitetura a ser gerado*

## ✨ Endpoints

### `POST /api/purchase-confirmed`

Endpoint principal para receber confirmações de compra e iniciar o processo de geração de vídeo.

- **Valida** os dados recebidos.
- **Chama** a API na Railway para processar o vídeo.
- Implementa **retry com exponential backoff** para maior resiliência.
- Responde ao cliente (ou plataforma de pagamento) de forma rápida.

**Corpo da Requisição (exemplo):**
```json
{
  "orderId": "12345-ABCDE",
  "paymentStatus": "approved",
  "childName": "Sofia",
  "customer.email": "sofia.mae@email.com",
  "santaMessages": {
    "daily": "Eu sei que você é uma criança muito estudiosa",
    "activities": "Ouvi dizer que adora ler livros"
  }
}
```

### `POST /api/webhook`

Um endpoint mais genérico que pode ser usado para outros tipos de eventos.

### `GET /api/...`

Todos os endpoints `GET` servem como *health checks* para verificar se o serviço está online e configurado corretamente.

## ⚙️ Configuração e Deploy na Vercel

1.  **Crie uma conta na Vercel** e faça login.
2.  **Crie um novo projeto** a partir de um repositório GitHub.
3.  **Envie este projeto** para o seu repositório GitHub.
4.  **Conecte o repositório** ao projeto na Vercel.

5.  **Configure as Variáveis de Ambiente**:
    - Na Vercel, vá para as configurações do projeto e adicione as seguintes variáveis:
      - `RAILWAY_API_URL`: A URL pública da sua API na Railway (ex: `https://seu-app.up.railway.app`).
      - `API_SECRET_KEY`: A mesma chave secreta que você configurou na Railway para autenticação.

6.  **Deploy**:
    - A Vercel detectará que é um projeto Next.js (ou similar) e fará o deploy automaticamente.
    - A URL do seu endpoint será algo como: `https://seu-site.vercel.app/api/purchase-confirmed`.

## 🔗 Como Funciona a Integração?

O arquivo `api/purchase-confirmed/route.ts` é o coração desta integração. Ele usa a função `fetch` do Node.js para fazer uma requisição `POST` para a sua API na Railway.

**Principais Lógicas:**

- **Repasse de Dados**: O corpo da requisição recebido pela Vercel é enviado diretamente para a Railway.
- **Autenticação**: Um header `X-API-Key` é adicionado à requisição para a Railway, garantindo que apenas a sua aplicação Vercel possa acionar a geração de vídeos.
- **Resposta Rápida**: A Vercel não espera o vídeo ser processado. Ela apenas confirma que o pedido foi *enviado* para a Railway, e então responde ao cliente.
- **Resiliência**: O endpoint `purchase-confirmed` inclui uma lógica de **retry** para tentar reenviar a requisição caso a API da Railway esteja temporariamente indisponível.

Este design desacoplado é ideal para tarefas de longa duração, garantindo que seu frontend e sistema de pagamentos permaneçam rápidos e responsivos, enquanto o trabalho pesado é feito em um ambiente adequado (Railway).
