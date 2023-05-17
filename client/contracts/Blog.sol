// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

import "hardhat/console.sol";
import "@openzeppelin/contracts/utils/Counters.sol"; //Incremental Counter to keep up with indexes;

contract Blog {
  string public name;
  address public owner;

  // Set variable for Counters
  using Counters for Counters.Counter;
  Counters.Counter private _postIds;

  struct Post {
    uint id;
    string title;
    string content; // IPFS Hash of where the post has been stored 
    bool published; // Show and hide posts to publish or not publish
  }

  /* Mapping can be seen as Hash tables/Objects */
  /* We create lookups for posts: by id ; by ipfs hash to where it has been published on IPFS */
  mapping(uint => Post) private idToPost;
  mapping(string => Post) private hashToPost;

  // Events facilitates communication between Smart Contracts
  //    You can listen for them on the client
  //    Less important for what we are doing because we are not going to implement events in our frontend
  //    When we deploy to The Graph protocol we want to listens if there are any new Posts creations or being updated and update our SubGraph
  event PostCreated(uint id, string title, string hash);
  event PostUpdated(uint id, string title, string hash, bool published);

  /* When blog gets deployed: give it a name */
  // Set creator as owner of the contract
  constructor(string memory _name){
    console.log("Deploying Blog with name:", _name);
    name = _name;
    owner = msg.sender; //Person that deploys this contract
  }

  // Update Blog name
  // Not the most important; we are not going to read the name from the smart contract itself
  function updateName(string memory _name) public {
    name = _name;
  }

  // Transfer ownership of the contract to another address
  //    onlyOwner identifier 
  //      Only the owner can give permission to give to ownership to another address and call this function
  function transferOwnership(address newOwner) public onlyOwner {
    owner = newOwner;
  }

  modifier onlyOwner(){
    require(msg.sender == owner);
    _;
  }

  // Fetches an invidiual post by the content hash
  function fetchPost(string memory hash) public view returns(Post memory){
    return hashToPost[hash];
  }

  // Create a post
  //  onlyOwner modifier indicates that only the one that deployed the network can add posts to it
  function createPost(string memory title, string memory hash) public onlyOwner {
    _postIds.increment(); //postId start at 0
    uint postId = _postIds.current();
    Post storage post = idToPost[postId]; //Creating a new post with the defined struct; default is null
    post.id = postId;
    post.title = title;
    post.published = true;
    post.content = hash;
    hashToPost[hash] = post; //Set hashToPost mapping to the post
    emit PostCreated(postId, title, hash); //When a post is created, this event will fire off!
  }
  // Updating a post
  function updatePost(uint postId, string memory title, string memory hash, bool published) public onlyOwner {
    Post storage post = idToPost[postId]; //Get post from mapping by postId
    post.title = title;
    post.published = published;
    post.content = hash;
    idToPost[postId] = post;
    hashToPost[hash] = post;
    emit PostUpdated(post.id, title, hash, published); //When a post is updated, this event will fire off!
  }
  
  // Fetch posts function
  // Dynamically sized arrays are not possible in Solidity => size of array by itemCount var
  function fetchPosts() public view returns (Post[] memory){
    uint itemCount = _postIds.current();

    Post[] memory posts = new Post[](itemCount); // We read the posts from contract 
    for(uint i = 0; i < itemCount; i++){
      uint currentId = i + 1;
      Post storage currentItem = idToPost[currentId];
      posts[i] = currentItem;
    }
    return posts;
  }

}

