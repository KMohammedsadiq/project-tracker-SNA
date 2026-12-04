import mongoose from 'mongoose';

const taskAttachmentSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true,
      trim: true
    },
    fileUrl: {
      type: String,
      required: true,
      trim: true
    },
    publicId: {
      type: String,
      required: true,
      trim: true
    },
    fileType: {
      type: String,
      required: true,
      trim: true
    },
    fileSize: {
      type: Number,
      default: 0
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedByName: {
      type: String,
      default: '',
      trim: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const taskLinkSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      default: '',
      trim: true
    },
    url: {
      type: String,
      required: true,
      trim: true
    }
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    projectCode: {
      type: String,
      required: true,
      trim: true
    },
    projectName: {
      type: String,
      required: true,
      trim: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    createdByName: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'Blocked', 'Done'],
      default: 'To Do'
    },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium'
    },
    blockerNote: {
      type: String,
      default: '',
      trim: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    links: {
      type: [taskLinkSchema],
      default: []
    },
    dueDate: {
      type: String,
      default: ''
    },
    attachments: {
      type: [taskAttachmentSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ projectId: 1, key: 1 }, { unique: true });

export const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);
