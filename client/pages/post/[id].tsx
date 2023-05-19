// Markdown renderer. All we need to do is pass a string of markdown and it does all the rest
import ReactMarkdown from "react-markdown";
import { useContext } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { css } from "@emotion/css";
import { ethers } from "ethers";

/* import contract and owner addresses */
import { contractAddress, ownerAddress } from "../../config";
import BlogArtifact from "../../artifacts/contracts/Blog.sol/Blog.json";

// import IPFS HTTP Client
import ipfsHttpclient from "../../utility/ipfsHttpClient";
import { serialize, useAccount } from "wagmi";

// import publicClient
import publicClient from "../../utility/client";
import { GetStaticPaths, GetStaticProps } from "next";
import { AppProps } from "next/app";
const url = "https://web3-blog.infura-ipfs.io/ipfs/";

const Post: React.FC = ({
  post,
}: {
  post: {
    id: string;
    title: string;
    content: string;
    published: string;
    coverImage: string;
  };
}) => {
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

  // Fallback route
  //  When we run a build and someone creates a new post, and we want to continue to fetch the new posts
  //  Fallback route recognizes that the new post has not been part of the build and then it will fetch data until it gets returned
  if (router.isFallback) {
    return <div>Loading...</div>;
  }
  return (
    <div>
      {post && (
        <div className={container}>
          {
            /* if the owner is the user, render an edit button */
            ownerAddress === account.address && (
              <div className={editPost}>
                <Link href={`/edit-post/${id}`}>Edit post</Link>
              </div>
            )
          }
          {
            /* if the post has a cover image, render it */
            post.coverImage && (
              <img src={post.coverImage} className={coverImageStyle} />
            )
          }
          <h1>{post.title}</h1>
          <div className={contentContainer}>
            <ReactMarkdown>{post.content}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
};
/* here we fetch the posts from the network */
export const getStaticPaths: GetStaticPaths = async () => {
  // Option 1 - with ethers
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

  // Option 2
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

  /* then we map over the posts and create a params object passing */
  /* the id property to getStaticProps which will run for ever post */
  /* in the array and generate a new page */
  // For each item in the array we create an object with the datastructure of a params object
  const paths = convertedData.map((d) => ({ params: { id: d[2] } }));

  return {
    paths, // array of paths
    fallback: true, // this is fallback. Meaning that we want to implement this functionality for if we run a build and we still want users to be able to create a post
  };
};
// When getStaticProps gets invoked from getStaticPaths it expects an object that looks like the params object {params: {id: 1234 }}
//
export const getStaticProps: GetStaticProps = async ({ params }) => {
  /* using the id property passed in through the params object */
  /* we can us it to fetch the data from IPFS and pass the */
  /* post data into the page as props */
  const { id } = params;

  const ipfsUrl = `${url}${id}`;

  const response = await fetch(ipfsUrl);
  const data = await response.json();

  if (data.coverImage) {
    let coverImage = `${url}${data.coverImage}`;
    data.coverImage = coverImage;
  }

  return {
    props: {
      post: data,
    },
  };
};

const editPost = css`
  margin: 20px 0px;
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
export default Post;
