import {
  PostCreated as PostCreatedEvent,
  PostUpdated as PostUpdatedEvent,
} from "../generated/Blog/Blog";
import { Post } from "../generated/schema";

import { ipfs, json } from "@graphprotocol/graph-ts";

export function handlePostCreated(event: PostCreatedEvent): void {
  // We create a Post with the id given by the params
  let post = new Post(event.params.id.toString());
  // Based on the event, how it's defined in our Smart Contract, we have this title and content hash, that gets passed as args
  post.title = event.params.title;
  post.contentHash = event.params.hash;
  post.published = true;

  // Talking to IPFS
  // .cat() -> allows us to call the IPFS network, passing that hash
  let data = ipfs.cat(event.params.hash);

  if (data) {
    // If data exists, turn the data into an object
    let value = json.fromBytes(data).toObject();
    // Null check
    if (value) {
      // Getting the content of the JSON object (AssemblyScript) (Differs from typescript/javascript)
      const content = value.get("content");
      // If exists, we set the postContent from the Post object to the content
      if (content) {
        post.postContent = content.toString();
      }
    }
  }
  post.createdAtTimestamp = event.block.timestamp;
  // post.updatedAtTimestamp = event.block.timestamp;
  // Saves to the node
  post.save();
}

export function handlePostUpdated(event: PostUpdatedEvent): void {
  let post = Post.load(event.params.id.toString());
  // if exists
  if (post) {
    post.title = event.params.title;
    post.contentHash = event.params.hash;
    post.published = event.params.published;

    let data = ipfs.cat(event.params.hash);

    if (data) {
      let value = json.fromBytes(data).toObject();
      if (value) {
        const content = value.get("content");
        if (content) {
          post.postContent = content.toString();
        }
      }
    }
    post.updatedAtTimestamp = event.block.timestamp;
    post.save();
  }
}
