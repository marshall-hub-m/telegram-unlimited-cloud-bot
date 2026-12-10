const state = require('../state');

module.exports = async (ctx) => {
  // Hanya bisa dijalankan di grup/supergrup
  if (ctx.chat.type !== 'supergroup' && ctx.chat.type !== 'group') {
    return ctx.reply('The /lock command can only be used in a Group (Supergroup) that has the Forum (Topics) feature enabled.');
  }

  // Jika pindah grup, reset topic lama
  if (state.data.TARGET_GROUP_ID && state.data.TARGET_GROUP_ID !== ctx.chat.id) {
    state.data.knownTopics = {};
    state.data.userTargetTopics = {};
  }

  // Simpan Target Group ID ke state
  state.data.TARGET_GROUP_ID = ctx.chat.id;
  state.save();
  
  ctx.reply('Initiating the group locking process and the creation of default topics... Please wait.');

  const defaultTopics = ['image', 'video', 'pdf', 'mp3'];
  let createdCount = 0;

  for (const topicName of defaultTopics) {
    if (!state.data.knownTopics[topicName]) {
      try {
        const topic = await ctx.telegram.createForumTopic(ctx.chat.id, topicName);
        state.data.knownTopics[topicName] = topic.message_thread_id;
        createdCount++;
      } catch (err) {
        console.error(`Failed to create topic ${topicName}:`, err.description);
        // Jika gagal karena nama sudah ada tapi ID tidak tercatat di bot,
        // user harus mengirim file secara manual pertama kali atau edit json manual.
        // Telegram API tidak mengizinkan list seluruh topik saat ini, jadi YAGNI:
        // Cukup ignore atau log.
      }
    }
  }

  state.save();

  ctx.reply(`Group successfully locked! 🔒\nThe bot will now send all files to this group.\nNew topic created: ${createdCount}`);
};
