const state = require('../state');
const history = require('../history');

module.exports = async (ctx) => {
  const folderName = ctx.message.text.split(' ').slice(1).join(' ').trim().toLowerCase();
  
  if (!folderName) {
    return ctx.reply('Please include the folder name. Example: /rmfolder course_assignments');
  }
  
  if (!state.data.knownTopics || !state.data.knownTopics[folderName]) {
    return ctx.reply(`Folder '${folderName}' was not found in the bot's memory.`);
  }

  const topicId = state.data.knownTopics[folderName];

  try {
    // Delete topic on Telegram
    await ctx.telegram.deleteForumTopic(state.data.TARGET_GROUP_ID, topicId);
  } catch (err) {
    console.error(`Failed to delete topic ${topicId} on Telegram:`, err.description || err.message);
    await ctx.reply(`Warning: Failed to delete topic in Telegram (it may have already been deleted manually). Proceeding to remove it from the bot's memory...`).catch(()=>{});
  }

  // Clean memory
  delete state.data.knownTopics[folderName];
  state.save();

  // Clean history
  history.deleteByFolder(folderName);

  return ctx.reply(`✅ The folder '${folderName}' has been permanently deleted, along with its search history.`);
};
