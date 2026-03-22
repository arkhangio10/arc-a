import type { Env } from "../../config/env.js";

export type NetworkMetadata = {
  chainId: number | null;
  chainName: string;
  txExplorerBaseUrl: string | null;
  addressExplorerBaseUrl: string | null;
};

function defaultMetadata(chainId: number | undefined): NetworkMetadata {
  switch (chainId) {
    case 43113:
      return {
        chainId: 43113,
        chainName: "Avalanche Fuji",
        txExplorerBaseUrl: "https://testnet.snowtrace.io/tx/",
        addressExplorerBaseUrl: "https://testnet.snowtrace.io/address/",
      };
    case 43114:
      return {
        chainId: 43114,
        chainName: "Avalanche C-Chain",
        txExplorerBaseUrl: "https://snowtrace.io/tx/",
        addressExplorerBaseUrl: "https://snowtrace.io/address/",
      };
    default:
      return {
        chainId: chainId ?? null,
        chainName: chainId == null ? "Mock / Local" : `EVM Chain ${chainId}`,
        txExplorerBaseUrl: null,
        addressExplorerBaseUrl: null,
      };
  }
}

export function resolveNetworkMetadata(env: Pick<Env, "CHAIN_ID" | "CHAIN_NAME" | "EXPLORER_TX_BASE_URL" | "EXPLORER_ADDRESS_BASE_URL">): NetworkMetadata {
  const defaults = defaultMetadata(env.CHAIN_ID);
  return {
    chainId: env.CHAIN_ID ?? defaults.chainId,
    chainName: env.CHAIN_NAME || defaults.chainName,
    txExplorerBaseUrl: env.EXPLORER_TX_BASE_URL || defaults.txExplorerBaseUrl,
    addressExplorerBaseUrl: env.EXPLORER_ADDRESS_BASE_URL || defaults.addressExplorerBaseUrl,
  };
}

export function buildExplorerUrl(baseUrl: string | null, value: string | null | undefined): string | null {
  if (!baseUrl || !value) return null;
  return `${baseUrl}${value}`;
}
