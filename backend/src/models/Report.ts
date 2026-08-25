import mongoose, { Schema, model } from 'mongoose';

const reportSchema = new Schema({
  reporterEmail: { type: String, required: true, lowercase: true, index: true },
  postcardId: { type: String, required: true, index: true },
  reason: { type: String, required: true },
  detail: { type: String, default: '', maxlength: 500 },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open', index: true },
}, { timestamps: true });

export const ReportModel = mongoose.models.Report ?? model('Report', reportSchema);
