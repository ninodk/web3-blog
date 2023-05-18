import { useState, useRef, useEffect } from "react"; // new
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import { css } from "@emotion/css";
import { create as ipfsHttpClient } from "ipfs-http-client";

/* import contract address and contract owner address */
import { contractAddress } from "../config";

import BlogArtifact from "../artifacts/contracts/Blog.sol/Blog.json";
import { useAccount } from "wagmi";
import { createWalletClient, custom } from "viem";
import { localhost, mainnet } from "viem/chains";
import publicClient from "../utility/client";

/* define our IPFS endpoint */
const projectId = process.env.INFURA_IPFS_PROJECT_ID;
const projectSecret = process.env.INFURA_IPFS_PROJECT_SECRET;
const projectIdAndSecret = `${projectId}:${projectSecret}`;
const auth = `Basic ${Buffer.from(projectIdAndSecret).toString("base64")}`;
const client = ipfsHttpClient({
  host: "infura-ipfs.io",
  port: 5001,
  protocol: "https",
  headers: {
    authorization: auth,
  },
});

/* configure the markdown editor to be client-side import */
const SimpleMDE = dynamic(() => import("react-simplemde-editor"), {
  // allows us to use simplemde in next.js app. By default it does not work
  ssr: false,
});
const initialState = { title: "", content: "" };

const CreatePost: React.FC = () => {
  const account = useAccount({
    onConnect({ address, connector, isReconnected }) {
      console.log("Connected", { address, connector, isReconnected });
    },
    onDisconnect() {
      console.log("Disconnected");
    },
  });
  /* configure initial state to be used in the component */
  const [post, setPost] = useState(initialState);
  // Will be used as a cover image
  const [image, setImage] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const fileRef = useRef(null);
  const { title, content } = post;
  const router = useRouter();

  useEffect(() => {
    setTimeout(() => {
      /* delay rendering buttons until dynamic import is complete */
      setLoaded(true);
    }, 500);
  }, []);

  function onChange(e) {
    setPost(() => ({ ...post, [e.target.name]: e.target.value }));
  }

  async function createNewPost() {
    /* saves post to ipfs then anchors to smart contract */
    if (!title || !content) return;
    const url = await savePostToIpfs();
    await savePost(url);
    router.push(`/`);
  }

  // Function to upload to IPFS
  async function savePostToIpfs() {
    /* save post metadata to ipfs */
    // 1. Takes the content we have in our local state and turn it into JSON
    const data = JSON.stringify(post);
    try {
      // 2. Upload to IPFS
      const added = await client.add(data);
      const url = `https://web3-blog.infura-ipfs.io/ipfs/${added.path}`;
      return url;
    } catch (err) {
      console.log("error uploading post: ", err);
    }
  }
  // Function to talk to our smart contract
  async function savePost(url) {
    if (account.isConnected) {
      const [account] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const walletClient = createWalletClient({
        account,
        chain: mainnet,
        transport: custom(window.ethereum),
      });
      try {
        const { request } = await publicClient.simulateContract({
          address: contractAddress,
          abi: BlogArtifact.abi,
          functionName: "createPost",
          args: [post.title, url],
          account,
          chain: localhost,
        });
        // optional - wait for the transaction to be confirmed before rerouting
        const hash = await walletClient.writeContract(request);
        console.log("hash: ", hash);
      } catch (e) {
        console.log("Error: ", e);
      }
    }
    /* anchor post to smart contract */
    // if (typeof window.ethereum !== "undefined") {
    //   const provider = new ethers.providers.Web3Provider(window.ethereum);
    //   const signer = provider.getSigner();
    //   const contract = new ethers.Contract(contractAddress, Blog.abi, signer);
    //   console.log("contract: ", contract);
    //   try {
    //     const val = await contract.createPost(post.title, url);
    //     /* optional - wait for transaction to be confirmed before rerouting */
    //     /* await provider.waitForTransaction(val.hash) */
    //     console.log("val: ", val);
    //   } catch (err) {
    //     console.log("Error: ", err);
    //   }
    // }
  }

  function triggerOnChange() {
    // When using a standard file input, it's hard to style this input
    // So we use a button, and when we click the button it fires of the file input to be click
    // We do that by using a ref
    /* trigger handleFileChange handler of hidden file input */
    fileRef.current?.click();
  }

  async function handleFileChange(e) {
    /* upload cover image to ipfs and save hash to state */
    //  1. Getting the file uploaded of the event
    const uploadedFile = e.target.files[0];
    //  checking if the file exists, if they didn't cancel it
    if (!uploadedFile) return;

    try {
      // 2. exists, so upload to IPFS
      const added = await client.add(uploadedFile);
      const url = `https://web3-blog.infura-ipfs.io/ipfs/${added.path}`;
      client.pin.add(added.path).then((res) => {
        console.log(res);
        // Update current state with existing state
        //  '...state' will be the post title and content
        setPost((state) => ({ ...state, coverImage: added.path }));
        // Set the image locally to render it and see what it looks like

        setImage(uploadedFile);
      });
    } catch (e) {
      console.log("Error uploading files: ", e);
    }
  }
  return (
    <div className={container}>
      {image && (
        <img className={coverImageStyle} src={URL.createObjectURL(image)} />
      )}
      <input
        onChange={onChange}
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
      {loaded && (
        <>
          <button className={button} type="button" onClick={createNewPost}>
            Publish
          </button>
          <button onClick={triggerOnChange} className={button}>
            Add cover image
          </button>
        </>
      )}
      <input
        id="selectImage"
        className={hiddenInput}
        type="file"
        onChange={handleFileChange}
        ref={fileRef}
      />
    </div>
  );
};
const hiddenInput = css`
  display: none;
`;

const coverImageStyle = css`
  max-width: 800px;
`;

const mdEditor = css`
  margin-top: 40px;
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

const container = css`
  width: 800px;
  margin: 0 auto;
`;

const button = css`
  background-color: #fafafa;
  outline: none;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  margin-right: 10px;
  font-size: 18px;
  padding: 16px 70px;
  box-shadow: 7px 7px rgba(0, 0, 0, 0.1);
`;
export default CreatePost;
