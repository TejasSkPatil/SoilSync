import mongoose from 'mongoose';

const analysisHandleSchema = new mongoose.Schema(
  {
    analysisId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    recommendation: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'report_generation_handles',
    timestamps: true,
  }
);

analysisHandleSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AnalysisHandleModel =
  mongoose.models.AnalysisHandle ||
  mongoose.model('AnalysisHandle', analysisHandleSchema);
