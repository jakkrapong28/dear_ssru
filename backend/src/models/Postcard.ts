import mongoose, { Schema, model } from 'mongoose';

const postcardSchema = new Schema({
  ownerEmail: { type: String, required: true, lowercase: true, unique: true, index: true },
  nickname: { type: String, required: true },
  age: { type: Number, required: true },
  faculty: { type: String, default: '' },
  program: { type: String, default: '' },
  intention: { type: String, required: true },
  bio: { type: String, required: true },
  interests: { type: [String], default: [] },
  instagram: { type: String, default: '' },
  images: { type: [String], default: [] },
  featured: { type: Boolean, default: false, index: true },
  featureLabel: { type: String, default: '' },
  published: { type: Boolean, default: true, index: true },
}, { timestamps: true });

postcardSchema.index({ published: 1, faculty: 1, program: 1 });
postcardSchema.index({ published: 1, intention: 1 });

export const PostcardModel = mongoose.models.Postcard ?? model('Postcard', postcardSchema);
