const state = require('../state');
const { Markup } = require('telegraf');

const addFolder = async (ctx) => {
  if (!state.data.TARGET_GROUP_ID) {
    return ctx.reply('The bot has not been locked to any group yet. Please use /lock within your storage group first.');
  }

  const text = ctx.message.text.trim();
  const args = text.split(' ');
  if (args.length < 2) {
    return ctx.reply('Use the format: /add <folder_name>\nExample: /add univ');
  }

  const folderName = args.slice(1).join(' ').toLowerCase();

  // Cek apakah topic sudah ada di knownTopics
  if (!state.data.knownTopics[folderName]) {
    try {
      const topic = await ctx.telegram.createForumTopic(state.data.TARGET_GROUP_ID, folderName);
      state.data.knownTopics[folderName] = topic.message_thread_id;
    } catch (err) {
      console.error('Failed to create topic:', err.description);
      return ctx.reply(`Failed to create folder/topic: ${err.description}`);
    }
  }

  // Masukkan user ke dalam state folder
  const userId = String(ctx.from.id);
  state.data.userTargetTopics[userId] = {
    topicId: state.data.knownTopics[folderName],
    topicName: folderName
  };
  state.save();

  ctx.reply(
    `Active Folder Mode: [ ${folderName} ] 📁\nAll files you send will now go into this topic.`,
    Markup.inlineKeyboard([
      Markup.button.callback('❌ Exit Folder', 'exit_folder')
    ])
  );
};

const exitFolder = async (ctx) => {
  const userId = String(ctx.from.id);
  if (state.data.userTargetTopics[userId]) {
    delete state.data.userTargetTopics[userId];
    state.save();
    const msg = 'You have exited Folder Mode. Routing has returned to normal (automatically directing to images/videos/PDFs/MP3s).';
    
    // Jika dari callback query (tombol)
    if (ctx.callbackQuery) {
      await ctx.answerCbQuery('Exit the folder.').catch(() => {});
      await ctx.editMessageText(msg).catch(() => {});
    } else {
      await ctx.reply(msg).catch(() => {});
    }
  } else {
    if (ctx.callbackQuery) await ctx.answerCbQuery('Not in folder mode.').catch(() => {});
    else await ctx.reply('You are not currently in any Folder Mode.').catch(() => {});
  }
};

module.exports = {
  addFolder,
  exitFolder
};
