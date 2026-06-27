const ENV_PREFIX = process.env.QUEUE_ENV_PREFIX ?? process.env.NODE_ENV ?? 'development';

export const queueConfig = {
  changelog: {
    name: `${ENV_PREFIX}-changelog-queue`,
    batchSize: parseInt(process.env.CHANGELOG_BATCH_SIZE || '50', 10),
    processInterval: parseInt(
      process.env.CHANGELOG_PROCESS_INTERVAL || '300000',
      5,
    ), // 10 minutes
    disabled: process.env.DISABLE_CHANGELOG_QUEUE === 'true',
  },
  taskUpload: {
    name: `${ENV_PREFIX}-task-upload-queue`,
    batchSize: parseInt(process.env.TASK_UPLOAD_BATCH_SIZE || '100', 10),
    disabled: process.env.DISABLE_TASK_UPLOAD_QUEUE === 'true',
  },
};
