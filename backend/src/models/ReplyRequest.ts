import mongoose, { Schema, model } from 'mongoose';

const replyRequestSchema = new Schema({
  fromEmail: { type: String, required: true, lowercase: true, index: true },
  toPostcardId: { type: String, required: true, index: true },
  message: { type: String, required: true, maxlength: 240 },
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending', index: true },
}, { timestamps: true });

replyRequestSchema.index({ fromEmail: 1, toPostcardId: 1 }, { unique: true });

export const ReplyRequestModel = mongoose.models.ReplyRequest ?? model('ReplyRequest', replyRequestSchema);
