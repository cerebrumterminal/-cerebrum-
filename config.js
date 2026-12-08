/* =============================================================================
 * CEREBRUM — configuração de pagamento
 * ÚNICO lugar para informar a carteira. Edite só este arquivo antes de publicar.
 *
 * 1. Cole o endereço da sua carteira USDT em WALLET_ADDRESS.
 * 2. Ajuste NETWORK para a rede correta dessa carteira.
 * 3. Não invente um endereço de exemplo. Não deixe o placeholder no ar.
 * ============================================================================= */

window.CEREBRUM_CONFIG = {
  // Cole aqui o endereço da sua carteira USDT (substitua o placeholder).
  WALLET_ADDRESS: "BTtvjbPsyGnjjLnEBt16RGEyzJPekSCD8Mb4EXivd6bN",

  // Rede da carteira. Opções comuns:
  //   "TRC-20"  → Tron (taxas baixas, a mais usada para USDT)
  //   "ERC-20"  → Ethereum
  //   "BEP-20"  → BNB Smart Chain
  NETWORK: "Solana (SPL)",

  ASSET: "USDT",
};
