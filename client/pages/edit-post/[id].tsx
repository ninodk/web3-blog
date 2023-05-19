import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import ReactMarkdown from "react-markdown";
import { css } from "@emotion/css";
import dynamic from "next/dynamic";

/* import contract and owner addresses */
import { contractAddress, ownerAddress } from "../../config";
import BlogArtifact from "../../artifacts/contracts/Blog.sol/Blog.json";

// import IPFS HTTP Client
import ipfsHttpclient from "../../utility/ipfsHttpClient";
import { serialize, useAccount } from "wagmi";

// import publicClient
import publicClient from "../../utility/client";
import { createWalletClient, custom } from "viem";
import { localhost, polygonMumbai } from "viem/chains";

const ipfsURI = "https://web3-blog.infura-ipfs.io/ipfs/";

/* configure the markdown editor to be client-side import */
const SimpleMDE = dynamic(() => import("react-simplemde-editor"), {
  // allows us to use simplemde in next.js app. By default it does not work
  ssr: false,
});

const EditPost: React.FC = () => {
  const [post, setPost] = useState(null);
  const [editing, setEditing] = useState(true);
  const router = useRouter();
  const { id } = router.query;

  const account = useAccount({
    onConnect({ address, connector, isReconnected }) {
      console.log("Connected", { address, connector, isReconnected });
    },
    onDisconnect() {
      console.log("Disconnected");
    },
  });
  // useEffect Hook
  //  Gets fired off when the component loads as when the id updates
  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    /* we first fetch the individual post by ipfs hash from the network */
    // Option 1 - with ethers
    // if (!id) return;
    // let provider;
    // if (process.env.NEXT_PUBLIC_ENVIRONMENT === "local") {
    //   provider = new ethers.providers.JsonRpcProvider();
    // } else if (process.env.NEXT_PUBLIC_ENVIRONMENT === "testnet") {
    //   provider = new ethers.providers.JsonRpcProvider(
    //     "https://rpc-mumbai.matic.today"
    //   );
    // } else {
    //   provider = new ethers.providers.JsonRpcProvider(
    //     "https://polygon-rpc.com/"
    //   );
    // }
    // const contract = new ethers.Contract(contractAddress, Blog.abi, provider);
    // const val = await contract.fetchPost(id);
    // const postId = val[0].toNumber();

    // Option 2 - with viem
    const result = await publicClient.readContract({
      address: contractAddress,
      abi: BlogArtifact.abi,
      functionName: "fetchPost",
      args: [id],
    });
    console.log("result: ", result);
    const convertedResult = [
      result.id.toString(), //Converting big int to string
      result.title,
      result.content,
      result.published.toString(),
    ];
    const parsedResult = JSON.parse(JSON.stringify(convertedResult));

    const postId = Number(parsedResult[0]);

    /* next we fetch the IPFS metadata from the network */
    const ipfsUrl = `${ipfsURI}${id}`;
    const response = await fetch(ipfsUrl);
    const data = await response.json();

    if (data.coverImage) {
      let coverImagePath = `${ipfsURI}${data.coverImage}`;
      data.coverImagePath = coverImagePath;
    }
    /* finally we append the post ID to the post data */
    /* we need this ID to make updates to the post */
    data.id = postId;
    setPost(data);
  };
  // Function to upload JSON metadata to IPFS
  const savePostToIpfs = async () => {
    try {
      const added = await ipfsHttpclient.add(JSON.stringify(post));
      return added.path;
    } catch (err) {
      console.log("error: ", err);
    }
  };
  const updatePost = async () => {
    const hash = await savePostToIpfs();

    if (account.isConnected) {
      const [account] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const walletClient = createWalletClient({
        account,
        chain: localhost,
        transport: custom(window.ethereum),
      });
      try {
        const { request } = await publicClient.simulateContract({
          address: contractAddress,
          abi: BlogArtifact.abi,
          functionName: "updatePost",
          args: [post.id, post.title, hash, true],
          account,
          chain: polygonMumbai,
        });
        // optional - wait for the transaction to be confirmed before rerouting
        const txHash = await walletClient.writeContract(request);
        console.log("txHash: ", txHash);
      } catch (e) {
        console.log("Error: ", e);
      }
      router.push("/");
    }
  };
  if (!post) return null;

  return (
    <div className={container}>
      {/* editing state will allow the user to toggle between */
      /*  a markdown editor and a markdown renderer */}
      {editing && (
        <div>
          <input
            onChange={(e) => setPost({ ...post, title: e.target.value })}
            name="title"
            placeholder="Give it a title ..."
            value={post.title}
            className={titleStyle}
          />
          <SimpleMDE
            className={mdEditor}
            placeholder="What's on your mind?"
            value={post.content}
            onChange={(value) => setPost({ ...post, content: value })}
          />
          <button className={button} onClick={updatePost}>
            Update post
          </button>
        </div>
      )}
      {!editing && (
        <div>
          {post.coverImagePath && (
            <img src={post.coverImagePath} className={coverImageStyle} />
          )}
          <h1>{post.title}</h1>
          <div className={contentContainer}>
            <ReactMarkdown>{post.content}</ReactMarkdown>
          </div>
        </div>
      )}
      <button
        className={button}
        onClick={() => setEditing(editing ? false : true)}
      >
        {editing ? "View post" : "Edit post"}
      </button>
    </div>
  );
};
const button = css`
  background-color: #fafafa;
  outline: none;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  margin-right: 10px;
  margin-top: 15px;
  font-size: 18px;
  padding: 16px 70px;
  box-shadow: 7px 7px rgba(0, 0, 0, 0.1);
`;

const titleStyle = css`
  margin-top: 40px;
  border: none;
  outline: none;
  background-color: inherit;
  font-size: 44px;
  font-weight: 600;
  &::placeholder {
    color: #999999;
  }
`;

const mdEditor = css`
  margin-top: 40px;
`;

const coverImageStyle = css`
  width: 900px;
`;

const container = css`
  width: 900px;
  margin: 0 auto;
`;

const contentContainer = css`
  margin-top: 60px;
  padding: 0px 40px;
  border-left: 1px solid #e7e7e7;
  border-right: 1px solid #e7e7e7;
  & img {
    max-width: 900px;
  }
`;
export default EditPost;
