import { PublicClient, createPublicClient, getContract, http } from "viem";
import { hardhat, polygon, polygonMumbai } from "viem/chains";

let client: PublicClient;
if (process.env.ENVIRONMENT === "local") {
  client = createPublicClient({
    chain: hardhat,
    transport: http(),
  });
} else if (process.env.ENVIRONMENT === "testnet") {
  client = createPublicClient({
    chain: polygonMumbai,
    transport: http(`https://polygon-mumbai.infura.io/v3/${projectId}`),
  });
} else {
  client = createPublicClient({
    chain: polygon,
    transport: http(`https://polygon-mainnet.infura.io/v3/${projectId}`),
  });
}
export default client;
