import mongoose from 'mongoose';

const subscriberSchema = new mongoose.Schema(
  {
    confirmedAt: Date,
    confirmation: String,
    expires: Date,
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  },
  { timestamps: true },
);

export default mongoose.model('Subscriber', subscriberSchema);
