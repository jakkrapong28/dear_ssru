import mongoose, { Schema, model } from 'mongoose';

const messageSchema = new Schema({
  conversationId: { type: String, required: true, index: true },
  senderEmail: { type: String, required: true, lowercase: true, index: true },
  body: { type: String, required: true, maxlength: 1000 },
}, { timestamps: true });

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const MessageModel = mongoose.models.Message ?? model('Message', messageSchema);
