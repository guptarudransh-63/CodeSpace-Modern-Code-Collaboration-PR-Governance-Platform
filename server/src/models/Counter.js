const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  repository: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Repository',
    required: true
  },
  key: {
    type: String,
    enum: ['issue', 'pull_request'],
    required: true
  },
  sequence: {
    type: Number,
    default: 0
  }
});

counterSchema.index({ repository: 1, key: 1 }, { unique: true });

counterSchema.statics.getNextSequence = async function (repositoryId, key) {
  const result = await this.findOneAndUpdate(
    { repository: repositoryId, key },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true }
  );
  return result.sequence;
};

const Counter = mongoose.model('Counter', counterSchema);
module.exports = Counter;
