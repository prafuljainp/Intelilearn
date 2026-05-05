import mongoose from 'mongoose';

const { Schema } = mongoose;

const messageSchema = new Schema({
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  content: { type: String, required: true },
  studentId: { type: Schema.Types.ObjectId, ref: 'User' }, // Reference to student (for parent-teacher messages)
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  replies: [{
    senderId: { type: Schema.Types.ObjectId, ref: 'User' },
    content: { type: String },
    createdAt: { type: Date, default: Date.now }
  }]
});

export const Message = mongoose.model('Message', messageSchema);
