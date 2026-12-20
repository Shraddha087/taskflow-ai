const mongoose = require('mongoose');

const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

const subtaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    priorityRank: { type: Number, default: 2 }, // denormalised so priority can be sorted in MongoDB
    category: { type: String, trim: true, maxlength: 40, default: 'General' },
    deadline: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    subtasks: { type: [subtaskSchema], default: [] },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1, deadline: 1 });

taskSchema.pre('save', function syncDerived(next) {
  if (this.isModified('priority')) this.priorityRank = PRIORITY_RANK[this.priority];
  if (this.isModified('status')) this.completedAt = this.status === 'done' ? new Date() : null;
  next();
});

taskSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    delete ret.priorityRank;
    ret.subtasks = (ret.subtasks || []).map((s) => ({ id: s._id, title: s.title, done: s.done }));
    return ret;
  },
});

module.exports = mongoose.model('Task', taskSchema);
