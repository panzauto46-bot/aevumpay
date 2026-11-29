require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Network values come from .env (see .env.example). Nothing secret is committed.
// AEVUM_RPC_URL / AEVUM_CHAIN_ID / PRIVATE_KEY are filled in during Phase 3
// (testnet integration) once the official QDay starter-kit values are confirmed.
const AEVUM_RPC_URL = process.env.AEVUM_RPC_URL || "";
const AEVUM_CHAIN_ID = process.env.AEVUM_CHAIN_ID
  ? parseInt(process.env.AEVUM_CHAIN_ID, 10)
  : undefined;
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {},
    aevum: {
      url: AEVUM_RPC_URL,
      chainId: AEVUM_CHAIN_ID,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
};
