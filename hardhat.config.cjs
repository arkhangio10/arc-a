require("@nomicfoundation/hardhat-toolbox");
require("dotenv/config");

const DEFAULT_FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
const DEFAULT_MAINNET_RPC = "https://api.avax.network/ext/bc/C/rpc";

/** @type import("hardhat/config").HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./contracts-test",
    cache: "./cache/hardhat",
    artifacts: "./artifacts/hardhat",
  },
  networks: {
    hardhat: {},
    fuji: {
      url: process.env.RPC_URL || DEFAULT_FUJI_RPC,
      chainId: 43113,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    avalanche: {
      url: process.env.AVALANCHE_MAINNET_RPC_URL || DEFAULT_MAINNET_RPC,
      chainId: 43114,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
};
