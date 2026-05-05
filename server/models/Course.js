import mongoose from 'mongoose';

const { Schema } = mongoose;

const courseSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  students: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  content: [{ 
    type: new Schema({
      kind: { type: String, enum: ['video', 'pdf', 'link', 'quiz'], required: true },
      title: { type: String },
      description: { type: String },
      url: { type: String },
      // For quiz
      questions: [{
        type: new Schema({
          question: { type: String },
          options: [{ type: String }],
          answerIndex: { type: Number },
        }, { _id: false })
      }],
      createdAt: { type: Date, default: Date.now },
    }, { _id: true })
  }],
  assignments: [{ 
    type: new Schema({
      id: {type:String},
      title: { type: String },
      description: { type: String },
      dueDate: { type: Date },
    })
  }],
  sessions: [{
    type: new Schema({
      topic: { type: String },
      agenda: { type: String },
      startAt: { type: Date, required: true },
      durationMinutes: { type: Number, default: 60 },
      meetingLink: { type: String },
      createdAt: { type: Date, default: Date.now },
    }, { _id: true })
  }],
  quizAttempts: [{
    type: new Schema({
      studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      contentId: { type: Schema.Types.ObjectId, required: true },
      answers: [{ type: Number }], // array of selected option indices
      score: { type: Number, default: 0 },
      totalQuestions: { type: Number, default: 0 },
      completedAt: { type: Date, default: Date.now },
    }, { _id: true })
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Automatically update `updatedAt`
courseSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const Course = mongoose.model('Course', courseSchema);

