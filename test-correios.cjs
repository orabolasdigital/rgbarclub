const { calcularPrecoPrazo } = require('correios-brasil');

async function test() {
      const args = {
        sCepOrigem: '04018000',
        sCepDestino: '05423040',
        nVlPeso: '0.3', // 300 gramas
        nCdFormato: '1', // 1 = Caixa
        nVlComprimento: '20',
        nVlAltura: '15', 
        nVlLargura: '15',
        nVlDiametro: '0',
        nCdServico: ['04510', '04014', '04790']
      };

      try {
        const result = await calcularPrecoPrazo(args);
        console.log(JSON.stringify(result, null, 2));
      } catch (e) {
        console.error(e);
      }
}

test();
