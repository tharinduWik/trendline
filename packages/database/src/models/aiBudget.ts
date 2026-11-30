import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReservation {
  reservationId: string;
  jobRunId: string;
  amountMicroUsd: number;
  expiresAt: Date;
}

export interface IAiBudget extends Document {
  periodType: 'daily' | 'monthly';
  periodKey: string; // YYYY-MM-DD or YYYY-MM
  spentMicroUsd: number;
  reservedMicroUsd: number;
  articlesGeneratedCount: number;
  reservations: IReservation[];
  createdAt: Date;
  updatedAt: Date;
}

const ReservationSchema = new Schema<IReservation>(
  {
    reservationId: { type: String, required: true },
    jobRunId: { type: String, required: true },
    amountMicroUsd: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { _id: false },
);

const AiBudgetSchema = new Schema<IAiBudget>(
  {
    periodType: { type: String, enum: ['daily', 'monthly'], required: true, index: true },
    periodKey: { type: String, required: true, index: true },
    spentMicroUsd: { type: Number, default: 0 },
    reservedMicroUsd: { type: Number, default: 0 },
    articlesGeneratedCount: { type: Number, default: 0 },
    reservations: { type: [ReservationSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'ai_budgets',
  },
);

AiBudgetSchema.index({ periodType: 1, periodKey: 1 }, { unique: true });

export const AiBudget: Model<IAiBudget> =
  mongoose.models.AiBudget || mongoose.model<IAiBudget>('AiBudget', AiBudgetSchema);
