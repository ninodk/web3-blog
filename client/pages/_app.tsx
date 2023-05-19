// Styles
import "../styles/globals.css";
import { css } from "@emotion/css";
//import "../styles/styles.css";

//
import Link from "next/link";
import type { AppProps } from "next/app";
// Web3Modal
import { EthereumClient, w3mConnectors } from "@web3modal/ethereum";
import { Web3Modal } from "@web3modal/react";
// React
import { useEffect, useState } from "react";
// Wagmi
import { configureChains, createConfig, WagmiConfig } from "wagmi";
import {
  hardhat,
  localhost,
  mainnet,
  polygon,
  polygonMumbai,
} from "wagmi/chains";

//  Hooks
import { useAccount } from "wagmi";

//  RPC Providers
import { infuraProvider } from "wagmi/providers/infura";
import { publicProvider } from "wagmi/providers/public";

//Components

// Addresses
import { ownerAddress } from "../config";

// Markdown
import "easymde/dist/easymde.min.css";
import Image from "next/image";
import Web3ModalButton from "../components/Web3Button";

// URQL
import { Client, Provider, cacheExchange, fetchExchange } from "urql";

// Subgraph API URL
const APIURL = "https://api.thegraph.com/subgraphs/name/ninodk/blogcmstwo";

const urqlClient = new Client({
  url: APIURL,
  exchanges: [cacheExchange, fetchExchange],
});

// 1. Get projectID
//  at https://cloud.walletconnect.com
//  or at other RPCs like Infura
if (!process.env.INFURA_API_KEY) {
  throw new Error("You need to provide a projectId");
}
const projectId = process.env.INFURA_API_KEY;

// 2. Configure wagmi client
const { chains, publicClient } = configureChains(
  [mainnet, polygon, polygonMumbai, hardhat, localhost],
  [infuraProvider({ apiKey: projectId }), publicProvider()]
);
const wagmiConfig = createConfig({
  autoConnect: true,
  connectors: w3mConnectors({ projectId, version: 1, chains }),
  publicClient,
});

// 3. Configure modal ethereum client
const ethereumClient = new EthereumClient(wagmiConfig, chains);

// 4. Wrap your app with WagmiProvider and add <Web3Modal /> component
function MyApp({ Component, pageProps }: AppProps) {
  const [ready, setReady] = useState(false);

  const { address, isConnecting, isConnected, isDisconnected } = useAccount();

  useEffect(() => {
    setReady(true);
  }, []);

  return (
    <>
      <Provider value={urqlClient}>
        <Web3Modal projectId={projectId} ethereumClient={ethereumClient} />
        {ready ? (
          <WagmiConfig config={wagmiConfig}>
            <div>
              <nav className={nav}>
                <div className={header}>
                  <Link href="/">
                    <img
                      src="/logo.svg"
                      alt="React Logo"
                      style={{ width: "50px" }}
                    />
                  </Link>
                  <Link href="/">
                    <div className={titleContainer}>
                      <h2 className={title}>Full Stack</h2>
                      <p className={description}>WEB3</p>
                    </div>
                  </Link>
                  <div className={web3modal}>
                    <Web3ModalButton />
                  </div>
                </div>
                <div className={linkContainer}>
                  <Link href="/" className={link}>
                    Home
                  </Link>
                  {
                    /* if the signed in user is the contract owner, we */
                    /* show the nav link to create a new post */
                    isConnected && address === ownerAddress && (
                      <Link href="/create-post" className={link}>
                        Create Post
                      </Link>
                    )
                  }
                </div>
              </nav>
              <div className={container}>
                <Component {...pageProps}></Component>
              </div>
            </div>
          </WagmiConfig>
        ) : null}
      </Provider>
    </>
  );
}
const web3modal = css`
  display: flex;
  flex: 1;
  justify-content: flex-end;
`;
const accountInfo = css`
  width: 100%;
  display: flex;
  flex: 1;
  justify-content: flex-end;
  font-size: 12px;
`;

const container = css`
  padding: 40px;
`;

const linkContainer = css`
  padding: 30px 60px;
  background-color: #fafafa;
`;

const nav = css`
  background-color: white;
`;

const header = css`
  display: flex;
  border-bottom: 1px solid rgba(0, 0, 0, 0.075);
  padding: 20px 30px;
`;

const description = css`
  margin: 0;
  color: #999999;
`;

const titleContainer = css`
  display: flex;
  flex-direction: column;
  padding-left: 15px;
`;

const title = css`
  margin-left: 30px;
  font-weight: 500;
  margin: 0;
`;

const buttonContainer = css`
  width: 100%;
  display: flex;
  flex: 1;
  justify-content: flex-end;
`;

const buttonStyle = css`
  background-color: #fafafa;
  outline: none;
  border: none;
  font-size: 18px;
  padding: 16px 70px;
  border-radius: 15px;
  cursor: pointer;
  box-shadow: 7px 7px rgba(0, 0, 0, 0.1);
`;

const link = css`
  margin: 0px 40px 0px 0px;
  font-size: 16px;
  font-weight: 400;
`;

export default MyApp;
