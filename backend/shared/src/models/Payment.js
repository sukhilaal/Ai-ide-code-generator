import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: ['pro', 'team'], required: true },
    amount: { type: Number, required: true, min: 0 }, // in smallest currency unit (paise)
    credits: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR' },
    razorpayOrderId: { type: String, required: true, unique: true, index: true },
    razorpayPaymentId: { type: String, default: null },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending', index: true },
  },
  { timestamps: true }
);

export function createPaymentModel() {
  return mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
}
