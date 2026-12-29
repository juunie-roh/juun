"use server";

import { runAction } from "@/lib/server/admin/action";
import adminPost from "@/lib/server/admin/post";

import {
  type PostInput,
  postSchema,
  type PublishInput,
  publishSchema,
  type RemoveInput,
  removeSchema,
  type RemoveTranslationInput,
  removeTranslationSchema,
  type SaveInput,
  saveSchema,
  type UnpublishInput,
  unpublishSchema,
} from "../_data/schema";

// Anyone can call these with any input. `runAction` validates the input, and
// every function of `adminPost` verifies the session.

export async function createPost(input: PostInput) {
  return runAction(postSchema, input, adminPost.create);
}

export async function savePost(input: SaveInput) {
  return runAction(saveSchema, input, adminPost.save);
}

export async function publishPost(input: PublishInput) {
  return runAction(publishSchema, input, adminPost.publish);
}

export async function unpublishPost(input: UnpublishInput) {
  return runAction(unpublishSchema, input, adminPost.unpublish);
}

export async function deletePost(input: RemoveInput) {
  return runAction(removeSchema, input, adminPost.remove);
}

export async function deleteTranslation(input: RemoveTranslationInput) {
  return runAction(removeTranslationSchema, input, adminPost.removeTranslation);
}
