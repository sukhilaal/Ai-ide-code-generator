import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 255 },
    type: { type: String, enum: ['file', 'folder'], required: true },
    extension: { type: String, default: '' },
    language: { type: String, default: 'plaintext' },
    content: { type: String, default: '' },
  },
  { timestamps: true }
);

fileSchema.index({ projectId: 1, parentId: 1, name: 1 });

export function createFileModel() {
  return mongoose.models.File || mongoose.model('File', fileSchema);
}
