import { gql } from "urql";

export const GET_POSTS = gql`
  query GET_POSTS {
    posts {
      id
      title
      contentHash
      published
      postContent
    }
  }
`;
