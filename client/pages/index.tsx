import { css } from "@emotion/css";
import { useCallback, useContext } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { ethers } from "ethers";

/* import contract address and contract owner address */
import { contractAddress, ownerAddress } from "../config";

/* import Application Binary Interface (ABI) */
import BlogArtifact from "../artifacts/contracts/Blog.sol/Blog.json";
import { useAccount } from "wagmi";
import { GetServerSideProps } from "next";
import { PublicClient, createPublicClient, getContract, http } from "viem";
import client from "../utility/client";
import { Blog } from "../typechain-types";
import { deployContract } from "viem/dist/types/actions/wallet/deployContract";
// import the Blog Interface of the Smart Contract

// Import API keys
const projectId = process.env.INFURA_API_KEY;

const HomePage: React.FC = (props) => {
  const { posts } = props;
  const account = useAccount({
    onConnect({ address, connector, isReconnected }) {
      console.log("Connected", { address, connector, isReconnected });
    },
    onDisconnect() {
      console.log("Disconnected");
    },
  });
  console.log(account);

  const router = useRouter();
  async function navigate() {
    router.push("/create-post");
  }
  return (
    <div>
      <div className={postList}>
        {
          /* map over the posts array and render a button with the post title
           * posts array
           *   [0] id
           *   [1] name
           *   [2] hash of the content
           */
          posts.map((post, index) => (
            <Link href={`/post/${post[2]}`} key={index}>
              <a>
                <div className={linkStyle}>
                  <p className={postTitle}>{post[1]}</p>
                  <div className={arrowContainer}>
                    <img
                      src="/right-arrow.svg"
                      alt="Right arrow"
                      className={smallArrow}
                    />
                  </div>
                </div>
              </a>
            </Link>
          ))
        }
      </div>
      <div className={container}>
        {account.address === ownerAddress && posts && !posts.length && (
          /* if the signed in user is the account owner, render a button */
          /* to create the first post */
          <button className={buttonStyle} onClick={navigate}>
            Create your first post
            <img src="/right-arrow.svg" alt="Right arrow" className={arrow} />
          </button>
        )}
      </div>
    </div>
  );
};
export async function getServerSideProps() {
  // Option 1: using ethers provider
  // let provider;
  // if (process.env.ENVIRONMENT === "local") {
  //   provider = new ethers.providers.JsonRpcProvider();
  // } else if (process.env.ENVIRONMENT === "testnet") {
  //   provider = new ethers.providers.JsonRpcProvider(
  //     "https://rpc-mumbai.matic.today"
  //   );
  // } else {
  //   provider = new ethers.providers.JsonRpcProvider("https://polygon-rpc.com/");
  // }
  // const contract = new ethers.Contract(contractAddress, Blog.abi, provider)
  // const data = await contract.fetchPosts()

  // Option 2: using view PublicClient
  const data = await client.readContract({
    address: contractAddress,
    abi: BlogArtifact.abi,
    functionName: "fetchPosts",
  });

  return {
    props: {
      posts: JSON.parse(JSON.stringify(data)),
    },
  };
}
const arrowContainer = css`
  display: flex;
  flex: 1;
  justify-content: flex-end;
  padding-right: 20px;
`;

const postTitle = css`
  font-size: 30px;
  font-weight: bold;
  cursor: pointer;
  margin: 0;
  padding: 20px;
`;

const linkStyle = css`
  border: 1px solid #ddd;
  margin-top: 20px;
  border-radius: 8px;
  display: flex;
`;

const postList = css`
  width: 700px;
  margin: 0 auto;
  padding-top: 50px;
`;

const container = css`
  display: flex;
  justify-content: center;
`;

const buttonStyle = css`
  margin-top: 100px;
  background-color: #fafafa;
  outline: none;
  border: none;
  font-size: 44px;
  padding: 20px 70px;
  border-radius: 15px;
  cursor: pointer;
  box-shadow: 7px 7px rgba(0, 0, 0, 0.1);
`;

const arrow = css`
  width: 35px;
  margin-left: 30px;
`;

const smallArrow = css`
  width: 25px;
`;
export default HomePage;
