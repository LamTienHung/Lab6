import { Schema, model, type InferSchemaType } from 'mongoose';

// Mongoose 8 Post schema: metadata only, binaries live in Cloudinary
const PostSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    username: { type: String, required: true, trim: true, maxlength: 60 },
    caption: { type: String, required: true, trim: true, maxlength: 500 },
    mediaUrl: { type: String, required: true },
  },
  {
    timestamps: true, // adds createdAt / updatedAt automatically
    versionKey: false, // drop the __v field from documents
  },
);

// Feed query: .sort({ createdAt: -1 }) is served by this index
PostSchema.index({ createdAt: -1 });

export type PostDoc = InferSchemaType<typeof PostSchema>;
export const Post = model('Post', PostSchema);