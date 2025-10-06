const mercadopago = require('mercadopago');

// O Access Token (chave secreta) DEVE ser lido das Variáveis de Ambiente
const ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;

// 1. Configurar o SDK do Mercado Pago
mercadopago.configure({
    access_token: ACCESS_TOKEN,
});

// 2. A função principal (API Route)
module.exports = async (req, res) => {

    // --- 2.1. SEGURANÇA E VALIDAÇÃO DE MÉTODO ---
    if (req.method !== 'POST') {
        // Retorna 405 (Method Not Allowed)
        return res.setHeader('Allow', 'POST').status(405).end('Method Not Allowed');
    }

    if (!ACCESS_TOKEN) {
        console.error('MERCADO_PAGO_ACCESS_TOKEN não configurado!');
        return res.status(500).json({ 
            error: 'Erro de configuração no servidor.',
            details: 'Chave de API do Mercado Pago ausente.'
        });
    }

    // --- 2.2. RECEBE E VALIDA DADOS ---
    const { amount, customerEmail, reservedNumbers } = req.body;

    // Garante que todos os dados essenciais estão presentes
    if (!amount || !customerEmail || !reservedNumbers || reservedNumbers.length === 0) {
        return res.status(400).json({ error: 'Dados da compra incompletos ou inválidos.' });
    }

    // --- 2.3. DADOS DE PAGAMENTO ---
    const paymentData = {
        transaction_amount: Number(amount), // Converte para número
        description: `Compra de ${reservedNumbers.length} títulos da rifa`,
        payment_method_id: 'pix',
        payer: {
            email: customerEmail,
        },
        // Referência única para conciliação no Mercado Pago
        external_reference: `RIFA-${Date.now()}-${reservedNumbers.join(',')}`, 
    };

    try {
        // --- 2.4. CRIA O PAGAMENTO ---
        const response = await mercadopago.payment.create(paymentData);
        const payment = response.body;

        // --- 2.5. RETORNA PARA O FRONT-END ---
        return res.status(200).json({
            success: true,
            orderId: payment.id,
            pixCode: payment.point_of_interaction.transaction_data.qr_code, 
            qrCodeBase64: payment.point_of_interaction.transaction_data.qr_code_base64,
        });

    } catch (error) {
        console.error('Erro na API do Mercado Pago:', error.message, error.response.data);
        return res.status(500).json({
            error: 'Erro interno ao processar pagamento.',
            details: error.message, 
        });
    }
};

