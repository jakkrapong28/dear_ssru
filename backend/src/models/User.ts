import mongoose, { Schema, model } from 'mongoose';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  role: { type: String, enum: ['member', 'admin'], default: 'member' },
  onboardingCompleted: { type: Boolean, default: false },
  featuredSeen: { type: Boolean, default: false },
  nickname: { type: String, default: '' },
  age: { type: Number },
  faculty: { type: String, default: '' },
  program: { type: String, default: '' },
  intention: { type: String, default: '' },
  bio: { type: String, default: '' },
  interests: { type: [String], default: [] },
  instagram: { type: String, default: '' },
  images: { type: [String], default: [] },
}, { timestamps: true });

export const UserModel = mongoose.models.User ?? model('User', userSchema);
