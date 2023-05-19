import { css } from "@emotion/css";
import { useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { ethers } from "ethers";

/* import contract address and contract owner address */
import { contractAddress, ownerAddress } from "../config";

/* import Application Binary Interface (ABI) */
import BlogArtifact from "../artifacts/contracts/Blog.sol/Blog.json";
/* Wagmi imports */
import { deserialize, serialize, useAccount } from "wagmi";

/* Import viem client (ethers provider) */
import publicClient from "../utility/client";
import { GetServerSideProps } from "next";

// Queries
import { GET_POSTS } from "../graphql/posts";
import { useQuery } from "urql";

const HomePage: React.FC = (props) => {
  const { posts } = props;
  const [blogPosts, setBlogPosts] = useState(null);
  const router = useRouter();
  const account = useAccount({
    onConnect({ address, connector, isReconnected }) {
      console.log("Connected", { address, connector, isReconnected });
    },
    onDisconnect() {
      console.log("Disconnected");
    },
  });

  const [requestPosts, reexecuteQuery] = useQuery({
    query: GET_POSTS,
  });
  const { data, fetching, error } = requestPosts;
  //console.log("data from api: ", data);

  useEffect(() => {
    if (data?.posts) {
      setBlogPosts(data.posts);
    }
  }, [data?.posts]);

  async function navigate() {
    router.push("/create-post");
  }
  if (fetching) return <p>Loading...</p>;
  if (error) return <p>Oh no ... {error.message}</p>;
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
          data.posts.map((post) => (
            <Link href={`/post/${post.contentHash}`} key={post.id}>
              <div className={linkStyle}>
                <p className={postTitle}>{post.title}</p>
                <div className={arrowContainer}>
                  <img
                    src="/right-arrow.svg"
                    alt="Right arrow"
                    className={smallArrow}
                  />
                </div>
              </div>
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
export const getServerSideProps: GetServerSideProps = async () => {
  // option 1 - with ethers
  //  returns
  // [
  //   [
  //     BigNumber { _hex: '0x01', _isBigNumber: true },
  //   'Koncept3',
  //   'https://web3-blog.infura-ipfs.io/ipfs/QmP1hQnnRRifjV2C2urMsg9LerjpUrBH8J8hehq1q4eWmF',
  //   true,
  //   id: BigNumber { _hex: '0x01', _isBigNumber: true },
  //   title: 'Koncept3',
  //   content: 'https://web3-blog.infura-ipfs.io/ipfs/QmP1hQnnRRifjV2C2urMsg9LerjpUrBH8J8hehq1q4eWmF',
  //   published: true
  //   ]
  // ]
  // parsed:  [
  //   [
  //     { type: 'BigNumber', hex: '0x01' },
  //     'Koncept3',
  //     'QmP1hQnnRRifjV2C2urMsg9LerjpUrBH8J8hehq1q4eWmF',
  //     true
  //   ]
  // ]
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
  // const contract = new ethers.Contract(
  //   contractAddress,
  //   BlogArtifact.abi,
  //   provider
  // );
  // const data = await contract.fetchPosts();

  // option 2: - with viem
  //  returns
  // data:  [
  //   {
  //     id: 1n,
  //     title: 'Koncept3',
  //     content: 'https://web3-blog.infura-ipfs.io/ipfs/QmP1hQnnRRifjV2C2urMsg9LerjpUrBH8J8hehq1q4eWmF',
  //     published: true
  //   }
  // ]
  const data = await publicClient.readContract({
    address: contractAddress,
    abi: BlogArtifact.abi,
    functionName: "fetchPosts",
  });

  const convertedData = data.map((obj) => [
    obj.id.toString(), //Converting big int to string
    obj.title,
    obj.content,
    obj.published.toString(),
  ]);

  try {
    JSON.parse(JSON.stringify(convertedData));
  } catch (e) {
    console.log("error ", e);
  }

  return {
    props: {
      posts: JSON.parse(JSON.stringify(convertedData)),
    },
  };
};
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
