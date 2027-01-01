import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatar: { type: String, default: '' },
    credits: { type: Number, default: 100, min: 0 },
  },
  { timestamps: true }
);

export function createUserModel() {
  return mongoose.models.User || mongoose.model('User', userSchema);
}
