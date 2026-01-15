// 💳 Integração CenturionPay - Backend Seguro
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const { chips, price, paymentMethod, customerData } = JSON.parse(event.body);
    const apiKey = process.env.CENTURIONPAY_API_KEY;
    
    if (!apiKey) {
      throw new Error('CenturionPay API Key não configurada');
    }

    const paymentData = {
      amount: Math.round(price * 100),
      currency: 'BRL',
      description: `Pacote de ${chips} Fichas - Raspadinha`,
      email: customerData.email || 'cliente@exemplo.com',
      customer: {
        name: customerData.titular,
        email: customerData.email || 'cliente@exemplo.com',
        tax_id: customerData.documentoTitular.replace(/\D/g, ''),
      },
      billing: {
        address_line1: customerData.logradouro,
        address_line2: customerData.complemento || '',
        address_city: customerData.cidade,
        address_state: customerData.uf,
        address_zip: customerData.cep.replace(/\D/g, ''),
        address_country: 'BR'
      },
      payment_method: paymentMethod === 'pix' ? 'pix' : 'card'
    };

    const response = await fetch('https://api.centurionpay.com.br/functions/v1/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify(paymentData)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || 'Erro ao processar pagamento');
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        paymentId: result.id,
        status: result.status,
        pixQrCode: result.pix_qr_code || null,
        pixCode: result.pix_code || null
      })
    };

  } catch (error) {
    console.error('Erro CenturionPay:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ 
        error: error.message || 'Erro ao processar pagamento'
      })
    };
  }
};
