import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJobRun extends Document {
  idempotencyKey?: string;
  jobName: string;
  agendaJobId?: string;
  status: 'running' | 'completed' | 'failed' | 'canceled';
  cancelRequested: boolean;
  startedAt: Date;
  finishedAt?: Date;
  durationMs?: number;
  itemsProcessed: number;
  errorMessage?: string;
}

const JobRunSchema = new Schema<IJobRun>(
  {
    idempotencyKey: { type: String, sparse: true, index: true },
    jobName: { type: String, required: true, index: true },
    agendaJobId: { type: String },
    status: {
      type: String,
      enum: ['running', 'completed', 'failed', 'canceled'],
      default: 'running',
      index: true,
    },
    cancelRequested: { type: Boolean, default: false },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date },
    durationMs: { type: Number },
    itemsProcessed: { type: Number, default: 0 },
    errorMessage: { type: String },
  },
  {
    timestamps: false,
    collection: 'job_runs',
  },
);

JobRunSchema.index({ jobName: 1, startedAt: -1 });
// 30-day TTL index on startedAt
JobRunSchema.index({ startedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const JobRun: Model<IJobRun> =
  mongoose.models.JobRun || mongoose.model<IJobRun>('JobRun', JobRunSchema);
