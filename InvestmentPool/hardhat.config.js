require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const {
  SEPOLIA_RPC_URL = "",
  SEPOLIA_PRIVATE_KEY = "",
  GANACHE_PRIVATE_KEY = "0x445a148beaf0df3eb184eec2f8c1731d0121d622cb70dc7cd2259479efc9f7a7",
} = process.env;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {},
    ...(SEPOLIA_RPC_URL && {
      sepolia: {
        url: SEPOLIA_RPC_URL,
        accounts: SEPOLIA_PRIVATE_KEY ? [SEPOLIA_PRIVATE_KEY] : [],
      },
    }),
    ganache: {
      url: "http://127.0.0.1:7545",
      accounts: GANACHE_PRIVATE_KEY ? [GANACHE_PRIVATE_KEY] : [],
      chainId: 1337, 
    },
  },
  typechain: {
    target: "ethers-v6",
  },
};
